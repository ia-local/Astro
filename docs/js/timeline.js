/**
 * timeline.js — Moteur d'animation temporelle SVG pour AstroHub v2.0 (@astrogem)
 * Pilote le timestamp (ms) seconde par seconde ou en accéléré via requestAnimationFrame.
 */

export const SPEED_PRESETS = [
    { label: "1x (temps réel)", value: 1 },
    { label: "60x (1 min/s)",   value: 60 },
    { label: "3600x (1 h/s)",   value: 3600 },
    { label: "86400x (1 j/s)",  value: 86400 }
];

export class TimelineController {
    /**
     * @param {Object} options
     * @param {Date}   [options.initialDate] - Date de départ (défaut : maintenant)
     * @param {number} [options.speed]       - Facteur d'accélération (1 = seconde par seconde)
     * @param {number} [options.minIntervalMs] - Cadence minimale du callback onTick (évite la surcharge SVG)
     * @param {Function} [options.onTick]    - Appelé à chaque mise à jour : onTick(currentDate, state)
     */
    constructor(options = {}) {
        this.currentTimeMs = (options.initialDate ? new Date(options.initialDate) : new Date()).getTime();
        this.speed = options.speed ?? 1;
        this.minIntervalMs = options.minIntervalMs ?? 250; // ~4 FPS max par défaut pour le SVG
        this.onTick = typeof options.onTick === "function" ? options.onTick : () => {};

        this.isPlaying = false;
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
            date: this.getDate()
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

    shiftSeconds(seconds) {
        this.currentTimeMs += seconds * 1000;
        this.emit(true);
    }

    resetToNow() {
        this.currentTimeMs = Date.now();
        this.emit(true);
    }

    _loop = (frameMs) => {
        if (!this.isPlaying) return;
        const deltaRealMs = frameMs - this._lastFrameMs;
        this._lastFrameMs = frameMs;

        // Avance du timestamp simulé selon la vitesse choisie
        this.currentTimeMs += deltaRealMs * this.speed;
        this.emit(false);

        this._rafId = requestAnimationFrame(this._loop);
    };

    destroy() {
        this.pause();
    }
}

/**
 * Branche rapidement une barre de contrôles HTML standard sur TimelineController.
 */
export function bindTimelineControls(controller, selectors = {}) {
    const playBtn = document.querySelector(selectors.play || "#tl-play-btn");
    const nowBtn = document.querySelector(selectors.now || "#tl-now-btn");
    const speedSelect = document.querySelector(selectors.speed || "#tl-speed-select");
    const clockLabel = document.querySelector(selectors.clock || "#tl-clock-label");
    const scrubber = document.querySelector(selectors.scrubber || "#tl-scrubber");

    if (speedSelect && speedSelect.options.length === 0) {
        speedSelect.innerHTML = SPEED_PRESETS.map(
            p => `<option value="${p.value}" ${p.value === controller.speed ? "selected" : ""}>${p.label}</option>`
        ).join("");
    }

    if (playBtn) {
        playBtn.addEventListener("click", () => {
            const playing = controller.toggle();
            playBtn.textContent = playing ? "⏸ Pause" : "▶ Lecture";
            playBtn.setAttribute("aria-pressed", String(playing));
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

    // Scrubber sur 24h (0..86400 secondes dans la journée courante)
    if (scrubber) {
        scrubber.addEventListener("input", (e) => {
            const secondsOfDay = Number(e.target.value);
            const d = controller.getDate();
            d.setHours(0, 0, 0, 0);
            d.setSeconds(secondsOfDay);
            controller.setDate(d);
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
