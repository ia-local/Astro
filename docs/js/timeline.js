/**
 * timeline.js — Moteur d'animation temporelle SVG & Synchronisation Space/Time pour AstroHub v2.2
 * Mobile-first : bouton compact ▶ / ⏸, synchro des selects et rafraîchissement selon le référentiel.
 */

import { loadJSON } from "./loader.js";

export const SPEED_PRESETS = [
    { label: "1x", value: 1 },
    { label: "60x (1m/s)", value: 60 },
    { label: "3600x (1h/s)", value: 3600 },
    { label: "86400x (1j/s)", value: 86400 }
];

export const ZODIAC_SPACE_TIME = [
    { id: "Aries",       name: "Bélier",     glyph: "♈", tropStart: "03-21", tropEnd: "04-19", sidStart: "04-14", sidEnd: "05-14", labelTrop: "21 mars – 19 avr.",   labelSid: "14 avr. – 14 mai" },
    { id: "Taurus",      name: "Taureau",    glyph: "♉", tropStart: "04-20", tropEnd: "05-20", sidStart: "05-15", sidEnd: "06-14", labelTrop: "20 avr. – 20 mai",    labelSid: "15 mai – 14 juin" },
    { id: "Gemini",      name: "Gémeaux",    glyph: "♊", tropStart: "05-21", tropEnd: "06-20", sidStart: "06-15", sidEnd: "07-15", labelTrop: "21 mai – 20 juin",    labelSid: "15 juin – 15 juil." },
    { id: "Cancer",      name: "Cancer",     glyph: "♋", tropStart: "06-21", tropEnd: "07-22", sidStart: "07-16", sidEnd: "08-15", labelTrop: "21 juin – 22 juil.",  labelSid: "16 juil. – 15 août" },
    { id: "Leo",         name: "Lion",       glyph: "♌", tropStart: "07-23", tropEnd: "08-22", sidStart: "08-16", sidEnd: "09-15", labelTrop: "23 juil. – 22 août",  labelSid: "16 août – 15 sept." },
    { id: "Virgo",       name: "Vierge",     glyph: "♍", tropStart: "08-23", tropEnd: "09-22", sidStart: "09-16", sidEnd: "10-15", labelTrop: "23 août – 22 sept.",  labelSid: "16 sept. – 15 oct." },
    { id: "Libra",       name: "Balance",    glyph: "♎", tropStart: "09-23", tropEnd: "10-22", sidStart: "10-16", sidEnd: "11-15", labelTrop: "23 sept. – 22 oct.",  labelSid: "16 oct. – 15 nov." },
    { id: "Scorpius",    name: "Scorpion",   glyph: "♏", tropStart: "10-23", tropEnd: "11-21", sidStart: "11-16", sidEnd: "12-15", labelTrop: "23 oct. – 21 nov.",   labelSid: "16 nov. – 15 déc." },
    { id: "Sagittarius", name: "Sagittaire", glyph: "♐", tropStart: "11-22", tropEnd: "12-21", sidStart: "12-16", sidEnd: "01-14", labelTrop: "22 nov. – 21 déc.",   labelSid: "16 déc. – 14 jan." },
    { id: "Capricornus", name: "Capricorne", glyph: "♑", tropStart: "12-22", tropEnd: "01-19", sidStart: "01-15", sidEnd: "02-12", labelTrop: "22 déc. – 19 jan.",   labelSid: "15 jan. – 12 fév." },
    { id: "Aquarius",    name: "Verseau",    glyph: "♒", tropStart: "01-20", tropEnd: "02-18", sidStart: "02-13", sidEnd: "03-14", labelTrop: "20 jan. – 18 fév.",   labelSid: "13 fév. – 14 mars" },
    { id: "Pisces",      name: "Poissons",   glyph: "♓", tropStart: "02-19", tropEnd: "03-20", sidStart: "03-15", sidEnd: "04-13", labelTrop: "19 fév. – 20 mars",   labelSid: "15 mars – 13 avr." }
];

const SEASON_DEFAULT_DATES = {
    printemps: "03-20",
    ete: "06-21",
    automne: "09-22",
    hiver: "12-21"
};

export class TimelineController {
    constructor(options = {}) {
        this.currentTimeMs = (options.initialDate ? new Date(options.initialDate) : new Date()).getTime();
        this.speed = options.speed ?? 1;
        this.minIntervalMs = options.minIntervalMs ?? 250;
        this.onTick = typeof options.onTick === "function" ? options.onTick : () => {};
        this.onSpaceTimeSelect = typeof options.onSpaceTimeSelect === "function" ? options.onSpaceTimeSelect : () => {};

        this.isPlaying = false;
        this.activeSeasonId = null;
        this.activeConstellationId = null;
        this._rafId = null;
        this._lastFrameMs = 0;
        this._lastEmitMs = 0;
    }

    getDate() {
        return new Date(this.currentTimeMs);
    }

    getState() {
        return {
            isPlaying: this.isPlaying,
            speed: this.speed,
            timestamp: this.currentTimeMs,
            date: this.getDate(),
            activeSeasonId: this.activeSeasonId,
            activeConstellationId: this.activeConstellationId
        };
    }

    emit(force = false) {
        const now = performance.now();
        if (force || now - this._lastEmitMs >= this.minIntervalMs) {
            this._lastEmitMs = now;
            this.onTick(this.getDate(), this.getState());
        }
    }

    play() {
        if (this.isPlaying) return;
        this.isPlaying = true;
        this._lastFrameMs = performance.now();
        this._loop(this._lastFrameMs);
        this.emit(true);
    }

    pause() {
        if (!this.isPlaying) return;
        this.isPlaying = false;
        if (this._rafId !== null) {
            cancelAnimationFrame(this._rafId);
            this._rafId = null;
        }
        this.emit(true);
    }

    toggle() {
        if (this.isPlaying) this.pause();
        else this.play();
        return this.isPlaying;
    }

    setSpeed(multiplier) {
        const value = Number(multiplier);
        if (!Number.isFinite(value) || value === 0) return;
        this.speed = value;
        this.emit(true);
    }

    setDate(date) {
        const d = date instanceof Date ? date : new Date(date);
        if (Number.isNaN(d.getTime())) return;
        this.currentTimeMs = d.getTime();
        this.emit(true);
    }

    jumpToSeason(seasonId) {
        const mmdd = SEASON_DEFAULT_DATES[seasonId];
        if (!mmdd) return;
        const [month, day] = mmdd.split("-").map(Number);
        const d = this.getDate();
        d.setMonth(month - 1, day);
        this.activeSeasonId = seasonId;
        this.setDate(d);
        this.onSpaceTimeSelect({ type: "season", id: seasonId, date: d });
    }

    jumpToConstellation(constellationId, mode = "tropical") {
        const entry = ZODIAC_SPACE_TIME.find(z => z.id === constellationId);
        if (!entry) return;
        const mmdd = mode === "sideral" ? entry.sidStart : entry.tropStart;
        const [month, day] = mmdd.split("-").map(Number);
        const d = this.getDate();
        d.setMonth(month - 1, day);
        this.activeConstellationId = entry.id;
        this.setDate(d);
        this.onSpaceTimeSelect({ type: "constellation", id: entry.id, mode, entry, date: d });
    }

    shiftSeconds(seconds) {
        this.currentTimeMs += seconds * 1000;
        this.emit(true);
    }

    resetToNow() {
        this.currentTimeMs = Date.now();
        this.activeSeasonId = null;
        this.emit(true);
    }

    _loop = (frameMs) => {
        if (!this.isPlaying) return;
        const deltaRealMs = frameMs - this._lastFrameMs;
        this._lastFrameMs = frameMs;

        this.currentTimeMs += deltaRealMs * this.speed;
        this.emit(false);

        this._rafId = requestAnimationFrame(this._loop);
    };

    destroy() {
        this.pause();
    }
}

export function bindTimelineControls(controller, selectors = {}) {
    const playBtn = document.querySelector(selectors.play || "#tl-play-btn");
    const nowBtn = document.querySelector(selectors.now || "#tl-now-btn");
    const speedSelect = document.querySelector(selectors.speed || "#tl-speed-select");
    const clockLabel = document.querySelector(selectors.clock || "#tl-clock-label");
    const scrubber = document.querySelector(selectors.scrubber || "#tl-scrubber");
    const seasonSelect = document.querySelector(selectors.season || "#tl-season-select");
    const constellationSelect = document.querySelector(selectors.constellation || "#tl-constellation-select");

    if (speedSelect && speedSelect.options.length === 0) {
        speedSelect.innerHTML = SPEED_PRESETS.map(
            p => `<option value="${p.value}" ${p.value === controller.speed ? "selected" : ""}>${p.label}</option>`
        ).join("");
    }

    if (playBtn) {
        playBtn.addEventListener("click", () => {
            const playing = controller.toggle();
            playBtn.textContent = playing ? "⏸" : "▶";
            playBtn.setAttribute("aria-pressed", String(playing));
            playBtn.setAttribute("aria-label", playing ? "Mettre en pause" : "Lancer la lecture");
        });
    }

    if (nowBtn) {
        nowBtn.addEventListener("click", () => controller.resetToNow());
    }

    if (speedSelect) {
        speedSelect.addEventListener("change", (e) => {
            controller.setSpeed(e.target.value);
        });
    }

    if (scrubber) {
        scrubber.addEventListener("input", (e) => {
            const secondsOfDay = Number(e.target.value);
            const d = controller.getDate();
            d.setHours(0, 0, 0, 0);
            d.setSeconds(secondsOfDay);
            controller.setDate(d);
        });
    }

    if (seasonSelect || constellationSelect) {
        hydrateSpaceTimeFilters(controller, {
            seasonSelect,
            constellationSelect,
            getMode: selectors.getMode || (() => "tropical")
        });
    }

    const originalOnTick = controller.onTick;
    controller.onTick = (date, state) => {
        if (clockLabel) {
            clockLabel.textContent = date.toLocaleTimeString("fr-FR", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit"
            });
        }
        if (scrubber && document.activeElement !== scrubber) {
            const secs = date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds();
            scrubber.value = String(secs);
        }
        originalOnTick(date, state);
    };

    controller.emit(true);
    return controller;
}

export async function hydrateSpaceTimeFilters(controller, { seasonSelect, constellationSelect, getMode }) {
    const [saisonsData, constellationsData] = await Promise.all([
        loadJSON("./data/kb/saisons.json", { seasons: [] }),
        loadJSON("./data/kb/constellations.json", { constellations: [] })
    ]);

    const seasons = Array.isArray(saisonsData?.seasons) ? saisonsData.seasons : [];
    const constellationsKB = Array.isArray(constellationsData?.constellations) ? constellationsData.constellations : [];

    if (seasonSelect && seasons.length) {
        seasonSelect.innerHTML = `<option value="">Saison…</option>` + seasons.map(s => `
            <option value="${s.id}" ${s.id === saisonsData.activeSeasonId ? "selected" : ""}>
                ${s.cardinalGlyph || ""} ${s.name}
            </option>
        `).join("");

        seasonSelect.addEventListener("change", (e) => {
            if (!e.target.value) return;
            controller.jumpToSeason(e.target.value);
        });
    }

    if (constellationSelect) {
        const mode = getMode();
        constellationSelect.innerHTML = `<option value="">Constellation…</option>` + ZODIAC_SPACE_TIME.map(z => {
            const kb = constellationsKB.find(c => c.id === z.id);
            const dates = mode === "sideral" ? z.labelSid : z.labelTrop;
            const starsCount = kb?.stars?.length ? ` · ${kb.stars.length}★` : "";
            return `<option value="${z.id}">${z.glyph} ${z.name} (${dates}${starsCount})</option>`;
        }).join("");

        constellationSelect.addEventListener("change", (e) => {
            if (!e.target.value) return;
            controller.jumpToConstellation(e.target.value, getMode());
        });
    }
}
