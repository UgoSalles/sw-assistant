#!/bin/bash
# Copie le plugin dans SWEX et range la clé GitHub dans le Trousseau du Mac.
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
plugins="$HOME/Desktop/Summoners War Exporter Files/plugins"
if [ ! -d "$plugins" ]; then
  echo "Dossier des plugins introuvable : $plugins"
  echo "Ouvre SWEX une fois, puis relance. Si tu as changé son dossier, copie sw-assistant-sync.js dans son sous-dossier « plugins »."
  exit 1
fi
cp "$here/sw-assistant-sync.js" "$plugins/"
echo "Plugin installé."
echo "Colle la clé GitHub d'écriture (elle reste invisible), puis Entrée. Recommence pour confirmer."
security add-generic-password -U -s sw-assistant -a github -w
echo "Clé enregistrée dans le Trousseau. Tu peux fermer cette fenêtre."
