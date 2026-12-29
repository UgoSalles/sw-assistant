// Appli Mac : affiche l'assistant dans sa fenêtre et lance la mise à jour du compte (maj.sh).
import AppKit
import WebKit

let home = URL(string: "https://ugosalles.github.io/sw-assistant/")!

final class AppDelegate: NSObject, NSApplicationDelegate, NSToolbarDelegate, WKUIDelegate, WKNavigationDelegate {
  private var window: NSWindow!
  private var web: WKWebView!
  private var job: Process?
  private var input: Pipe?
  private var files = ""
  private var received = false
  /// Export reçu, la mise à jour reste à l'écoute des écrans ouverts et des combats.
  private var listening = false
  private var lastLine = ""
  private var quitting = false
  private var started = false

  private let updateItem = NSToolbarItem(itemIdentifier: .init("maj"))

  func applicationDidFinishLaunching(_ note: Notification) {
    buildMenu()
    let settings = WKWebViewConfiguration()
    // Avec WKAppBoundDomains (Info.plist) : marche hors ligne, et macOS n'efface pas les données après 7 jours.
    settings.limitsNavigationsToAppBoundDomains = true
    web = WKWebView(frame: .zero, configuration: settings)
    web.uiDelegate = self
    web.navigationDelegate = self

    window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1100, height: 800),
                      styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
    window.title = "Assistant Summoners War"
    window.isReleasedWhenClosed = false
    window.contentView = web
    window.minSize = NSSize(width: 420, height: 500)
    window.center()
    window.setFrameAutosaveName("principale")

    setUp(updateItem, "Mettre à jour mon compte", "arrow.clockwise", #selector(update))
    let toolbar = NSToolbar(identifier: "principale")
    toolbar.delegate = self
    toolbar.displayMode = .iconAndLabel
    window.toolbar = toolbar
    NSWorkspace.shared.notificationCenter.addObserver(self, selector: #selector(appClosed), name: NSWorkspace.didTerminateApplicationNotification, object: nil)
    window.makeKeyAndOrderFront(nil)
    NSApp.activate(ignoringOtherApps: true)
    web.load(URLRequest(url: home))
  }

  func applicationShouldTerminateAfterLastWindowClosed(_ app: NSApplication) -> Bool { true }

  /// Quitter pendant une mise à jour : on attend que le script ait remis le réseau comme avant.
  func applicationShouldTerminate(_ app: NSApplication) -> NSApplication.TerminateReply {
    guard let job, job.isRunning else { return .terminateNow }
    quitting = true
    say("Je remets le réseau comme avant…")
    job.terminate()
    return .terminateLater
  }

  // MARK: Mise à jour du compte

  @objc private func update() { if listening { stopListening() } else { start(["--ecoute"]) } }

  private func stopListening() {
    guard listening else { return }
    listening = false
    updateItem.isEnabled = false
    say("Je remets le réseau comme avant…")
    input?.fileHandleForWriting.write(Data("\n".utf8))
  }

  /// Fermer le jeu termine aussi la mise à jour.
  @objc private func appClosed(_ note: Notification) {
    let app = note.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication
    if app?.bundleIdentifier?.hasPrefix("com.com2us.smon") == true { stopListening() }
  }

  /// Prévient la page : « debut », « ecran » ou « fin ».
  private func tellPage(_ kind: String, _ value: String = "") {
    web.callAsyncJavaScript("window.capture?.(kind, value)", arguments: ["kind": kind, "value": value], in: nil, in: .page)
  }

  private func start(_ arguments: [String]) {
    guard job == nil, let script = Bundle.main.path(forResource: "maj", ofType: "sh") else { return }
    let process = Process()
    let output = Pipe()
    let stdin = Pipe()
    process.executableURL = URL(fileURLWithPath: "/bin/bash")
    process.arguments = [script] + arguments
    process.standardOutput = output
    process.standardError = output
    process.standardInput = stdin
    received = false
    lastLine = ""
    var pending = Data()
    output.fileHandleForReading.readabilityHandler = { handle in
      let data = handle.availableData
      if data.isEmpty { handle.readabilityHandler = nil }
      DispatchQueue.main.async {
        pending.append(data)
        while let end = pending.firstIndex(of: 10) {
          self.read(String(decoding: pending[pending.startIndex..<end], as: UTF8.self), listen: arguments.contains("--ecoute"))
          pending = Data(pending[pending.index(after: end)...])
        }
      }
    }
    process.terminationHandler = { ended in
      // Laisse arriver les dernières lignes avant de conclure.
      DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { self.finish(ended.terminationStatus) }
    }
    do {
      try process.run()
    } catch {
      return alert(error.localizedDescription)
    }
    job = process
    input = stdin
    updateItem.isEnabled = false
  }

  /// Les lignes « @… » sont pour l'appli, les autres pour ugo.
  private func read(_ line: String, listen: Bool) {
    if line.hasPrefix("@dossier ") {
      files = String(line.dropFirst(9))
    } else if line == "@recu" {
      received = true
      importAccount()
      if listen {
        listening = true
        updateItem.isEnabled = true
        updateItem.label = "Terminer"
        tellPage("debut")
      }
    } else if line.hasPrefix("@ecran ") {
      tellPage("ecran", String(line.dropFirst(7)))
    } else {
      lastLine = line
      say(line)
    }
  }

  private func importAccount() {
    let file = URL(fileURLWithPath: files).appendingPathComponent("account.json")
    guard let text = try? String(contentsOf: file, encoding: .utf8) else {
      return alert("Je ne peux pas lire l'export. Autorise l'appli à accéder à Documents dans Réglages Système > Confidentialité et sécurité.")
    }
    web.callAsyncJavaScript("return await window.importAccount(text)", arguments: ["text": text], in: nil, in: .page) { result in
      switch result {
      case .success: self.say("Compte mis à jour.")
      case .failure: self.alert("L'export est bien enregistré, mais l'appli n'a pas pu le lire. Essaie « Importer un fichier » avec account.json.")
      }
    }
  }

  /// Les combats mesurés vont dans l'appli, une ligne par combat. Une ligne déjà connue n'est pas ajoutée deux fois.
  private func importBattles() {
    let file = URL(fileURLWithPath: files).appendingPathComponent("combats.jsonl")
    guard !files.isEmpty, let text = try? String(contentsOf: file, encoding: .utf8), !text.isEmpty else { return }
    web.callAsyncJavaScript("return await window.importBattles(text)", arguments: ["text": text], in: nil, in: .page) { result in
      if case .success(let added) = result, let count = added as? Int, count > 0 { self.say("\(count) combats ajoutés.") }
    }
  }

  /// Ugo met son compte à jour à chaque lancement : on le propose d'emblée, sans rien lancer sans lui.
  private func offerUpdate() {
    let box = NSAlert()
    box.messageText = "Mettre ton compte à jour ?"
    box.informativeText = "Le jeu va s'ouvrir. L'assistant verra ce que tu as changé et refera ses conseils."
    box.addButton(withTitle: "Mettre à jour")
    box.addButton(withTitle: "Plus tard")
    box.beginSheetModal(for: window) { if $0 == .alertFirstButtonReturn { self.start(["--ecoute"]) } }
  }

  private func finish(_ status: Int32) {
    job = nil
    input = nil
    listening = false
    updateItem.isEnabled = true
    updateItem.label = "Mettre à jour mon compte"
    tellPage("fin")
    if received { importBattles() }
    if quitting { return NSApp.reply(toApplicationShouldTerminate: true) }
    if status != 0 { alert(lastLine) } else if received { say("Compte mis à jour. Réseau rétabli.") }
  }

  private func say(_ text: String) { window.subtitle = text }

  private func alert(_ text: String) {
    say("")
    let box = NSAlert()
    box.messageText = text.isEmpty ? "La mise à jour s'est arrêtée." : text
    box.beginSheetModal(for: window)
  }

  // MARK: Page web

  func webView(_ view: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters, initiatedByFrame frame: WKFrameInfo,
               completionHandler: @escaping ([URL]?) -> Void) {
    let panel = NSOpenPanel()
    panel.beginSheetModal(for: window) { completionHandler($0 == .OK ? panel.urls : nil) }
  }

  /// Les sources s'ouvrent dans le navigateur habituel.
  func webView(_ view: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction,
               windowFeatures: WKWindowFeatures) -> WKWebView? {
    if let url = action.request.url, url.scheme == "https" { NSWorkspace.shared.open(url) }
    return nil
  }

  func webView(_ view: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
    alert("Je n'arrive pas à ouvrir l'assistant. Vérifie ta connexion, puis choisis Présentation > Recharger.")
  }

  /// À l'ouverture : propose la mise à jour. « --maj » la lance directement (test automatique).
  func webView(_ view: WKWebView, didFinish navigation: WKNavigation!) {
    if started { return }
    started = true
    if CommandLine.arguments.contains("--maj") { start([]) } else { offerUpdate() }
  }

  @objc private func reload() { web.load(URLRequest(url: home)) }

  // MARK: Barre et menus

  private func setUp(_ item: NSToolbarItem, _ label: String, _ symbol: String, _ action: Selector) {
    item.label = label
    item.image = NSImage(systemSymbolName: symbol, accessibilityDescription: label)
    item.target = self
    item.action = action
    item.autovalidates = false
  }

  func toolbarDefaultItemIdentifiers(_ toolbar: NSToolbar) -> [NSToolbarItem.Identifier] {
    [.flexibleSpace, updateItem.itemIdentifier]
  }
  func toolbarAllowedItemIdentifiers(_ toolbar: NSToolbar) -> [NSToolbarItem.Identifier] { toolbarDefaultItemIdentifiers(toolbar) }
  func toolbar(_ toolbar: NSToolbar, itemForItemIdentifier id: NSToolbarItem.Identifier, willBeInsertedIntoToolbar flag: Bool) -> NSToolbarItem? {
    id == updateItem.itemIdentifier ? updateItem : nil
  }

  private func buildMenu() {
    let bar = NSMenu()
    func add(_ title: String, _ items: [(String, Selector, String)]) {
      let menu = NSMenu(title: title)
      for (name, action, key) in items { menu.addItem(withTitle: name, action: action, keyEquivalent: key) }
      let holder = NSMenuItem()
      holder.submenu = menu
      bar.addItem(holder)
    }
    add("Assistant", [("Masquer", #selector(NSApplication.hide(_:)), "h"), ("Quitter", #selector(NSApplication.terminate(_:)), "q")])
    add("Édition", [("Couper", #selector(NSText.cut(_:)), "x"), ("Copier", #selector(NSText.copy(_:)), "c"),
                    ("Coller", #selector(NSText.paste(_:)), "v"), ("Tout sélectionner", #selector(NSText.selectAll(_:)), "a")])
    add("Présentation", [("Recharger", #selector(reload), "r")])
    NSApp.mainMenu = bar
  }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
