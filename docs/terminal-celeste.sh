#!/usr/bin/env bash
# ==============================================================================
#  ASTROG_SYS v3.6 // Astrogem.sh — Terminal Céleste ia-local/Astro
#  Style : @terminal_ascii_retro (#121818 | #6EE7B7 | #A7F3D0 | #2F4F4F)
#  Auteur : Mickael Cauchon (@ia-local) | Bavent-Node (BN-01)
# ==============================================================================

set -euo pipefail

# --- Palette @terminal_ascii_retro (ANSI 24-bit TrueColor) --------------------
BG_TERM="\033[48;2;18;24;24m"       # #121818 Noir Terminal
FG_MINT="\033[38;2;110;231;183m"    # #6EE7B7 Vert Phosphore Menthe
FG_CYAN="\033[38;2;167;243;208m"    # #A7F3D0 Cyan Pâle ASCII
FG_SLATE="\033[38;2;47;79;79m"      # #2F4F4F Vert Ardoise Sombre
RESET="\033[0m"

# --- Paramètres par défaut ----------------------------------------------------
ASTRO_DIR="/Volumes/devOps/projets/Astro/docs"
KB_CONSTELLATIONS="${ASTRO_DIR}/data/kb/constellations.json"
MODE="home"
SIGN=""
CONST_ID=""
COLS=76
JSON_OUT=0
DATE_KEY="$(date +%Y-%m-%d)"
DATE_FMT="$(date '+%d/%m/%Y %H:%M')"

# --- Parsing des arguments ----------------------------------------------------
usage() {
  cat <<EOF
Usage: ./Astrogem.sh [OPTION] [ARG]
  --mickael              Profil natif Mickael (L'Ancre — Vierge / Taureau)
  --sandra               Profil natif Sandra (La Voile — Bélier / Gémeaux)
  --couple               Synastrie du Duo (L'Ancre & La Voile)
  --sign <id>            Horoscope du jour pour un signe (ex: vierge, belier)
  --echelles             Affiche les 5 Échelles Cosmiques (echelle.json)
  --constellation <id>   Trace la carte stellaire ASCII depuis constellations.json
  --list-constellations  Liste les constellations présentes dans constellations.json
  --mobile               Force l'affichage compact 48 colonnes (Termux / Smartphone)
  --json                 Sortie JSON brute RFC 8259
  --date YYYY-MM-DD      Date cible (défaut : aujourd'hui)
  -h, --help             Affiche cette aide
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --mickael)              MODE="mickael"; shift ;;
    --sandra)               MODE="sandra"; shift ;;
    --couple)               MODE="couple"; shift ;;
    --echelles)             MODE="echelles"; shift ;;
    --list-constellations)  MODE="list_const"; shift ;;
    --constellation)
      MODE="constellation"
      if [[ $# -ge 2 && "${2}" != --* ]]; then
        CONST_ID="$2"
        shift 2
      else
        CONST_ID="virgo"
        shift
      fi
      ;;
    --sign)
      MODE="sign"
      if [[ $# -ge 2 && "${2}" != --* ]]; then
        SIGN="$2"
        shift 2
      else
        SIGN="vierge"
        shift
      fi
      ;;
    --date)
      if [[ $# -ge 2 && "${2}" != --* ]]; then
        DATE_KEY="$2"
        shift 2
      else
        echo "Erreur : --date requiert une valeur YYYY-MM-DD" >&2
        exit 1
      fi
      ;;
    --mobile)               COLS=48; shift ;;
    --json)                 JSON_OUT=1; shift ;;
    -h|--help)              usage; exit 0 ;;
    *)                      echo "Option inconnue : $1" >&2; usage; exit 1 ;;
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
  local max_len=$((INNER - 2))
  local len=${#text}
  if (( len > max_len )); then
    text="${text:0:$max_len}"
    len=${#text}
  fi
  local pad=$((max_len - len))
  printf "${BG_TERM}${FG_MINT}║ ${color}%s%*s${FG_MINT} ║${RESET}\n" "$text" "$pad" ""
}

print_header() {
  printf "${BG_TERM}${FG_MINT}%s${RESET}\n" "$TOP"
  if (( COLS >= 76 )); then
    print_line "    ___   _____ ______ ____   ____   ______ ______ __  ___" "$FG_CYAN"
    print_line "   /   | / ___//_  __// __ \\ / __ \\ / ____// ____//  |/  /" "$FG_CYAN"
    print_line "  / /| | \\__ \\  / /  / /_/ // / / // / __ / __/  / /|_/ / " "$FG_MINT"
    print_line " / ___ |___/ / / /  / _, _// /_/ // /_/ // /___ / /  / /  " "$FG_MINT"
    print_line "/_/  |_/____/ /_/  /_/ |_| \\____/ \\____//_____//_/  /_/   " "$FG_SLATE"
    printf "${BG_TERM}${FG_MINT}%s${RESET}\n" "$SUB"
    print_line "[ ASTROG_SYS v3.6 ]   [ TTY-0 | BN-01 ]   [ DATE: ${DATE_KEY} ]" "$FG_CYAN"
  else
    print_line "ASTROG_SYS v3.6  [MOBILE 48c]" "$FG_CYAN"
    print_line "TTY-0 | BN-01 | ${DATE_KEY}" "$FG_SLATE"
  fi
  printf "${BG_TERM}${FG_MINT}%s${RESET}\n" "$SEP"
}

print_footer() {
  printf "${BG_TERM}${FG_MINT}%s${RESET}\n" "$SUB"
  print_line "PS1:(ia-local@BN-01)-[~/Astro]-[${COLS}c]-[READY]" "$FG_CYAN"
  printf "${BG_TERM}${FG_MINT}%s${RESET}\n" "$BOT"
}

# --- Moteur de rendu ASCII des constellations (Node.js) -----------------------
render_constellation_ascii() {
  local target_id="$1"
  local width=$((INNER - 2))
  local height=14
  (( COLS < 76 )) && height=10

  if ! command -v node >/dev/null 2>&1; then
    print_line "ERREUR : node est requis pour parser constellations.json" "$FG_SLATE"
    return 0
  fi

  if [[ ! -f "$KB_CONSTELLATIONS" ]]; then
    print_line "ERREUR : fichier introuvable : $KB_CONSTELLATIONS" "$FG_SLATE"
    print_line "Astuce : export ASTRO_DIR=/chemin/vers/Astro/docs" "$FG_MINT"
    return 0
  fi

  local output
  output="$(node - "$KB_CONSTELLATIONS" "$target_id" "$width" "$height" <<'NODE_EOF'
const fs = require('fs');
const [, , filePath, rawTarget, wStr, hStr] = process.argv;
const W = parseInt(wStr, 10);
const H = parseInt(hStr, 10);
const target = rawTarget.toLowerCase().trim();

let data;
try {
  data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
} catch (err) {
  console.log(`META:ERREUR JSON : ${err.message}`);
  process.exit(0);
}

const list = Array.isArray(data) ? data : (data.constellations || Object.values(data));

const c = list.find(x =>
  x && (
    (x.id && x.id.toLowerCase() === target) ||
    (x.name && x.name.toLowerCase().includes(target))
  )
);

if (!c) {
  console.log(`META:Constellation "${rawTarget}" introuvable.`);
  console.log('Utilisez --list-constellations pour voir les IDs.');
  process.exit(0);
}

const stars = Array.isArray(c.stars) ? c.stars : [];
const links = Array.isArray(c.links) ? c.links : [];

console.log(`META:CONSTELLATION : ${(c.name || c.id).toUpperCase()} (${c.element || 'n/a'})`);
console.log(`META:ETOILES: ${stars.length} | LIAISONS: ${links.length} | LEGENDE: @ * + o .`);
console.log('SEP');

if (stars.length === 0) {
  console.log('Aucune donnee d etoiles disponible.');
  process.exit(0);
}

const xs = stars.map(s => Number(s.x) || 0);
const ys = stars.map(s => Number(s.y) || 0);
const minX = Math.min(...xs), maxX = Math.max(...xs);
const minY = Math.min(...ys), maxY = Math.max(...ys);
const spanX = Math.max(maxX - minX, 1e-6);
const spanY = Math.max(maxY - minY, 1e-6);

const mapX = x => Math.round(1 + (((Number(x) || 0) - minX) / spanX) * (W - 3));
const mapY = y => Math.round(1 + (((Number(y) || 0) - minY) / spanY) * (H - 3));

const grid = Array.from({ length: H }, () => Array(W).fill(' '));

// Fond etoile discret
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    if (((x * 37 + y * 91) % 73) === 0) grid[y][x] = '.';
  }
}

// Trace des liaisons (Bresenham)
for (const pair of links) {
  if (!Array.isArray(pair) || pair.length < 2) continue;
  const s1 = stars[pair[0]];
  const s2 = stars[pair[1]];
  if (!s1 || !s2) continue;

  let x0 = mapX(s1.x), y0 = mapY(s1.y);
  const x1 = mapX(s2.x), y1 = mapY(s2.y);
  const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
  const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;

  while (true) {
    if (y0 >= 0 && y0 < H && x0 >= 0 && x0 < W && (grid[y0][x0] === ' ' || grid[y0][x0] === '.')) {
      const ch = Math.abs(dx) > Math.abs(dy) * 2 ? '-' :
                 Math.abs(dy) > Math.abs(dx) * 2 ? '|' :
                 ((x1 - x0) * (y1 - y0) >= 0 ? '\\' : '/');
      grid[y0][x0] = ch;
    }
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

// Placement des etoiles selon la magnitude
for (const s of stars) {
  const gx = mapX(s.x);
  const gy = mapY(s.y);
  if (gy < 0 || gy >= H || gx < 0 || gx >= W) continue;
  const mag = typeof s.mag === 'number' ? s.mag : 3;
  const glyph = mag <= 1.5 ? '@' : mag <= 2.8 ? '*' : mag <= 4.0 ? '+' : 'o';
  grid[gy][gx] = glyph;
}

for (const row of grid) {
  console.log(row.join(''));
}
NODE_EOF
)"

  while IFS= read -r row; do
    if [[ "$row" == META:* ]]; then
      print_line "${row#META:}" "$FG_CYAN"
    elif [[ "$row" == "SEP" ]]; then
      printf "${BG_TERM}${FG_MINT}%s${RESET}\n" "$SUB"
    else
      print_line "$row" "$FG_MINT"
    fi
  done <<< "$output"
}

list_constellations() {
  if ! command -v node >/dev/null 2>&1 || [[ ! -f "$KB_CONSTELLATIONS" ]]; then
    print_line "ERREUR : node ou $KB_CONSTELLATIONS introuvable." "$FG_SLATE"
    return 0
  fi

  print_line "CONSTELLATIONS DISPONIBLES (constellations.json)" "$FG_CYAN"
  printf "${BG_TERM}${FG_MINT}%s${RESET}\n" "$SUB"

  local output
  output="$(node - "$KB_CONSTELLATIONS" <<'NODE_EOF'
const fs = require('fs');
let data;
try {
  data = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
} catch (err) {
  console.log(`ERREUR JSON : ${err.message}`);
  process.exit(0);
}
const list = Array.isArray(data) ? data : (data.constellations || Object.values(data));
for (const c of list) {
  if (!c) continue;
  const id = String(c.id || '').padEnd(12, ' ');
  const name = String(c.name || '').padEnd(14, ' ');
  const el = String(c.element || '-').padEnd(6, ' ');
  const n = Array.isArray(c.stars) ? c.stars.length : 0;
  console.log(`${id} ${name} [${el}] ${n} etoiles`);
}
NODE_EOF
)"

  while IFS= read -r line; do
    print_line "$line" "$FG_MINT"
  done <<< "$output"
}

# --- Sortie JSON brute si --json ----------------------------------------------
if (( JSON_OUT == 1 )); then
  CONTEXT="couple"
  [[ "$MODE" == "mickael" ]] && CONTEXT="mickael"
  [[ "$MODE" == "sandra" ]] && CONTEXT="sandra"
  [[ "$MODE" == "sign" ]] && CONTEXT="zodiac-${SIGN}"
  [[ "$MODE" == "constellation" ]] && CONTEXT="constellation-${CONST_ID}"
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
    print_line "[1] --mickael             : L'Ancre (Vierge / Taureau)" "$FG_MINT"
    print_line "[2] --sandra              : La Voile (Belier / Gemeaux)" "$FG_MINT"
    print_line "[3] --couple              : Synastrie & Duo" "$FG_MINT"
    print_line "[4] --sign <id>           : Horoscope des 12 signes" "$FG_MINT"
    print_line "[5] --constellation <id>  : Carte stellaire ASCII" "$FG_MINT"
    print_line "[6] --list-constellations : Index JSON constellations" "$FG_MINT"
    print_line "[7] --echelles            : 5 Echelles Cosmiques (KB)" "$FG_MINT"
    print_line "[8] --mobile              : Bascule 48 colonnes" "$FG_SLATE"
    ;;
  mickael)
    print_line "PROFIL : MICKAEL (L'ANCRE)" "$FG_CYAN"
    print_line "NAISS. : 17/09/1987 21h10 | Cherbourg-Octeville" "$FG_MINT"
    print_line "SOLEIL : Vierge (Terre) | ASC : Taureau (Terre)" "$FG_MINT"
    print_line "FICHIER: data-mickael/${DATE_KEY}.json" "$FG_SLATE"
    printf "${BG_TERM}${FG_MINT}%s${RESET}\n" "$SUB"
    print_line "FOCUS  : Ancrage, rigueur du code, stabilite." "$FG_CYAN"
    ;;
  sandra)
    print_line "PROFIL : SANDRA (LA VOILE)" "$FG_CYAN"
    print_line "NAISS. : 27/03/1977 09h10 | Mantes-la-Jolie" "$FG_MINT"
    print_line "SOLEIL : Belier (Feu) | ASC : Gemeaux (Air)" "$FG_MINT"
    print_line "FICHIER: data-sandra/${DATE_KEY}.json" "$FG_SLATE"
    printf "${BG_TERM}${FG_MINT}%s${RESET}\n" "$SUB"
    print_line "FOCUS  : Elan vital, creativite, fluidite." "$FG_CYAN"
    ;;
  couple)
    print_line "SYNASTRIE : LE DUO (L'ANCRE & LA VOILE)" "$FG_CYAN"
    print_line "PONT   : Passerelle de Mercure [ACTIVE]" "$FG_MINT"
    print_line "FICHIER: data/${DATE_KEY}.json" "$FG_SLATE"
    printf "${BG_TERM}${FG_MINT}%s${RESET}\n" "$SUB"
    print_line "FOCUS  : Equilibre lenteur vs rapidite." "$FG_CYAN"
    ;;
  echelles)
    print_line "5 ECHELLES COSMIQUES (data/kb/echelle.json)" "$FG_CYAN"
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
    print_line "CIBLE  : data/zodiac/${DATE_KEY}.json" "$FG_SLATE"
    printf "${BG_TERM}${FG_MINT}%s${RESET}\n" "$SUB"
    print_line "SECTIONS: Ciel | Amour | Projets | Sport | Intim." "$FG_MINT"
    ;;
  list_const)
    list_constellations
    ;;
  constellation)
    render_constellation_ascii "$CONST_ID"
    ;;
esac

# Vérification rapide de la présence des fichiers JSON locaux
if [[ -f "$KB_CONSTELLATIONS" ]]; then
  print_line "KB CHECK : constellations.json [OK]" "$FG_CYAN"
else
  print_line "KB CHECK : constellations.json [OFFLINE]" "$FG_SLATE"
fi

print_footer
