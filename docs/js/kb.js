/**
 * kb.js — Base de Connaissances interactive pour AstroHub v2.2 (@astrogem)
 * Inclut : 5 Échelles (echelle.json), Saisons tropicales (saisons.json),
 * Orbite lunaire (moon-orbit.json), Planètes (planets.json),
 * Constellations (v2.0.0 + v1), 12 Signes détaillés (signe.json), Lexique & Vivant.
 * Dépendance : ./loader.js
 */

import { loadPlanetsKB, loadGlossaryKB, loadJSON } from "./loader.js";

export const ZODIAC_SIGNS_KB = [
    { id: "belier", glyph: "♈", name: "Bélier", element: "Feu", modality: "Cardinal", ruler: "Mars", dateStart: "21 mars", dateEnd: "19 avril", summary: "Impulsion première du printemps, courage, initiative et énergie directe." },
    { id: "taureau", glyph: "♉", name: "Taureau", element: "Terre", modality: "Fixe", ruler: "Vénus", dateStart: "20 avril", dateEnd: "20 mai", summary: "Ancrage, patience, construction durable et lien concret avec la matière et les sens." },
    { id: "gemeaux", glyph: "♊", name: "Gémeaux", element: "Air", modality: "Mutable", ruler: "Mercure", dateStart: "21 mai", dateEnd: "20 juin", summary: "Curiosité vive, échanges, agilité mentale et capacité à relier les idées." },
    { id: "cancer", glyph: "♋", name: "Cancer", element: "Eau", modality: "Cardinal", ruler: "Lune", dateStart: "21 juin", dateEnd: "22 juillet", summary: "Sensibilité, mémoire émotionnelle, protection du foyer et intuition." },
    { id: "lion", glyph: "♌", name: "Lion", element: "Feu", modality: "Fixe", ruler: "Soleil", dateStart: "23 juillet", dateEnd: "22 août", summary: "Rayonnement, créativité, générosité du cœur et affirmation de soi." },
    { id: "vierge", glyph: "♍", name: "Vierge", element: "Terre", modality: "Mutable", ruler: "Mercure", dateStart: "23 août", dateEnd: "22 septembre", summary: "Analyse, rigueur méthodique, sens du détail, amélioration continue et utilité." },
    { id: "balance", glyph: "♎", name: "Balance", element: "Air", modality: "Cardinal", ruler: "Vénus", dateStart: "23 septembre", dateEnd: "22 octobre", summary: "Recherche d'équilibre, sens esthétique, diplomatie et harmonie relationnelle." },
    { id: "scorpion", glyph: "♏", name: "Scorpion", element: "Eau", modality: "Fixe", ruler: "Pluton / Mars", dateStart: "23 octobre", dateEnd: "21 novembre", summary: "Profondeur, lucidité, transformation intérieure et intensité émotionnelle." },
    { id: "sagittaire", glyph: "♐", name: "Sagittaire", element: "Feu", modality: "Mutable", ruler: "Jupiter", dateStart: "22 novembre", dateEnd: "21 décembre", summary: "Élan vers le sens, exploration, vision globale et enthousiasme." },
    { id: "capricorne", glyph: "♑", name: "Capricorne", element: "Terre", modality: "Cardinal", ruler: "Saturne", dateStart: "22 décembre", dateEnd: "19 janvier", summary: "Persévérance, structure, responsabilité et maîtrise du temps long." },
    { id: "verseau", glyph: "♒", name: "Verseau", element: "Air", modality: "Fixe", ruler: "Uranus / Saturne", dateStart: "20 janvier", dateEnd: "18 février", summary: "Indépendance, innovation, pensée systémique et esprit collectif." },
    { id: "poissons", glyph: "♓", name: "Poissons", element: "Eau", modality: "Mutable", ruler: "Neptune / Jupiter", dateStart: "19 février", dateEnd: "20 mars", summary: "Empathie, imagination, perception subtile et lien avec l'invisible." }
];

const ELEMENT_COLORS = {
    feu: "#ff4d6d",
    terre: "#52b788",
    air: "#4ea8de",
    eau: "#7b2cbf"
};

const DEFAULT_STATE = {
    category: "all", // all | scales | seasons | moonOrbit | planets | constellations | zodiac | horoscope | glossary | vivant
    query: "",
    scales: [],
    seasons: [],
    activeSeasonId: "hiver",
    currentEvent: null,
    moonPhases: [],
    planets: [],
    constellations: [],
    signs: [],
    glossary: [],
    vivant: null
};

function normalizeText(str = "") {
    return String(str)
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

function matchesQuery(itemText, normalizedQuery) {
    if (!normalizedQuery) return true;
    return normalizeText(itemText).includes(normalizedQuery);
}

function escapeHtml(value = "") {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function renderList(items) {
    if (!Array.isArray(items) || !items.length) return "";
    return `<ul style="margin:4px 0 0; padding-left:18px;">${items.map(i => `<li>${escapeHtml(i)}</li>`).join("")}</ul>`;
}

function renderScalesSection(container, scales, query) {
    if (!container) return 0;
    const filtered = scales.filter(s =>
        matchesQuery(`${s.code || ""} ${s.name || ""} ${s.speed || ""} ${s.referential || ""} ${s.scope || ""} ${s.role || ""} ${(s.examples || []).join(" ")}`, query)
    );

    if (filtered.length === 0) {
        container.innerHTML = `<p class="kb-empty">Aucune échelle ne correspond à votre recherche.</p>`;
        return 0;
    }

    container.innerHTML = filtered.map(s => `
        <article class="card kb-card" style="border-left: 4px solid ${s.color || "#4ea8de"};" data-scale-id="${escapeHtml(s.id)}">
            <div class="kb-card-head">
                <h3>${escapeHtml(s.code)} — ${escapeHtml(s.name)}</h3>
                <span class="badge-pill">${escapeHtml(s.speed || "")}</span>
            </div>
            <div class="kb-meta">
                <span class="kb-pill">Référentiel : ${escapeHtml(s.referential || "—")}</span>
            </div>
            <p class="kb-physical" style="margin:6px 0;"><strong>Périmètre :</strong> ${escapeHtml(s.scope || "")}</p>
            <p class="kb-symbolic" style="margin:6px 0;"><strong>Rôle dans AstroHub :</strong> ${escapeHtml(s.role || "")}</p>
            ${Array.isArray(s.examples) && s.examples.length ? `
                <div class="kb-meta" style="margin-top:8px;">
                    ${s.examples.map(ex => `<span class="kb-pill">#${escapeHtml(ex)}</span>`).join("")}
                </div>
            ` : ""}
        </article>
    `).join("");

    return filtered.length;
}

function renderSeasonsSection(container, seasons, query, activeSeasonId, currentEvent) {
    if (!container) return 0;
    const filtered = seasons.filter(s =>
        matchesQuery(
            `${s.name} ${s.event} ${s.cardinalSign} ${s.dateStart} ${s.dateEnd} ${(s.signs || []).join(" ")} ${s.summary} ${s.photoperiod}`,
            query
        )
    );

    const banner = currentEvent ? `
        <div class="kb-meta-banner" style="grid-column: 1 / -1; border-left: 4px solid #4ea8de;">
            <strong>${escapeHtml(currentEvent.sunTropicalGlyph || "♑")} ${escapeHtml(currentEvent.label)} (${escapeHtml(currentEvent.date)})</strong>
            <p style="margin:4px 0 0; font-size:0.84rem; opacity:0.9;">
                Soleil tropical à <strong>${currentEvent.sunTropicalLonDeg}° (${escapeHtml(currentEvent.sunTropicalSign)})</strong> — ${escapeHtml(currentEvent.note || "")}
            </p>
        </div>
    ` : "";

    if (filtered.length === 0) {
        container.innerHTML = `${banner}<p class="kb-empty">Aucune saison ne correspond à votre recherche.</p>`;
        return 0;
    }

    container.innerHTML = banner + filtered.map(s => {
        const isCurrent = s.id === activeSeasonId;
        return `
            <article class="card kb-card" style="border-left: 4px solid ${s.color || "#4ea8de"}; ${isCurrent ? "outline: 1px solid #ffd166;" : ""}" data-season-id="${escapeHtml(s.id)}">
                <div class="kb-card-head">
                    <h3>${escapeHtml(s.cardinalGlyph || "")} ${escapeHtml(s.name)} ${isCurrent ? `<span class="badge-pill" style="background:rgba(255,209,102,0.2); color:#ffd166;">En cours</span>` : ""}</h3>
                    <span class="badge-pill">${escapeHtml(s.dateStart)} – ${escapeHtml(s.dateEnd)}</span>
                </div>
                <div class="kb-meta">
                    <span class="kb-pill">${escapeHtml(s.event)}</span>
                    <span class="kb-pill">0° ${escapeHtml(s.cardinalSign)} (${s.sunLonStart}°)</span>
                    <span class="kb-pill">${escapeHtml(s.elementDominant)}</span>
                </div>
                <p style="margin:6px 0;"><strong>Photopériode :</strong> ${escapeHtml(s.photoperiod)}</p>
                <p style="margin:6px 0;">${escapeHtml(s.summary)}</p>
                <div class="kb-meta" style="margin-top:8px;">
                    ${(s.signs || []).map(sign => `<span class="kb-pill">${escapeHtml(sign)}</span>`).join("")}
                </div>
            </article>
        `;
    }).join("");

    return filtered.length;
}

function renderMoonOrbitSection(container, phases, query) {
    if (!container) return 0;
    const filtered = phases.filter(ph =>
        matchesQuery(`${ph.name} ${ph.illuminationPct} ${ph.tideRange} ${ph.summary}`, query)
    );

    if (filtered.length === 0) {
        container.innerHTML = `<p class="kb-empty">Aucune phase lunaire trouvée.</p>`;
        return 0;
    }

    container.innerHTML = filtered.map(ph => `
        <article class="card kb-card" style="border-left: 4px solid ${ph.color || "#52b788"};">
            <div class="kb-card-head">
                <h3>${escapeHtml(ph.glyph || "☾")} ${escapeHtml(ph.name)}</h3>
                <span class="badge-pill">${ph.angleStart}° – ${ph.angleEnd}°</span>
            </div>
            <div class="kb-meta">
                <span class="kb-pill">Illumination : ${escapeHtml(ph.illuminationPct || "—")}</span>
                <span class="kb-pill">${escapeHtml(ph.tideRange || "—")}</span>
            </div>
            <p style="margin:6px 0 0;">${escapeHtml(ph.summary || "")}</p>
        </article>
    `).join("");

    return filtered.length;
}

function renderPlanetsSection(container, planets, query) {
    if (!container) return 0;
    const filtered = planets.filter(p =>
        matchesQuery(`${p.name} ${p.cycle || ""} ${p.physical || ""} ${p.symbolic || ""} ${(p.keywords || []).join(" ")}`, query)
    );

    if (filtered.length === 0) {
        container.innerHTML = `<p class="kb-empty">Aucune planète ne correspond à votre recherche.</p>`;
        return 0;
    }

    container.innerHTML = filtered.map(p => `
        <article class="card kb-card" data-kb-id="${escapeHtml(p.id)}">
            <div class="kb-card-head">
                <h3><span class="kb-glyph">${escapeHtml(p.glyph || "✦")}</span> ${escapeHtml(p.name)}</h3>
                <span class="badge-pill">${escapeHtml(p.cycle || "Cycle")}</span>
            </div>
            ${p.physical ? `<p class="kb-physical"><strong>Physique :</strong> ${escapeHtml(p.physical)}</p>` : ""}
            ${p.symbolic ? `<p class="kb-symbolic"><strong>Symbolique :</strong> ${escapeHtml(p.symbolic)}</p>` : ""}
            ${p.element ? `<span class="kb-tag el-${normalizeText(p.element)}">${escapeHtml(p.element)}</span>` : ""}
        </article>
    `).join("");

    return filtered.length;
}

function renderConstellationsSection(container, constellations, query) {
    if (!container) return 0;
    const filtered = constellations.filter(c => {
        const starsText = (c.stars || []).map(s => `${s.name || ""} ${s.designation || ""} ${s.spectralType || ""}`).join(" ");
        const dsoText = (c.deepSkyObjects || []).map(d => `${d.id || ""} ${d.name || ""} ${d.catalog || ""}`).join(" ");
        return matchesQuery(`${c.id || ""} ${c.name || ""} ${c.iauAbbreviation || ""} ${c.iauGenitive || ""} ${c.element || ""} ${starsText} ${dsoText}`, query);
    });

    if (filtered.length === 0) {
        container.innerHTML = `<p class="kb-empty">Aucune constellation ne correspond à votre recherche.</p>`;
        return 0;
    }

    container.innerHTML = filtered.map(c => {
        const color = ELEMENT_COLORS[normalizeText(c.element)] || "#4ea8de";
        const stars = c.stars || [];
        const links = c.links || [];
        const dso = c.deepSkyObjects || [];

        const linesSvg = links.map(link => {
            const from = Array.isArray(link) ? link[0] : link.from;
            const to = Array.isArray(link) ? link[1] : link.to;
            const s1 = stars[from];
            const s2 = stars[to];
            if (!s1 || !s2) return "";
            return `<line x1="${s1.x * 100}" y1="${s1.y * 100}" x2="${s2.x * 100}" y2="${s2.y * 100}" stroke="${color}" stroke-width="1.2" stroke-opacity="0.75"/>`;
        }).join("");

        const starsSvg = stars.map(s => {
            const mag = typeof s.magnitudeV === "number" ? s.magnitudeV : (s.mag ?? 3.5);
            const r = Math.max(1.6, 4.3 - mag * 0.58);
            const label = `${s.name} (magV ${mag}${s.spectralType ? ` · ${s.spectralType}` : ""})`;
            return `<circle cx="${s.x * 100}" cy="${s.y * 100}" r="${r.toFixed(1)}" fill="#f4f6f9"><title>${escapeHtml(label)}</title></circle>`;
        }).join("");

        return `
            <article class="card kb-card" style="border-left: 4px solid ${color};">
                <div class="kb-card-head">
                    <h3>✨ ${escapeHtml(c.name)} <span style="font-size:0.75rem; opacity:0.65;">(${escapeHtml(c.id)})</span></h3>
                    ${c.iauAbbreviation ? `<span class="badge-pill">${escapeHtml(c.iauAbbreviation)} · ${escapeHtml(c.iauGenitive || "")}</span>` : ""}
                </div>
                <div class="kb-meta">
                    ${c.element ? `<span class="kb-pill" style="border:1px solid ${color};">${escapeHtml(c.element)}</span>` : ""}
                    <span class="kb-pill">${stars.length} étoiles</span>
                    ${dso.length ? `<span class="kb-pill">${dso.length} ciel profond</span>` : ""}
                </div>
                <svg viewBox="0 0 100 100" style="width:100%; max-height:135px; background:rgba(10,14,23,0.68); border-radius:8px; margin:8px 0;" role="img" aria-label="Tracé de la constellation ${escapeHtml(c.name)}">
                    ${linesSvg}
                    ${starsSvg}
                </svg>
                <div class="kb-meta">
                    ${stars.map(s => {
                        const mag = typeof s.magnitudeV === "number" ? s.magnitudeV : (s.mag ?? 3.5);
                        return `<span class="kb-pill">★ ${escapeHtml(s.name)} (${mag})</span>`;
                    }).join("")}
                </div>
                ${dso.length ? `
                    <div class="kb-meta" style="margin-top:6px;">
                        ${dso.map(d => `<span class="kb-pill" style="border:1px solid rgba(255,209,102,0.4); color:#ffd166;">◈ ${escapeHtml(d.id)} · ${escapeHtml(d.name)}</span>`).join("")}
                    </div>
                ` : ""}
            </article>
        `;
    }).join("");

    return filtered.length;
}

function renderZodiacSection(container, signs, query) {
    if (!container) return 0;
    const filtered = signs.filter(s =>
        matchesQuery(`${s.name} ${s.element} ${s.modality || s.mode || ""} ${s.ruler} ${s.dateStart || s.dates || ""} ${s.dateEnd || ""} ${s.summary || s.tagline || ""}`, query)
    );

    if (filtered.length === 0) {
        container.innerHTML = `<p class="kb-empty">Aucun signe du zodiaque trouvé.</p>`;
        return 0;
    }

    container.innerHTML = filtered.map(s => `
        <article class="card kb-card" data-zodiac-id="${escapeHtml(s.id)}">
            <div class="kb-card-head">
                <h3><span class="kb-glyph">${escapeHtml(s.glyph || "✦")}</span> ${escapeHtml(s.name)}</h3>
                <span class="badge-pill">${escapeHtml(s.dates || `${s.dateStart || ""} – ${s.dateEnd || ""}`)}</span>
            </div>
            <div class="kb-meta">
                <span class="kb-pill">Élément : ${escapeHtml(s.element || "—")}</span>
                <span class="kb-pill">Mode : ${escapeHtml(s.mode || s.modality || "—")}</span>
                <span class="kb-pill">Maître : ${escapeHtml(s.ruler || "—")}</span>
            </div>
            <p style="margin:6px 0 0;">${escapeHtml(s.tagline || s.summary || "")}</p>
        </article>
    `).join("");

    return filtered.length;
}

function renderHoroscopeSection(container, signs, query) {
    if (!container) return 0;
    const filtered = signs.filter(s =>
        matchesQuery(JSON.stringify(s), query)
    );

    if (filtered.length === 0) {
        container.innerHTML = `<p class="kb-empty">Aucun signe ne correspond à votre recherche.</p>`;
        return 0;
    }

    container.innerHTML = filtered.map(s => {
        const color = ELEMENT_COLORS[normalizeText(s.element)] || "#4ea8de";
        const introText = typeof s.introduction === "object" ? s.introduction?.text : s.introduction;
        const introQuote = typeof s.introduction === "object" ? s.introduction?.quote : null;
        const forces = s.caracteristiques?.forces || [];
        const faiblesses = s.caracteristiques?.faiblesses || [];
        const affinites = s.compatibilite?.affinites || [];
        const defis = s.compatibilite?.defis || [];

        return `
            <article class="card kb-card" style="border-left: 4px solid ${color};" data-sign-id="${escapeHtml(s.id)}">
                <div class="kb-card-head">
                    <h3>${escapeHtml(s.emoji || s.glyph || "✦")} ${escapeHtml(s.title || s.name)}</h3>
                    <span class="badge-pill">${escapeHtml(s.glyph || "")} ${escapeHtml(s.key || s.id)}</span>
                </div>
                <div class="kb-meta">
                    ${s.dates ? `<span class="kb-pill">${escapeHtml(s.dates)}</span>` : ""}
                    ${s.element ? `<span class="kb-pill" style="border:1px solid ${color};">${escapeHtml(s.element)}</span>` : ""}
                    ${s.ruler ? `<span class="kb-pill">${escapeHtml(s.ruler)}</span>` : ""}
                    ${s.mode ? `<span class="kb-pill">${escapeHtml(s.mode)}</span>` : ""}
                </div>
                ${s.tagline ? `<p style="margin:6px 0 10px; opacity:0.95;">${escapeHtml(s.tagline)}</p>` : ""}

                <div class="kb-split">
                    ${introText ? `
                        <div class="kb-block">
                            <strong>Introduction</strong>
                            <p style="margin:0;">${escapeHtml(introText)}</p>${introQuote ? `<blockquote style="margin:8px 0 0; padding-left:10px; border-left:2px solid ${color}; font-style:italic; opacity:0.9;">« ${escapeHtml(introQuote)} »</blockquote>` : ""}
                        </div>
                    ` : ""}

                    ${(forces.length || faiblesses.length) ? `
                        <div class="kb-block symbolic">
                            <strong>Caractéristiques</strong>
                            ${forces.length ? `<div style="margin-bottom:6px;"><em>⚡ Forces</em>${renderList(forces)}</div>` : ""}
                            ${faiblesses.length ? `<div><em>⚠️ Faiblesses</em>${renderList(faiblesses)}</div>` : ""}
                        </div>
                    ` : ""}

                    ${s.compatibilite ? `
                        <div class="kb-block">
                            <strong>Compatibilité</strong>
                            ${s.compatibilite.summary ? `<p style="margin:0 0 6px;">${escapeHtml(s.compatibilite.summary)}</p>` : ""}
                            ${affinites.length ? `<div class="kb-meta">${affinites.map(a => `<span class="kb-pill" style="border:1px solid ${ELEMENT_COLORS[normalizeText(a.type)] || "#52b788"};">✓ ${escapeHtml(a.sign)} (${escapeHtml(a.type)}) —${escapeHtml(a.note)}</span>`).join("")}</div>` : ""}
                            ${defis.length ? `<div class="kb-meta" style="margin-top:4px;">${defis.map(d => `<span class="kb-pill" style="border:1px solid rgba(255,77,109,0.5);">⚠ ${escapeHtml(d.sign)} —${escapeHtml(d.note)}</span>`).join("")}</div>` : ""}
                        </div>
                    ` : ""}

                    ${s.sante ? `
                        <div class="kb-block">
                            <strong>Santé &amp; Énergie</strong>
                            ${s.sante.zoneVulnerable ? `<p style="margin:0 0 4px;"><b>Zone sensible :</b> ${escapeHtml(s.sante.zoneVulnerable)}</p>` : ""}
                            ${s.sante.rythme ? `<p style="margin:0 0 4px;"><b>Rythme :</b> ${escapeHtml(s.sante.rythme)}</p>` : ""}
                            ${renderList(s.sante.bienEtre)}${s.sante.conseil ? `<p style="margin:6px 0 0; font-style:italic; opacity:0.9;">💡 ${escapeHtml(s.sante.conseil)}</p>` : ""}
                        </div>
                    ` : ""}

                    ${s.carriere ? `
                        <div class="kb-block">
                            <strong>Carrière</strong>
                            ${s.carriere.ideaux?.length ? `<div class="kb-meta">${s.carriere.ideaux.map(m => `<span class="kb-pill">🎯 ${escapeHtml(m)}</span>`).join("")}</div>` : ""}
                            ${renderList(s.carriere.style)}${s.carriere.strategie ? `<p style="margin:6px 0 0; font-style:italic; opacity:0.9;">Stratégie : ${escapeHtml(s.carriere.strategie)}</p>` : ""}
                        </div>
                    ` : ""}

                    ${s.amour ? `
                        <div class="kb-block symbolic">
                            <strong>Amour &amp; Relations</strong>
                            ${renderList(s.amour.points)}${s.amour.conseils?.length ? `<p style="margin:6px 0 2px;"><b>💘 Conseils pour durer :</b></p>${renderList(s.amour.conseils)}` : ""}
                        </div>
                    ` : ""}

                    ${s.mythologie ? `
                        <div class="kb-block">
                            <strong>Astrologie &amp; Mythologie</strong>
                            ${s.mythologie.mythe ? `<p style="margin:0 0 4px;"><b>Mythe :</b> ${escapeHtml(s.mythologie.mythe)}</p>` : ""}
                            ${s.mythologie.legende ? `<p style="margin:0 0 4px;"><b>Légende :</b> ${escapeHtml(s.mythologie.legende)}</p>` : ""}
                            ${s.mythologie.planete ? `<p style="margin:0 0 4px;"><b>Influence planétaire :</b> ${escapeHtml(s.mythologie.planete)}</p>` : ""}
                            ${s.mythologie.enseignement ? `<p style="margin:6px 0 0; font-style:italic; color:#ffd166;">« ${escapeHtml(s.mythologie.enseignement)} »</p>` : ""}
                        </div>
                    ` : ""}
                </div>

                ${s.conclusion ? `<p style="margin:10px 0 0; font-weight:500; opacity:0.92;">${escapeHtml(s.conclusion)}</p>` : ""}
            </article>
        `;
    }).join("");

    return filtered.length;
}

function renderGlossarySection(container, terms, query) {
    if (!container) return 0;
    const filtered = terms.filter(t =>
        matchesQuery(`${t.term} ${t.definition} ${t.category || ""}`, query)
    );

    if (filtered.length === 0) {
        container.innerHTML = `<p class="kb-empty">Aucun terme du lexique trouvé.</p>`;
        return 0;
    }

    container.innerHTML = filtered.map(t => `
        <article class="card kb-card kb-term">
            <div class="kb-card-head">
                <h3>${escapeHtml(t.term)}</h3>
                ${t.category ? `<span class="badge-pill">${escapeHtml(t.category)}</span>` : ""}
            </div>
            <p>${escapeHtml(t.definition)}</p>
        </article>
    `).join("");

    return filtered.length;
}

function renderVivantSection(container, vivantData, query) {
    if (!container || !vivantData) return 0;
    const entries = Object.entries(vivantData).filter(([sign, data]) => {
        return matchesQuery(`${sign} ${JSON.stringify(data)}`, query);
    });

    if (entries.length === 0) {
        container.innerHTML = `<p class="kb-empty">Aucune correspondance biodynamique trouvée.</p>`;
        return 0;
    }

    container.innerHTML = entries.map(([sign, d]) => `
        <article class="card kb-card">
            <div class="kb-card-head">
                <h3>${escapeHtml(sign)}</h3>
                <span class="badge-pill">${escapeHtml(d.biodynamicPart || d.constellation || "")}</span>
            </div>
            <ul class="realm-list">
                ${d.humain?.energie ? `<li><strong>Humain :</strong> ${escapeHtml(d.humain.energie)}</li>` : ""}
                ${d.animal?.comportement ? `<li><strong>Animal :</strong> ${escapeHtml(d.animal.comportement)}</li>` : ""}
                ${d.vegetal?.action ? `<li><strong>Végétal :</strong> ${escapeHtml(d.vegetal.action)}</li>` : ""}
                ${d.mineral?.resonance ? `<li><strong>Minéral :</strong> ${escapeHtml(d.mineral.resonance)}</li>` : ""}
            </ul>
        </article>
    `).join("");

    return entries.length;
}

export async function initKB(selectors = {}) {
    const state = { ...DEFAULT_STATE };

    const scalesContainer = document.querySelector(selectors.scales || "#kb-scales-list");
    const seasonsContainer = document.querySelector(selectors.seasons || "#kb-seasons-list");
    const moonOrbitContainer = document.querySelector(selectors.moonOrbit || "#kb-moon-orbit-list");
    const planetsContainer = document.querySelector(selectors.planets || "#kb-planets-list");
    const constellationsContainer = document.querySelector(selectors.constellations || "#kb-constellations-list");
    const zodiacContainer = document.querySelector(selectors.zodiac || "#kb-zodiac-list");
    const horoscopeContainer = document.querySelector(selectors.horoscope || "#kb-horoscope-list");
    const glossaryContainer = document.querySelector(selectors.glossary || "#kb-glossary-list");
    const vivantContainer = document.querySelector(selectors.vivant || "#kb-vivant-list");
    const searchInput = document.querySelector(selectors.search || "#kb-search");
    const countBadge = document.querySelector(selectors.count || "#kb-count-badge");
    const filterBar = document.querySelector(selectors.filterBar || ".element-filters");

    const [
        scalesRes,
        seasonsRes,
        moonOrbitRes,
        planetsRes,
        constellationsRes,
        signsRes,
        glossaryRes,
        vivantRes
    ] = await Promise.all([
        loadJSON("./data/kb/echelle.json", { scales: [] }),
        loadJSON("./data/kb/saisons.json", { seasons: [], activeSeasonId: "hiver", currentEvent: null }),
        loadJSON("./data/kb/moon-orbit.json", { phases: [] }),
        loadPlanetsKB(),
        loadJSON("./data/kb/constellations.json", { constellations: [] }),
        loadJSON("./data/kb/signe.json", { signs: [] }),
        loadGlossaryKB(),
        loadJSON("./vivant-data.json", null)
    ]);

    state.scales = Array.isArray(scalesRes) ? scalesRes : (scalesRes?.scales || []);
    state.seasons = Array.isArray(seasonsRes) ? seasonsRes : (seasonsRes?.seasons || []);
    state.activeSeasonId = seasonsRes?.activeSeasonId || "hiver";
    state.currentEvent = seasonsRes?.currentEvent || null;
    state.moonPhases = Array.isArray(moonOrbitRes) ? moonOrbitRes : (moonOrbitRes?.phases || []);
    state.planets = planetsRes?.list || [];
    state.constellations = Array.isArray(constellationsRes) ? constellationsRes : (constellationsRes?.constellations || []);
    state.signs = Array.isArray(signsRes) ? signsRes : (signsRes?.signs || []);
    state.glossary = glossaryRes?.terms || glossaryRes?.glossary || [];
    state.vivant = vivantRes;

    function updateView() {
        const q = normalizeText(state.query.trim());
        let total = 0;

        const showScales = state.category === "all" || state.category === "scales";
        const showSeasons = state.category === "all" || state.category === "seasons";
        const showMoonOrbit = state.category === "all" || state.category === "moonOrbit";
        const showPlanets = state.category === "all" || state.category === "planets";
        const showConstellations = state.category === "all" || state.category === "constellations";
        const showZodiac = state.category === "all" || state.category === "zodiac";
        const showHoroscope = state.category === "all" || state.category === "horoscope";
        const showGlossary = state.category === "all" || state.category === "glossary";
        const showVivant = state.category === "all" || state.category === "vivant";

        if (scalesContainer) {
            scalesContainer.closest("section")?.toggleAttribute("hidden", !showScales);
            if (showScales) total += renderScalesSection(scalesContainer, state.scales, q);
        }
        if (seasonsContainer) {
            seasonsContainer.closest("section")?.toggleAttribute("hidden", !showSeasons);
            if (showSeasons) total += renderSeasonsSection(seasonsContainer, state.seasons, q, state.activeSeasonId, state.currentEvent);
        }
        if (moonOrbitContainer) {
            moonOrbitContainer.closest("section")?.toggleAttribute("hidden", !showMoonOrbit);
            if (showMoonOrbit) total += renderMoonOrbitSection(moonOrbitContainer, state.moonPhases, q);
        }
        if (planetsContainer) {
            planetsContainer.closest("section")?.toggleAttribute("hidden", !showPlanets);
            if (showPlanets) total += renderPlanetsSection(planetsContainer, state.planets, q);
        }
        if (constellationsContainer) {
            constellationsContainer.closest("section")?.toggleAttribute("hidden", !showConstellations);
            if (showConstellations) total += renderConstellationsSection(constellationsContainer, state.constellations, q);
        }
        if (zodiacContainer) {
            zodiacContainer.closest("section")?.toggleAttribute("hidden", !showZodiac);
            if (showZodiac) total += renderZodiacSection(zodiacContainer, state.signs.length ? state.signs : ZODIAC_SIGNS_KB, q);
        }
        if (horoscopeContainer) {
            horoscopeContainer.closest("section")?.toggleAttribute("hidden", !showHoroscope);
            if (showHoroscope) total += renderHoroscopeSection(horoscopeContainer, state.signs, q);
        }
        if (glossaryContainer) {
            glossaryContainer.closest("section")?.toggleAttribute("hidden", !showGlossary);
            if (showGlossary) total += renderGlossarySection(glossaryContainer, state.glossary, q);
        }
        if (vivantContainer) {
            vivantContainer.closest("section")?.toggleAttribute("hidden", !showVivant);
            if (showVivant) total += renderVivantSection(vivantContainer, state.vivant, q);
        }

        if (countBadge) {
            countBadge.textContent = `${total} entrée${total > 1 ? "s" : ""}`;
        }
    }

    if (searchInput) {
        searchInput.addEventListener("input", (e) => {
            state.query = e.target.value;
            updateView();
        });
    }

    if (filterBar) {
        filterBar.addEventListener("click", (e) => {
            const btn = e.target.closest("[data-kb-filter], [data-tab]");
            if (!btn) return;
            filterBar.querySelectorAll("[data-kb-filter], [data-tab]").forEach(b => {
                b.classList.remove("active");
                b.setAttribute("aria-selected", "false");
            });
            btn.classList.add("active");
            btn.setAttribute("aria-selected", "true");
            state.category = btn.dataset.kbFilter || btn.dataset.tab || "all";
            updateView();
        });
    }

    updateView();
    return state;
}
