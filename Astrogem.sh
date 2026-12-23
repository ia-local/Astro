#!/usr/bin/env bash
# ==============================================================================
#  ASTROG_SYS v3.4 // Astrogem.sh — Terminal Céleste ia-local/Astro
#  Style : @terminal_ascii_retro (#121818 | #6EE7B7 | #A7F3D0 | #2F4F4F)
#  Auteur : Mickael Cauchon (@ia-local) | Bavent-Node (BN-01)
# ==============================================================================

set -euo pipefail

# --- Palette @terminal_ascii_retro (ANSI 24-bit TrueColor) --------------------
BG_TERM="\033[48;2;18;24;24m"       # #121818 Noir Terminal
FG_MINT="\033[38;2;110;231;183m"    # #6EE7B7 Vert Phosphore Menthe
FG_CYAN="\033[38;2;167;243;208m"    # #A7F3D0 Cyan Pâle ASCII
FG_SLATE="\033[38;2;47;79;79m"      # #2F4F4F Vert Ardoise Sombre
BOLD="\033[1m"
RESET="\033[0m"

# --- Paramètres par défaut ----------------------------------------------------
ASTRO_DIR="${ASTRO_DIR:-$HOME/Astro/docs}"
MODE="home"
SIGN=""
COLS=76
JSON_OUT=0
DATE_KEY="$(date +%Y-%m-%d)"
DATE_FMT="$(date '+%d/%m/%Y %H:%M')"

# --- Parsing des arguments ----------------------------------------------------
usage() {
  cat <<EOF
Usage: ./Astrogem.sh [OPTION] [SIGNE]
  --mickael         Profil natif Mickael (L'Ancre — Vierge / Taureau)
  --sandra          Profil natif Sandra (La Voile — Bélier / Gémeaux)
  --couple          Synastrie du Duo (L'Ancre & La Voile)
  --sign <id>       Horoscope du jour pour un signe (ex: vierge, belier)
  --echelles        Affiche les 5 Échelles Cosmiques (echelle.json)
  --mobile          Force l'affichage compact 48 colonnes (Termux / Smartphone)
  --json            Sortie JSON brute RFC 8259
  --date YYYY-MM-DD Date cible (défaut : aujourd'hui)
  -h, --help        Affiche cette aide
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --mickael)  MODE="mickael"; shift ;;
    --sandra)   MODE="sandra"; shift ;;
    --couple)   MODE="couple"; shift ;;
    --echelles) MODE="echelles"; shift ;;
    --sign)     MODE="sign"; SIGN="${2:-vierge}"; shift 2 ;;
    --mobile)   COLS=48; shift ;;
    --json)     JSON_OUT=1; shift ;;
    --date)     DATE_KEY="${2:-$DATE_KEY}"; shift 2 ;;
    -h|--help)  usage; exit 0 ;;
    *)          echo "Option inconnue : $1" >&2; usage; exit 1 ;;
  esac
done

# --- Utilitaires de bordure TUI stricte (1.00ch) ------------------------------
repeat_char() {
  local ch="$1" n="$2"
  printf "%*s" "$n" "" | tr ' ' "$ch"
}

INNER=$((COLS - 2))
TOP="╔$(repeat_char '═' "$INNER")╗"
SEP="╠$(repeat_char '═' "$INNER")╣"
SUB="╠$(repeat_char '─' "$INNER")╣"
BOT="╚$(repeat_char '═' "$INNER")╝"

print_line() {
  local text="$1"
  local color="${2:-$FG_MINT}"
  local len=${#text}
  if (( len > INNER - 2 )); then
    text="${text:0:$((INNER - 2))}"
    len=${#text}
  fi
  local pad=$((INNER - 2 - len))
  printf "${BG_TERM}${FG_MINT}║ ${color}%s%*s${FG_MINT} ║${RESET}\n" "$text" "$pad" ""
}

print_header() {
  printf "${BG_TERM}${FG_MINT}%s${RESET}\n" "$TOP"
  if (( COLS >= 76 )); then
    print_line "    ___   _____ ______ ____   ____   ______ ______ __  ___" "$FG_CYAN"
    print_line "   /   | / ___//_  __// __ \ / __ \ / ____// ____//  |/  /" "$FG_CYAN"
    print_line "  / /| | \__ \  / /  / /_/ // / / // / __ / __/  / /|_/ / " "$FG_MINT"
    print_line " / ___ |___/ / / /  / _, _// /_/ // /_/ // /___ / /  / /  " "$FG_MINT"
    print_line "/_/  |_/____/ /_/  /_/ |_| \____/ \____//_____//_/  /_/   " "$FG_SLATE"
    printf "${BG_TERM}${FG_MINT}%s${RESET}\n" "$SUB"
    print_line "[ ASTROG_SYS v3.4 ]   [ TTY-0 | BN-01 ]   [ DATE: ${DATE_KEY} ]" "$FG_CYAN"
  else
    print_line "ASTROG_SYS v3.4  [MOBILE 48c]" "$FG_CYAN"
    print_line "TTY-0 | BN-01 | ${DATE_KEY}" "$FG_SLATE"
  fi
  printf "${BG_TERM}${FG_MINT}%s${RESET}\n" "$SEP"
}

print_footer() {
  printf "${BG_TERM}${FG_MINT}%s${RESET}\n" "$SUB"
  print_line "PS1:(ia-local@BN-01)-[~/Astro]-[${COLS}c]-[READY]" "$FG_CYAN"
  printf "${BG_TERM}${FG_MINT}%s${RESET}\n" "$BOT"
}

# --- Sortie JSON brute si --json ----------------------------------------------
if (( JSON_OUT == 1 )); then
  CONTEXT="couple"
  [[ "$MODE" == "mickael" ]] && CONTEXT="mickael"
  [[ "$MODE" == "sandra" ]] && CONTEXT="sandra"
  [[ "$MODE" == "sign" ]] && CONTEXT="zodiac-${SIGN}"
  cat <<EOF
{
  "date": "${DATE_KEY}",
  "formattedDate": "${DATE_FMT}",
  "mode": "${MODE}",
  "imageUrl": "images/${CONTEXT}-${DATE_KEY}.png",
  "repo": "ia-local/Astro",
  "node": "BN-01"
}
EOF
  exit 0
fi

# --- Rendu TUI selon le mode --------------------------------------------------
print_header

case "$MODE" in
  home)
    print_line "> LOAD ASTRO_GEMINI... [SUCCESS]" "$FG_CYAN"
    print_line "> REPO: ia-local/Astro (${ASTRO_DIR})" "$FG_MINT"
    printf "${BG_TERM}${FG_MINT}%s${RESET}\n" "$SUB"
    print_line "[1] --mickael   : L'Ancre (Vierge / Taureau)" "$FG_MINT"
    print_line "[2] --sandra    : La Voile (Belier / Gemeaux)" "$FG_MINT"
    print_line "[3] --couple    : Synastrie & Duo" "$FG_MINT"
    print_line "[4] --sign <id> : Horoscope des 12 signes" "$FG_MINT"
    print_line "[5] --echelles  : 5 Echelles Cosmiques (KB)" "$FG_MINT"
    print_line "[6] --mobile    : Bascule 48 colonnes" "$FG_SLATE"
    ;;
  mickael)
    print_line "PROFIL : MICKAEL (L'ANCRE)" "$FG_CYAN"
    print_line "NAISS. : 17/09/1987 21h10 | Cherbourg-Octeville" "$FG_MINT"
    print_line "SOLEIL : Vierge (Terre) | ASC : Taureau (Terre)" "$FG_MINT"
    print_line "FICHIER: docs/data-mickael/${DATE_KEY}.json" "$FG_SLATE"
    printf "${BG_TERM}${FG_MINT}%s${RESET}\n" "$SUB"
    print_line "FOCUS  : Ancrage, rigueur du code, stabilite." "$FG_CYAN"
    ;;
  sandra)
    print_line "PROFIL : SANDRA (LA VOILE)" "$FG_CYAN"
    print_line "NAISS. : 27/03/1977 09h10 | Mantes-la-Jolie" "$FG_MINT"
    print_line "SOLEIL : Belier (Feu) | ASC : Gemeaux (Air)" "$FG_MINT"
    print_line "FICHIER: docs/data-sandra/${DATE_KEY}.json" "$FG_SLATE"
    printf "${BG_TERM}${FG_MINT}%s${RESET}\n" "$SUB"
    print_line "FOCUS  : Elan vital, creativite, fluidite." "$FG_CYAN"
    ;;
  couple)
    print_line "SYNASTRIE : LE DUO (L'ANCRE & LA VOILE)" "$FG_CYAN"
    print_line "PONT   : Passerelle de Mercure [ACTIVE]" "$FG_MINT"
    print_line "FICHIER: docs/data/${DATE_KEY}.json" "$FG_SLATE"
    printf "${BG_TERM}${FG_MINT}%s${RESET}\n" "$SUB"
    print_line "FOCUS  : Equilibre lenteur vs rapidite." "$FG_CYAN"
    ;;
  echelles)
    print_line "5 ECHELLES COSMIQUES (docs/data/kb/echelle.json)" "$FG_CYAN"
    printf "${BG_TERM}${FG_MINT}%s${RESET}\n" "$SUB"
    print_line "[E5] Univers & Cosmos" "$FG_MINT"
    print_line "[E4] Galactique (Centre Galactique GC)" "$FG_MINT"
    print_line "[E3] Constellations (12 traces SVG)" "$FG_MINT"
    print_line "[E2] Systeme Solaire & Lunaire" "$FG_MINT"
    print_line "[E1] Tropical / Saisons & Horizon" "$FG_MINT"
    ;;
  sign)
    SIGN_UP="$(echo "$SIGN" | tr '[:lower:]' '[:upper:]')"
    print_line "HOROSCOPE ZODIACAL : ${SIGN_UP}" "$FG_CYAN"
    print_line "DATE   : ${DATE_KEY} (Sideral Lahiri / Tropical)" "$FG_MINT"
    print_line "CIBLE  : docs/data/zodiac/${DATE_KEY}.json" "$FG_SLATE"
    printf "${BG_TERM}${FG_MINT}%s${RESET}\n" "$SUB"
    print_line "SECTIONS: Ciel | Amour | Projets | Sport | Intim." "$FG_MINT"
    ;;
esac

# Vérification rapide de la présence des fichiers JSON locaux
if [[ -f "${ASTRO_DIR}/docs/data/kb/echelle.json" ]]; then
  print_line "KB CHECK : echelle.json [OK]" "$FG_CYAN"
else
  print_line "KB CHECK : echelle.json [OFFLINE / NON MONTE]" "$FG_SLATE"
fi

print_footer
