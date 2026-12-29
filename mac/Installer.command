#!/bin/bash
# Copie le plugin dans le dossier choisi dans SWEX. La clé GitHub est facultative et va dans le Trousseau.
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
settings="$HOME/Library/Application Support/Summoners War Exporter/storage/Config.json"
files=""
[ -f "$settings" ] && files="$(sed -n 's/.*"filesPath": *"\([^"]*\)".*/\1/p' "$settings" | head -n 1)"
case "$files" in
  ""|"$HOME/Desktop"*)
    echo "SWEX range encore ses fichiers sur le Bureau. Pour changer :"
    echo "1. Dans le Finder, crée le dossier « Summoners War Exporter Files » dans Documents > summoners war, s'il n'y est pas déjà."
    echo "2. Dans SWEX, ouvre les réglages. À côté de « Files Path », clique sur « Change » et choisis ce dossier."
    echo "3. Ferme SWEX, puis relance ce fichier."
    exit 1 ;;
esac
mkdir -p "$files/plugins"
cp "$here/sw-assistant-sync.js" "$files/plugins/"
echo "Plugin installé dans : $files/plugins"
printf "As-tu une clé GitHub pour l'envoi automatique ? (o/N) "
read -r answer || answer=""
case "$answer" in
  o|O|oui)
    echo "Colle la clé d'écriture (elle reste invisible), puis Entrée. Recommence pour confirmer."
    security add-generic-password -U -s sw-assistant -a github -w
    echo "Clé enregistrée dans le Trousseau." ;;
  *) echo "Pas de clé : l'export restera dans $files, à importer dans l'appli." ;;
esac
echo "Tu peux fermer cette fenêtre."
