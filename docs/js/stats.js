/**
 * stats.js — Tableau de bord statistique du Duo pour AstroHub v2.0 (@astrogem)
 * Dépendances : ./astro-engine.js, ./loader.js
 */

import { AstroEngine } from "./astro-engine.js";
import { loadJSON } from "./loader.js";

const ELEMENT_COLORS = {
    feu: "#ff4d6d",
    terre: "#52b788",
    air: "#4ea8de",
    eau: "#7b2cbf"
};

/**
 * Calcule la répartition des 4 éléments sur les 10 astres d'un snapshot.
 */
export function computeElementBalance(snap, mode = "tropical") {
    const counts = { feu: 0, terre: 0, air: 0, eau: 0 };
    const bodies = snap?.bodies || [];

    bodies.forEach(b => {
        const el = mode === "sidereal"
            ? b.siderealZodiac?.element
            : b.tropicalZodiac?.element;
        if (el && counts[el] !== undefined) counts[el]++;
    });

    const total = Math.max(bodies.length, 1);
    return {
        counts,
        percentages: {
            feu: Math.round((counts.feu / total) * 100),
            terre: Math.round((counts.terre / total) * 100),
            air: Math.round((counts.air / total) * 100),
            eau: Math.round((counts.eau / total) * 100)
        }
    };
}

/**
 * Dessine un graphique radar SVG simple pour les 4 éléments (Feu, Terre, Air, Eau).
 */
export function renderElementsRadarSVG(svgEl, balance) {
    if (!svgEl || !balance) return;
    const cx = 140, cy = 140, maxR = 95;
    const axes = [
        { key: "feu",   label: "Feu",   angle: -90 },
        { key: "air",   label: "Air",   angle: 0 },
        { key: "terre", label: "Terre", angle: 90 },
        { key: "eau",   label: "Eau",   angle: 180 }
    ];

    const pointAt = (ratio, angleDeg) => {
        const rad = (angleDeg * Math.PI) / 180;
        return {
            x: cx + Math.cos(rad) * maxR * ratio,
            y: cy + Math.sin(rad) * maxR * ratio
        };
    };

    const rings = [0.25, 0.5, 0.75, 1].map(r => {
        const pts = axes.map(a => {
            const p = pointAt(r, a.angle);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        }).join(" ");
        return `<polygon points="${pts}" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>`;
    }).join("");

    const dataPts = axes.map(a => {
        const ratio = Math.min(1, (balance.percentages[a.key] || 0) / 60);
        const p = pointAt(Math.max(0.1, ratio), a.angle);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(" ");

    const labels = axes.map(a => {
        const p = pointAt(1.22, a.angle);
        const color = ELEMENT_COLORS[a.key];
        return `
            <text x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" fill="${color}" font-size="12" font-weight="700" text-anchor="middle" dominant-baseline="central">
                ${a.label} (${balance.percentages[a.key]}%)
            </text>
        `;
    }).join("");

    svgEl.setAttribute("viewBox", "0 0 280 280");
    svgEl.innerHTML = `
        ${rings}
        <polygon points="${dataPts}" fill="rgba(78,168,222,0.25)" stroke="#4ea8de" stroke-width="2"/>
        ${labels}
    `;
}

/**
 * Initialise la page stats.html
 */
export async function initStats(selectors = {}) {
    const radarSvg = document.querySelector(selectors.radar || "#elements-radar-svg");
    const retroList = document.querySelector(selectors.retro || "#retrogrades-list");
    const balanceBars = document.querySelector(selectors.bars || "#elements-bars");
    const duoSummary = document.querySelector(selectors.duo || "#duo-stats-summary");

    const engine = new AstroEngine();
    await engine.init();

    const snap = engine.computeSnapshot(new Date(), 49.23, -0.18);
    const balance = computeElementBalance(snap, "tropical");

    // 1. Radar SVG
    renderElementsRadarSVG(radarSvg, balance);

    // 2. Barres de répartition des éléments
    if (balanceBars) {
        balanceBars.innerHTML = Object.entries(balance.percentages).map(([el, pct]) => `
            <div class="stat-bar-row">
                <div class="stat-bar-label">
                    <span style="color:${ELEMENT_COLORS[el]}; text-transform:capitalize; font-weight:700;">${el}</span>
                    <span>${balance.counts[el]} astre${balance.counts[el] > 1 ? "s" : ""} (${pct}%)</span>
                </div>
                <div class="progress-track">
                    <div class="progress-fill" style="width:${pct}%; background:${ELEMENT_COLORS[el]};"></div>
                </div>
            </div>
        `).join("");
    }

    // 3. Planètes rétrogrades du moment
    if (retroList) {
        const retros = snap.bodies.filter(b => b.isRetrograde);
        if (retros.length === 0) {
            retroList.innerHTML = `<p class="kb-empty">Aucune planète rétrograde aujourd'hui : énergie directe fluide.</p>`;
        } else {
            retroList.innerHTML = retros.map(b => `
                <div class="retro-item">
                    <strong style="color:${b.color};">${b.symbol} ${b.name}</strong>
                    <span class="motion-badge motion-retro">${b.speedDegPerDay.toFixed(2)}°/j</span>
                    <span class="retro-sign">${b.tropicalZodiac.formatted}</span>
                </div>
            `).join("");
        }
    }

    // 4. Croisement rapide Ancre (Mickael) / Voile (Sandra)
    if (duoSummary) {
        const duo = engine.analyzeDuoWithSky("1987-09-17", "1977-03-27", snap);
        const cfg = await loadJSON("./config.json", null);
        if (duo) {
            duoSummary.innerHTML = `
                <p><strong>${cfg?.title || "L'Ancre & La Voile"}</strong></p>
                <p><strong>Synergie native :</strong> ${duo.synergieBase}</p>
                <p><strong>L'Ancre (Mickael) :</strong> ${duo.transitA}</p>
                <p><strong>La Voile (Sandra) :</strong> ${duo.transitB}</p>
            `;
        }
    }

    return { snap, balance };
}
