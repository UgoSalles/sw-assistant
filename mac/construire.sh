#!/bin/bash
# Construit l'appli Mac. Usage : construire.sh [dossier d'arrivée], par défaut le dossier qui contient le projet.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
out="${1:-$(dirname "$(dirname "$here")")}"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
app="$work/Assistant Summoners War.app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources" "$work/icone.iconset"
compile() { xcrun swiftc -O -target "$(uname -m)-apple-macos12.0" "$here/app/main.swift" -o "$app/Contents/MacOS/assistant"; }
# xcrun peut choisir un SDK plus récent que le compilateur : on essaie alors celui des outils installés.
tools_sdk="/Library/Developer/CommandLineTools/SDKs/MacOSX.sdk"
if ! compile 2> "$work/erreurs"; then
  if [ ! -d "$tools_sdk" ] || ! SDKROOT="$tools_sdk" compile; then
    cat "$work/erreurs" >&2
    exit 1
  fi
fi
cp "$here/app/Info.plist" "$app/Contents/"
cp "$here/app/maj.sh" "$here/sw-assistant-sync.js" "$app/Contents/Resources/"
for size in 16 32 128 256 512; do
  sips -z $size $size "$here/../public/icons/icon-512.png" --out "$work/icone.iconset/icon_${size}x${size}.png" >/dev/null
done
iconutil -c icns "$work/icone.iconset" -o "$app/Contents/Resources/icone.icns"
codesign --force --sign - "$app"
# Remplace seulement une version précédente de cette appli.
rm -rf "$out/Assistant Summoners War.app"
ditto "$app" "$out/Assistant Summoners War.app"
echo "Appli prête : $out/Assistant Summoners War.app"
