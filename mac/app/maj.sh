#!/bin/bash
# Récupère le compte Summoners War, puis remet le réseau du Mac exactement comme avant.
# Lancé par l'appli Mac. Avec « --ecoute », reste ouvert pour noter les écrans ouverts et les combats.
# Les lignes qui commencent par « @ » sont lues par l'appli.
set -u

SWEX="${SWEX_BIN:-/Applications/Summoners War Exporter.app/Contents/MacOS/Summoners War Exporter}"
DIR="${SW_ASSISTANT_DIR:-$HOME/Library/Application Support/sw-assistant}"
STATE="$DIR/proxy-avant"
PORT="${SWEX_PORT:-8080}"
WAIT="${SW_ASSISTANT_WAIT:-600}"
SWEX_PID=""
CONFIG="$HOME/Library/Application Support/Summoners War Exporter/storage/Config.json"
FILES="$HOME/Documents/summoners war/Summoners War Exporter Files"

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
# Si l'appli disparaît, écrire dans le vide ne doit pas empêcher de rétablir le réseau.
trap : PIPE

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

if pgrep -f "$SWEX" >/dev/null 2>&1; then
  say "SWEX est ouvert. Ferme-le, puis relance."
  exit 1
fi

# SWEX range ses fichiers sur le Bureau par défaut : on lui indique le dossier du projet.
if [ ! -f "$CONFIG" ]; then
  mkdir -p "$(dirname "$CONFIG")" "$FILES" || exit 1
  printf '{"App":{"filesPath":"%s"}}' "$FILES" > "$CONFIG" || exit 1
fi
current_files=$(sed -n 's/.*"filesPath": *"\([^"]*\)".*/\1/p' "$CONFIG" | head -n 1)
case "$current_files" in
  "$HOME/Desktop"*)
    mkdir -p "$FILES" || exit 1
    [ -f "$CONFIG.avant" ] || cp "$CONFIG" "$CONFIG.avant" || exit 1
    sed "s|\"filesPath\": *\"[^\"]*\"|\"filesPath\":\"$FILES\"|" "$CONFIG" > "$CONFIG.tmp" && mv "$CONFIG.tmp" "$CONFIG" || exit 1 ;;
  "")
    say "Je ne trouve pas le dossier de SWEX. Dans SWEX, Settings, « Files Path », clique sur « Change » et choisis Documents > summoners war > Summoners War Exporter Files."
    exit 1 ;;
  *) FILES="$current_files" ;;
esac
say "@dossier $FILES"

plugin="${SW_ASSISTANT_PLUGIN:-$(cd "$(dirname "$0")" && pwd)/sw-assistant-sync.js}"
mkdir -p "$FILES/plugins" && cp "$plugin" "$FILES/plugins/" || { say "Je ne peux pas écrire dans $FILES."; exit 1; }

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
rm -f "$DIR/ecrans"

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
  kill -0 "$PPID" 2>/dev/null || exit 1
  if ! kill -0 "$SWEX_PID" 2>/dev/null; then say "SWEX a été fermé avant l'export."; exit 1; fi
  if [ "$elapsed" -ge "$WAIT" ]; then say "Aucun export reçu. Relance le jeu, puis ce lanceur."; exit 1; fi
  sleep 1
  elapsed=$((elapsed + 1))
done

case "$(cat "$DIR/status")" in
  envoye) say "Compte à jour, sur ce Mac et sur GitHub." ;;
  local) say "Export enregistré sur ce Mac." ;;
  *) say "Export enregistré sur ce Mac, mais pas envoyé : $(cat "$DIR/status")" ;;
esac
say "@recu"

# Reste à l'écoute : les écrans ouverts et les combats sont notés jusqu'à ce que l'appli envoie une ligne
# (« Terminer », ou jeu fermé). Sans personne au bout, « read » échoue et on rétablit le réseau.
if [ "${1:-}" = "--ecoute" ]; then
  say "Joue ou ouvre les écrans de la liste. Clique sur « Terminer » à la fin."
  done_lines=0
  rm -f "$DIR/fini"
  # Lecture à part : avec le bash 3.2 de macOS, « read -t » ne distingue pas l'attente de la fin.
  exec 3<&0
  { read -r _; : > "$DIR/fini"; } <&3 &
  while [ ! -e "$DIR/fini" ]; do
    if [ -f "$DIR/ecrans" ]; then
      while read -r screen; do say "@ecran $screen"; done < <(tail -n "+$((done_lines + 1))" "$DIR/ecrans")
      done_lines=$(($(wc -l < "$DIR/ecrans")))
    fi
    kill -0 "$SWEX_PID" 2>/dev/null || { say "SWEX a été fermé."; break; }
    sleep 1
  done
  # Laisse le plugin écrire la dernière réponse.
  sleep "${SW_ASSISTANT_FLUSH:-3}" &
  wait $!
fi
exit 0
