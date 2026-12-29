#!/bin/bash
# Récupère le compte Summoners War, puis remet le réseau du Mac exactement comme avant.
# À lancer par double-clic. Avec « --combats », reste ouvert pour mesurer les combats.
set -u

SWEX="${SWEX_BIN:-/Applications/Summoners War Exporter.app/Contents/MacOS/Summoners War Exporter}"
DIR="${SW_ASSISTANT_DIR:-$HOME/Library/Application Support/sw-assistant}"
STATE="$DIR/proxy-avant"
PORT="${SWEX_PORT:-8080}"
WAIT="${SW_ASSISTANT_WAIT:-600}"
SWEX_PID=""

say() { printf '%s\n' "$1"; }

# Remet le proxy noté dans $STATE (une valeur par ligne : service, actif, serveur, port).
restore() {
  [ -f "$STATE" ] || return 0
  local service enabled server port
  { read -r service; read -r enabled; read -r server; read -r port; } < "$STATE"
  if [ -n "$server" ] && [ "$port" != "0" ]; then
    networksetup -setsecurewebproxy "$service" "$server" "$port" || return 1
  fi
  if [ "$enabled" = "Yes" ]; then
    networksetup -setsecurewebproxystate "$service" on || return 1
  else
    networksetup -setsecurewebproxystate "$service" off || return 1
  fi
  rm -f "$STATE"
  say "Réseau rétabli."
}

finish() {
  trap - EXIT INT TERM HUP
  if ! restore; then
    say "ATTENTION : le réseau n'a pas pu être rétabli."
    say "Va dans Réglages Système > Réseau > ton réseau > Détails > Proxys, et désactive le proxy HTTPS."
  fi
  [ -n "$SWEX_PID" ] && kill "$SWEX_PID" 2>/dev/null
  exit "${1:-0}"
}
trap 'finish $?' EXIT
trap 'finish 130' INT TERM HUP

mkdir -p "$DIR"

# Un lancement précédent a été coupé net (panne, arrêt forcé) : on répare d'abord.
if [ -f "$STATE" ]; then
  say "Le dernier lancement a été interrompu : je rétablis le réseau."
  restore || exit 1
fi

if [ ! -x "$SWEX" ]; then
  say "SWEX est introuvable dans Applications. Installe-le d'abord."
  exit 1
fi
if nc -z 127.0.0.1 "$PORT" 2>/dev/null; then
  say "Le port $PORT est déjà pris. Ferme SWEX s'il est ouvert, puis relance."
  exit 1
fi

device=$(route -n get default 2>/dev/null | awk '/interface:/{print $2}')
service=$(networksetup -listnetworkserviceorder | awk -v dev="$device" '
  /^\([0-9*]+\) /{ name=$0; sub(/^\([0-9*]+\) /, "", name) }
  index($0, "Device: " dev ")") { print name; exit }')
if [ -z "$device" ] || [ -z "$service" ]; then
  say "Aucun réseau actif trouvé. Vérifie ta connexion (et coupe ton VPN), puis relance."
  exit 1
fi

current=$(networksetup -getsecurewebproxy "$service") || exit 1
field() { printf '%s\n' "$current" | awk -v key="$1: " 'index($0, key) == 1 { print substr($0, length(key) + 1); exit }'; }
printf '%s\n%s\n%s\n%s\n' "$service" "$(field Enabled)" "$(field Server)" "$(field Port)" > "$STATE.tmp" && mv "$STATE.tmp" "$STATE" || exit 1

marker="$DIR/debut"
: > "$marker"

say "J'ouvre SWEX."
autostart=1 port="$PORT" "$SWEX" >/dev/null 2>&1 &
SWEX_PID=$!
tries=0
until nc -z 127.0.0.1 "$PORT" 2>/dev/null; do
  tries=$((tries + 1))
  if [ "$tries" -gt 60 ] || ! kill -0 "$SWEX_PID" 2>/dev/null; then
    say "SWEX n'a pas démarré."
    exit 1
  fi
  sleep 0.5
done

networksetup -setsecurewebproxy "$service" 127.0.0.1 "$PORT" || exit 1
networksetup -setsecurewebproxystate "$service" on || exit 1

say "Connecte-toi au jeu. S'il était déjà ouvert, ferme-le et relance-le."
open -b com.com2us.smon.normal.freefull.apple.kr.ios.universal 2>/dev/null || open -a SummonersWar 2>/dev/null || say "Je n'ai pas pu ouvrir le jeu : lance-le toi-même."

elapsed=0
until [ "$DIR/status" -nt "$marker" ]; do
  if ! kill -0 "$SWEX_PID" 2>/dev/null; then say "SWEX a été fermé avant l'export."; exit 1; fi
  if [ "$elapsed" -ge "$WAIT" ]; then say "Aucun export reçu. Relance le jeu, puis ce lanceur."; exit 1; fi
  sleep 1
  elapsed=$((elapsed + 1))
done

case "$(cat "$DIR/status")" in
  envoye) say "Compte à jour : clique sur « Récupérer mes informations » dans l'appli." ;;
  local) say "Export enregistré : account.json, dans le dossier « Files Path » de SWEX. Dans l'appli, choisis « Importer un fichier »." ;;
  *) say "Export enregistré sur ce Mac, mais pas envoyé : $(cat "$DIR/status")" ;;
esac

if [ "${1:-}" = "--combats" ]; then
  say "Je mesure tes combats. Appuie sur Entrée quand tu as fini."
  read -r _
  say "J'envoie les derniers combats (une minute)."
  sleep "${SW_ASSISTANT_FLUSH:-65}"
fi
exit 0
