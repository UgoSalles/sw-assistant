#!/bin/bash
# Ouvre l'appli Mac avec de faux outils réseau et un faux SWEX, puis vérifie la mise à jour. Pour GitHub seulement.
set -eu
[ -n "${CI:-}" ] || { echo "À lancer sur GitHub seulement."; exit 1; }
app="$1"; shot="$2"
bin="$(mktemp -d)"; net="$bin/net"; echo off > "$net"
cat > "$bin/networksetup" <<S
#!/bin/bash
case "\$1" in
  -listnetworkserviceorder) printf '(1) Essai\n(Hardware Port: Essai, Device: en99)\n';;
  -getsecurewebproxy) printf 'Enabled: No\nServer: \nPort: 0\n';;
  -setsecurewebproxystate) echo "\$3" >> "$net";;
esac
S
printf '#!/bin/bash\necho "  interface: en99"\n' > "$bin/route"
printf '#!/bin/bash\nexit 0\n' > "$bin/open"
cat > "$bin/swex" <<'S'
#!/usr/bin/env node
const fs = require('fs'), h = process.env.HOME;
const files = JSON.parse(fs.readFileSync(h + '/Library/Application Support/Summoners War Exporter/storage/Config.json')).App.filesPath;
require('net').createServer().listen(process.env.port, '127.0.0.1', () => setTimeout(() => {
  const unit = { id: 1, master: 11032, stars: 6, level: 40, stored: false, skills: [], base: { hp: 1, atk: 1, def: 1, spd: 100, cr: 15, cd: 50, res: 15, acc: 0 } };
  fs.writeFileSync(files + '/account.json', JSON.stringify({ format: 1, exportedAt: new Date().toISOString(), units: [unit], runes: [], artifacts: [], worldArena: { runes: [], artifacts: [] }, sections: [] }));
  fs.writeFileSync(h + '/Library/Application Support/sw-assistant/status', 'local\n');
}, 3000));
S
chmod +x "$bin"/*
PATH="$bin:$PATH" SWEX_BIN="$bin/swex" "$app/Contents/MacOS/assistant" --maj > "$bin/log" 2>&1 &
pid=$!
sleep 25
screencapture -x "$shot" || true
cat "$bin/log"
kill -0 $pid
[ "$(tr '\n' ' ' < "$net")" = "off on off " ] || { echo "Réseau : $(cat "$net")"; exit 1; }
[ ! -e "$HOME/Desktop/Summoners War Exporter Files" ]
kill $pid
echo "Appli ouverte, mise à jour terminée, réseau rétabli."
