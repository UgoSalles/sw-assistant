#!/bin/bash
# Facultatif : range la clé GitHub d'écriture (dépôt sw-data) dans le Trousseau du Mac.
echo "Colle la clé d'écriture (elle reste invisible), puis Entrée. Recommence pour confirmer."
security add-generic-password -U -s sw-assistant -a github -w && echo "Clé enregistrée. Tu peux fermer cette fenêtre."
