#!/usr/bin/env bash
# ==============================================================================
# terminal_ascii_retro.sh
# Interface de terminal rétro-informatique en art ASCII (Truecolor 24-bit)
# Palette : Noir Terminal (#121818), Vert Phosphore Menthe (#6EE7B7),
#           Cyan Pâle ASCII (#A7F3D0), Vert Ardoise Sombre (#2F4F4F)
# ==============================================================================

set -u

# --- Codes ANSI Truecolor (RGB) ---
BG_DARK="\033[48;2;18;24;24m"        # #121818 Noir Terminal
FG_PRIMARY="\033[38;2;110;231;183m"  # #6EE7B7 Vert Phosphore Menthe
FG_SECONDARY="\033[38;2;167;243;208m"# #A7F3D0 Cyan Pâle ASCII
FG_ACCENT="\033[38;2;47;79;79m"      # #2F4F4F Vert Ardoise Sombre
BOLD="\033[1m"
DIM="\033[2m"
RESET="\033[0m"

WIDTH=72

# --- Restauration propre du terminal à la sortie ---
cleanup() {
    tput cnorm 2>/dev/null || true
    printf "${RESET}\n"
}
trap cleanup EXIT INT TERM

# --- Utilitaires d'affichage ---
repeat_char() {
    local char="$1"
    local count="$2"
    printf "%*s" "$count" "" | sed "s/ /$char/g"
}

draw_line() {
    local left="$1"
    local fill="$2"
    local right="$3"
    printf "${BG_DARK}${FG_ACCENT}%s%s%s${RESET}\n" \
        "$left" "$(repeat_char "$fill" $((WIDTH - 2)))" "$right"
}

print_row() {
    local text="$1"
    local color="${2:-$FG_PRIMARY}"
    local plain_len=${#text}
    local pad=$((WIDTH - 4 - plain_len))
    if (( pad < 0 )); then pad=0; fi
    printf "${BG_DARK}${FG_ACCENT}│${RESET}${BG_DARK} %b%s%*s ${FG_ACCENT}│${RESET}\n" \
        "$color" "$text" "$pad" ""
}

typewriter() {
    local text="$1"
    local delay="${2:-0.015}"
    local color="${3:-$FG_PRIMARY}"
    printf "${BG_DARK}${FG_ACCENT}│${RESET}${BG_DARK} %b" "$color"
    for (( i=0; i<${#text}; i++ )); do
        printf "%s" "${text:$i:1}"
        sleep "$delay"
    done
    local pad=$((WIDTH - 4 - ${#text}))
    if (( pad < 0 )); then pad=0; fi
    printf "%*s ${FG_ACCENT}│${RESET}\n" "$pad" ""
}

clear_screen() {
    printf "${BG_DARK}\033[2J\033[H"
}

# --- Bandeau principal ---
draw_header() {
    local now
    now="$(date '+%Y-%m-%d %H:%M:%S')"
    draw_line "┌" "─" "┐"
    print_row "TERMINAL_ASCII_RETRO v1.0              [OK]  $now" "${BOLD}${FG_SECONDARY}"
    draw_line "├" "─" "┤"
    print_row "  ____  _____ _____ ____   ___     ____ _   _ ____ ___ ___" "$FG_PRIMARY"
    print_row " |  _ \\| ____|_   _|  _ \\ / _ \\   / ___| | | / ___|_ _|_ _|" "$FG_PRIMARY"
    print_row " | |_) |  _|   | | | |_) | | | | | |   | | | \\___ \\| | | |" "$FG_SECONDARY"
    print_row " |  _ <| |___  | | |  _ <| |_| | | |___| |_| |___) | | | |" "$FG_PRIMARY"
    print_row " |_| \\_\\_____| |_| |_| \\_\\\\___/   \\____|\\___/|____/___|___|" "$FG_ACCENT"
    print_row " . : . : . : . : . : . : . : . : . : . : . : . : . : . : . : . : ." "$FG_ACCENT"
    draw_line "├" "─" "┤"
}

draw_footer() {
    draw_line "├" "─" "┤"
    print_row "CONSOLE READY  |  HOTE: $(hostname -s 2>/dev/null || echo 'local')  |  MODE: CRT-MONO" "${DIM}${FG_SECONDARY}"
    draw_line "└" "─" "┘"
}

# --- 1. Séquence d'amorçage ---
module_boot() {
    clear_screen
    draw_header
    typewriter "> INITIALISATION DU NOYAU GRAPHIQUE ASCII..." 0.02 "$FG_SECONDARY"
    typewriter "> VERIFICATION DES TRAMES PHOSPHORE (#6EE7B7)..." 0.015 "$FG_PRIMARY"
    typewriter "> CALIBRATION DU FOND ANTHRACITE (#121818)..." 0.015 "$FG_PRIMARY"
    print_row "" "$FG_PRIMARY"
    local bar_total=40
    for (( i=0; i<=bar_total; i+=2 )); do
        local filled empty pct
        filled="$(repeat_char "#" "$i")"
        empty="$(repeat_char "." $((bar_total - i)))"
        pct=$(( i * 100 / bar_total ))
        printf "\r${BG_DARK}${FG_ACCENT}│${RESET}${BG_DARK} ${FG_PRIMARY}CHARGEMENT [${FG_SECONDARY}%s${FG_ACCENT}%s${FG_PRIMARY}] %3d%%              ${FG_ACCENT}│${RESET}" \
            "$filled" "$empty" "$pct"
        sleep 0.03
    done
    printf "\n"
    print_row "" "$FG_PRIMARY"
    typewriter "> STATUT : SYSTEME OPERATIONNEL." 0.02 "$BOLD$FG_SECONDARY"
    draw_footer
    read -r -p "  [Entrée pour revenir au menu] " _
}

# --- 2. Télémétrie système ---
module_sysinfo() {
    clear_screen
    draw_header
    local kernel uptime_str user_str shell_str
    kernel="$(uname -sr 2>/dev/null || echo 'Inconnu')"
    uptime_str="$(uptime -p 2>/dev/null || echo 'N/A')"
    user_str="${USER:-$(whoami 2>/dev/null || echo 'user')}"
    shell_str="${SHELL:-/bin/bash}"

    print_row "[ MODULE : TELEMETRIE SYSTEME ]" "${BOLD}${FG_SECONDARY}"
    print_row "" "$FG_PRIMARY"
    print_row "  UTILISATEUR  : $user_str" "$FG_PRIMARY"
    print_row "  NOYAU        : $kernel" "$FG_PRIMARY"
    print_row "  SHELL        : $shell_str" "$FG_PRIMARY"
    print_row "  UPTIME       : $uptime_str" "$FG_PRIMARY"
    print_row "  DIMENSIONS   : $(tput cols 2>/dev/null || echo '?')x$(tput lines 2>/dev/null || echo '?') cols/lignes" "$FG_SECONDARY"
    print_row "" "$FG_PRIMARY"
    print_row "  PALETTE ACTIVE :" "$FG_SECONDARY"
    print_row "  ██ #121818  Noir Terminal (fond)" "$FG_ACCENT"
    print_row "  ██ #6EE7B7  Vert Phosphore Menthe (primaire)" "$FG_PRIMARY"
    print_row "  ██ #A7F3D0  Cyan Pale ASCII (secondaire)" "$FG_SECONDARY"
    print_row "  ██ #2F4F4F  Vert Ardoise Sombre (accent)" "$FG_ACCENT"
    draw_footer
    read -r -p "  [Entrée pour revenir au menu] " _
}

# --- 3. Animation trame de caractères ---
module_wave() {
    clear_screen
    tput civis 2>/dev/null || true
    local chars=("." ":" "-" "=" "+" "*" "#" "@")
    local frames=45
    local t
    for (( t=0; t<frames; t++ )); do
        printf "\033[H"
        draw_header
        print_row "[ MODULE : ONDE ASCII INTERFERENTIELLE ]  FRAME $((t+1))/$frames" "${BOLD}${FG_SECONDARY}"
        print_row "" "$FG_PRIMARY"
        for (( y=0; y<8; y++ )); do
            local line=""
            for (( x=0; x<62; x++ )); do
                local v=$(( (x + t * 2 + y * 3) % 16 ))
                local idx=$(( v < 8 ? v : 15 - v ))
                line+="${chars[$idx]}"
            done
            if (( y % 2 == 0 )); then
                print_row "  $line" "$FG_PRIMARY"
            else
                print_row "  $line" "$FG_ACCENT"
            fi
        done
        print_row "" "$FG_PRIMARY"
        draw_footer
        sleep 0.06
    done
    tput cnorm 2>/dev/null || true
    read -r -p "  [Entrée pour revenir au menu] " _
}

# --- Menu principal ---
main() {
    while true; do
        clear_screen
        draw_header
        print_row "SELECTIONNEZ UN MODULE :" "${BOLD}${FG_SECONDARY}"
        print_row "" "$FG_PRIMARY"
        print_row "  [1] Sequence d'amorcage CRT" "$FG_PRIMARY"
        print_row "  [2] Telemetrie systeme & palette" "$FG_PRIMARY"
        print_row "  [3] Animation de trame ASCII" "$FG_PRIMARY"
        print_row "  [Q] Quitter le terminal" "$FG_ACCENT"
        print_row "" "$FG_PRIMARY"
        draw_footer
        printf "\n${BG_DARK}${FG_SECONDARY}  > Choix : ${RESET}"
        read -r choice
        case "$choice" in
            1) module_boot ;;
            2) module_sysinfo ;;
            3) module_wave ;;
            q|Q) break ;;
            *) ;;
        esac
    done
}

main
