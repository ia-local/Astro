/**
 * zodiac-map-svg.js — Cartographie SVG pour AstroHub (@astrogem)
 * Compatible avec astro-engine.js et loader.js
 * Inclut : Cercle Zodiacal (5 Échelles), Horizon Solaire & Timeline
 */

export const ZODIAC_SIGNS = [
    { name: "Bélier",     glyph: "♈", element: "feu",   color: "#ff4d6d" },
    { name: "Taureau",    glyph: "♉", element: "terre", color: "#52b788" },
    { name: "Gémeaux",    glyph: "♊", element: "air",   color: "#4ea8de" },
    { name: "Cancer",     glyph: "♋", element: "eau",   color: "#7b2cbf" },
    { name: "Lion",       glyph: "♌", element: "feu",   color: "#ff4d6d" },
    { name: "Vierge",     glyph: "♍", element: "terre", color: "#52b788" },
    { name: "Balance",    glyph: "♎", element: "air",   color: "#4ea8de" },
    { name: "Scorpion",   glyph: "♏", element: "eau",   color: "#7b2cbf" },
    { name: "Sagittaire", glyph: "♐", element: "feu",   color: "#ff4d6d" },
    { name: "Capricorne", glyph: "♑", element: "terre", color: "#52b788" },
    { name: "Verseau",    glyph: "♒", element: "air",   color: "#4ea8de" },
    { name: "Poissons",   glyph: "♓", element: "eau",   color: "#7b2cbf" }
];

function polarToCartesian(cx, cy, r, angleDeg) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return {
        x: cx + r * Math.cos(rad),
        y: cy + r * Math.sin(rad)
    };
}

function describeArc(cx, cy, r, startAngle, endAngle) {
    const start = polarToCartesian(cx, cy, r, endAngle);
    const end = polarToCartesian(cx, cy, r, startAngle);
    const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
    return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

/**
 * 1. CERCLE ZODIACAL — ROUE DES 5 ÉCHELLES
 */
export function renderZodiacWheel(svgEl, snap, options = {}) {
    if (!svgEl || !snap) return;
    const mode = options.referentialMode || "double"; // double | sideral | tropical
    const cx = 310, cy = 310;
    const ayanamsa = snap.ayanamsaDeg || 24.1;

    const layers = [];

    // Fond subtil
    layers.push(`<circle cx="${cx}" cy="${cy}" r="295" fill="rgba(10,14,23,0.72)" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>`);

    // Échelle 5 : Anneau Galactique / Sidéral (externe)
    if (mode === "double" || mode === "sideral") {
        let g5 = `<g data-scale="5">`;
        ZODIAC_SIGNS.forEach((sign, i) => {
            const start = i * 30;
            const end = start + 30;
            const mid = start + 15;
            const pTxt = polarToCartesian(cx, cy, 272, mid);
            const pLine = polarToCartesian(cx, cy, 290, start);
            const pIn = polarToCartesian(cx, cy, 250, start);

            g5 += `<path d="${describeArc(cx, cy, 272, start, end)}" fill="none" stroke="${sign.color}" stroke-width="26" stroke-opacity="0.18" data-element="${sign.element}"/>`;
            g5 += `<line x1="${pIn.x}" y1="${pIn.y}" x2="${pLine.x}" y2="${pLine.y}" stroke="rgba(255,255,255,0.16)" stroke-width="1"/>`;
            g5 += `<text x="${pTxt.x}" y="${pTxt.y}" fill="${sign.color}" font-size="14" font-weight="700" text-anchor="middle" dominant-baseline="central" data-element="${sign.element}">${sign.glyph}</text>`;
        });

        // Marqueur Centre Galactique (GC)
        const gcLon = snap.galacticCenterSidereal ?? 242.7;
        const pGC = polarToCartesian(cx, cy, 250, gcLon);
        g5 += `<g data-element="gc">
            <line x1="${cx}" y1="${cy}" x2="${pGC.x}" y2="${pGC.y}" stroke="#b5179e" stroke-width="1.5" stroke-dasharray="4 4" stroke-opacity="0.7"/>
            <circle cx="${pGC.x}" cy="${pGC.y}" r="6" fill="#b5179e"/>
            <text x="${pGC.x}" y="${pGC.y - 10}" fill="#e0aaff" font-size="10" font-weight="800" text-anchor="middle">GC</text>
        </g>`;
        g5 += `</g>`;
        layers.push(g5);
    }

    // Échelle 4 : Anneau Tropical (saisonnier)
    if (mode === "double" || mode === "tropical") {
        let g4 = `<g data-scale="4">`;
        const rMid = mode === "double" ? 228 : 270;
        const rOut = rMid + 16;
        const rIn = rMid - 16;
        const offset = mode === "double" ? ayanamsa : 0;

        ZODIAC_SIGNS.forEach((sign, i) => {
            const start = i * 30 - offset;
            const end = start + 30;
            const mid = start + 15;
            const pTxt = polarToCartesian(cx, cy, rMid, mid);
            const pA = polarToCartesian(cx, cy, rIn, start);
            const pB = polarToCartesian(cx, cy, rOut, start);

            g4 += `<path d="${describeArc(cx, cy, rMid, start, end)}" fill="none" stroke="${sign.color}" stroke-width="18" stroke-opacity="0.14" data-element="${sign.element}"/>`;
            g4 += `<line x1="${pA.x}" y1="${pA.y}" x2="${pB.x}" y2="${pB.y}" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>`;
            g4 += `<text x="${pTxt.x}" y="${pTxt.y}" fill="${sign.color}" font-size="11" text-anchor="middle" dominant-baseline="central" opacity="0.9" data-element="${sign.element}">${sign.glyph}</text>`;
        });
        g4 += `</g>`;
        layers.push(g4);
    }

    // Échelle 3 : Planètes Lentes (Jupiter → Pluton)
    // Échelle 2 : Planètes Rapides (Soleil, Mercure, Vénus, Mars)
    // Échelle 1 : Terre & Lune (cœur géophysique / marées)
    const scaleRadius = { 3: 178, 2: 128, 1: 72 };
    const slowKeys = new Set(["Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"]);

    const grouped = { 1: [], 2: [], 3: [] };
    (snap.bodies || []).forEach(b => {
        if (b.key === "Moon") grouped[1].push(b);
        else if (slowKeys.has(b.key)) grouped[3].push(b);
        else grouped[2].push(b);
    });

    [3, 2, 1].forEach(scaleId => {
        const r = scaleRadius[scaleId];
        let g = `<g data-scale="${scaleId}">`;
        g += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1" stroke-dasharray="${scaleId === 1 ? '3 3' : 'none'}"/>`;

        grouped[scaleId].forEach(b => {
            const lon = mode === "tropical"
                ? (b.tropicalZodiac?.degreeTotal ?? b.lon ?? 0)
                : (b.siderealZodiac?.degreeTotal ?? b.lon ?? 0);
            const signIdx = Math.floor(((lon % 360) + 360) % 360 / 30);
            const element = ZODIAC_SIGNS[signIdx]?.element || "air";
            const pos = polarToCartesian(cx, cy, r, lon);
            const color = b.color || ZODIAC_SIGNS[signIdx]?.color || "#ffffff";

            g += `<g data-element="${element}" class="planet-node">
                <circle cx="${pos.x}" cy="${pos.y}" r="${scaleId === 1 ? 10 : 8}" fill="rgba(10,14,23,0.9)" stroke="${color}" stroke-width="2"/>
                <text x="${pos.x}" y="${pos.y}" fill="${color}" font-size="${scaleId === 1 ? 11 : 10}" font-weight="700" text-anchor="middle" dominant-baseline="central">${b.symbol || "•"}</text>
            </g>`;
        });

        g += `</g>`;
        layers.push(g);
    });

    // Noyau Terre central
    layers.push(`<circle cx="${cx}" cy="${cy}" r="18" fill="rgba(78,168,222,0.18)" stroke="#4ea8de" stroke-width="1.5"/>`);
    layers.push(`<text x="${cx}" y="${cy}" fill="#f4f6f9" font-size="11" text-anchor="middle" dominant-baseline="central">⊕</text>`);

    svgEl.innerHTML = layers.join("");
}

/**
 * 2. HORIZON SOLAIRE (Courbe de hauteur Soleil & Lune sur la journée)
 */
export function renderSolarHorizon(svgEl, snap, currentDate = new Date(), options = {}) {
    if (!svgEl || !snap) return;

    const W = 620;
    const H = 180;
    const padX = 28;
    const horizonY = 122; // Ligne d'horizon (0°)
    const maxAltPx = 90;  // Hauteur max au-dessus de l'horizon

    const planetsKB = options.planetsKB || {};
    const constellations = options.constellations || [];

    // 1. Calcul du temps exact (seconde par seconde depuis timeline.js)
    const secsOfDay =
        currentDate.getHours() * 3600 +
        currentDate.getMinutes() * 60 +
        currentDate.getSeconds();
    const dayRatio = secsOfDay / 86400;
    const cursorX = padX + dayRatio * (W - padX * 2);

    // 2. Constellation active du Soleil (sidéral / UAI)
    const sunConstId = snap.sun?.iauConstellation || "";
    const activeConst = constellations.find(
        c => c.id.toLowerCase() === sunConstId.toLowerCase() ||
             c.name.toLowerCase() === (snap.sun?.siderealZodiac?.signName || "").toLowerCase()
    ) || constellations[0];

    let constellationLayer = "";
    if (activeConst && Array.isArray(activeConst.stars)) {
        const starPts = activeConst.stars.map(s => ({
            ...s,
            px: padX + s.x * (W - padX * 2),
            py: 18 + s.y * (horizonY - 28)
        }));

        const lines = (activeConst.links || []).map(([a, b]) => {
            const s1 = starPts[a];
            const s2 = starPts[b];
            if (!s1 || !s2) return "";
            return `<line x1="${s1.px.toFixed(1)}" y1="${s1.py.toFixed(1)}" x2="${s2.px.toFixed(1)}" y2="${s2.py.toFixed(1)}" stroke="rgba(148,163,184,0.35)" stroke-width="1" stroke-dasharray="2 2"/>`;
        }).join("");

        const dots = starPts.map(s => {
            const r = Math.max(1.4, 3.2 - (s.mag || 3) * 0.35);
            return `
                <circle cx="${s.px.toFixed(1)}" cy="${s.py.toFixed(1)}" r="${r.toFixed(1)}" fill="#e2e8f0" opacity="0.85"/>
                <text x="${(s.px + 4).toFixed(1)}" y="${(s.py - 3).toFixed(1)}" fill="rgba(226,232,240,0.55)" font-size="8">${s.name}</text>
            `;
        }).join("");

        constellationLayer = `
            <g class="horizon-constellation" data-constellation="${activeConst.id}">
                ${lines}
                ${dots}
                <text x="${W - padX}" y="18" fill="rgba(148,163,184,0.75)" font-size="9" text-anchor="end">
                    Constellation : ${activeConst.name}
                </text>
            </g>
        `;
    }

    // 3. Courbe solaire & courbe lunaire (24h)
    const buildCurve = (phaseOffset, amplitude) => {
        const pts = [];
        for (let i = 0; i <= 48; i++) {
            const t = i / 48;
            const x = padX + t * (W - padX * 2);
            const angle = (t - 0.5) * Math.PI * 2 + phaseOffset;
            const y = horizonY - Math.cos(angle) * amplitude;
            pts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
        }
        return pts.join(" ");
    };

    const sunAlt = Math.max(-35, Math.min(85, snap.sun?.altitude ?? 0));
    const moonAlt = Math.max(-35, Math.min(85, snap.moon?.altitude ?? 0));

    const sunY = horizonY - (sunAlt / 90) * maxAltPx;
    const moonY = horizonY - (moonAlt / 90) * maxAltPx;

    // 4. Planètes visibles/actives issues de snap.bodies + planets.json
    const planetMarkers = (snap.bodies || [])
        .filter(b => b.key !== "Sun" && b.key !== "Moon")
        .map(b => {
            const azRatio = ((b.azimuth ?? 180) % 360) / 360;
            const px = padX + azRatio * (W - padX * 2);
            const py = horizonY - (Math.max(-25, Math.min(80, b.altitude ?? 0)) / 90) * maxAltPx;
            const kbInfo = planetsKB[b.key.toLowerCase()];
            const title = `${b.name} (${b.tropicalZodiac?.signName || ""}) — Alt ${b.altitude.toFixed(1)}°${kbInfo?.cycle ? ` • ${kbInfo.cycle}` : ""}`;
            return `
                <g class="horizon-planet" opacity="${b.altitude >= 0 ? "1" : "0.45"}">
                    <title>${title}</title>
                    <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4" fill="${b.color || "#94a3b8"}" stroke="#070b14" stroke-width="1"/>
                    <text x="${px.toFixed(1)}" y="${(py - 7).toFixed(1)}" fill="${b.color || "#e2e8f0"}" font-size="9" text-anchor="middle">${b.symbol || b.name[0]}</text>
                </g>
            `;
        }).join("");

    // 5. Rendu complet du SVG
    svgEl.innerHTML = `
        <defs>
            <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#0b132b"/>
                <stop offset="70%" stop-color="#1c2541"/>
                <stop offset="100%" stop-color="#070b14"/>
            </linearGradient>
        </defs>

        <!-- Fond voûte céleste -->
        <rect x="0" y="0" width="${W}" height="${H}" rx="10" fill="url(#skyGrad)"/>

        <!-- Constellation active -->
        ${constellationLayer}

        <!-- Courbes d'horizon solaire et lunaire -->
        <path d="${buildCurve(0, 62)}" fill="none" stroke="rgba(255,209,102,0.45)" stroke-width="2"/>
        <path d="${buildCurve(Math.PI * 0.65, 50)}" fill="none" stroke="rgba(144,224,239,0.38)" stroke-width="1.6" stroke-dasharray="4 3"/>

        <!-- Ligne d'horizon (0°) -->
        <line x1="${padX}" y1="${horizonY}" x2="${W - padX}" y2="${horizonY}" stroke="rgba(148,163,184,0.65)" stroke-width="1.2"/>
        <text x="${padX}" y="${horizonY + 14}" fill="rgba(148,163,184,0.75)" font-size="9">00h</text>
        <text x="${W / 2}" y="${horizonY + 14}" fill="rgba(148,163,184,0.75)" font-size="9" text-anchor="middle">12h (Midi)</text>
        <text x="${W - padX}" y="${horizonY + 14}" fill="rgba(148,163,184,0.75)" font-size="9" text-anchor="end">24h</text>

        <!-- Curseur vertical temps réel (timeline.js) -->
        <line x1="${cursorX.toFixed(1)}" y1="12" x2="${cursorX.toFixed(1)}" y2="${H - 18}" stroke="rgba(78,168,222,0.65)" stroke-width="1.2" stroke-dasharray="3 2"/>

        <!-- Planètes issues de planets.json -->
        ${planetMarkers}

        <!-- Position du Soleil -->
        <circle cx="${cursorX.toFixed(1)}" cy="${sunY.toFixed(1)}" r="7" fill="#ffd166" stroke="#fff" stroke-width="1.5"/>
        <text x="${cursorX.toFixed(1)}" y="${(sunY - 11).toFixed(1)}" fill="#ffd166" font-size="9" font-weight="700" text-anchor="middle">☉ ${sunAlt.toFixed(0)}°</text>

        <!-- Position de la Lune -->
        <circle cx="${cursorX.toFixed(1)}" cy="${moonY.toFixed(1)}" r="5.5" fill="#90e0ef" stroke="#070b14" stroke-width="1.2"/>
        <text x="${cursorX.toFixed(1)}" y="${(moonY + 15).toFixed(1)}" fill="#90e0ef" font-size="8.5" text-anchor="middle">☽ ${moonAlt.toFixed(0)}°</text>

        <!-- Légende compacte -->
        <text x="${padX}" y="18" fill="#ffd166" font-size="9">● Soleil</text>
        <text x="${padX + 48}" y="18" fill="#90e0ef" font-size="9">● Lune</text>
    `;
}

/**
 * 3. TIMELINE DES RÉTROGRADATIONS & PHASES
 */
export function renderTimeline(svgEl, events = []) {
    if (!svgEl) return;
    const w = 620, h = 110;
    svgEl.setAttribute("viewBox", `0 0 ${w} ${h}`);

    const count = Math.max(events.length, 1);
    const step = (w - 80) / Math.max(count - 1, 1);

    let html = `<line x1="40" y1="55" x2="${w - 40}" y2="55" stroke="rgba(78,168,222,0.35)" stroke-width="2"/>`;
    events.forEach((ev, i) => {
        const x = count === 1 ? w / 2 : 40 + i * step;
        const color = ev.color || "#4ea8de";
        html += `
            <circle cx="${x}" cy="55" r="6" fill="${color}"/>
            <text x="${x}" y="38" fill="${color}" font-size="10" font-weight="700" text-anchor="middle">${ev.label}</text>
            <text x="${x}" y="76" fill="rgba(244,246,249,0.68)" font-size="9" text-anchor="middle">${ev.date}</text>
        `;
    });

    svgEl.innerHTML = html;
}
