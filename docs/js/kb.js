/**
 * kb.js — Base de Connaissances interactive pour AstroHub v2.0 (@astrogem)
 * Inclut : 5 Échelles (echelle.json), Planètes, 12 Signes du Zodiaque, Lexique & Vivant.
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

const DEFAULT_STATE = {
    category: "all", // all | scales | planets | zodiac | glossary | vivant
    query: "",
    scales: [],
    planets: [],
    glossary: [],
    vivant: null
};

function normalizeText(str = "") {
    return str
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

function matchesQuery(itemText, normalizedQuery) {
    if (!normalizedQuery) return true;
    return normalizeText(itemText).includes(normalizedQuery);
}

function renderScalesSection(container, scales, query) {
    if (!container) return 0;
    const filtered = scales.filter(s =>
        matchesQuery(`${s.code} ${s.name} ${s.speed} ${s.referential} ${s.scope} ${s.role} ${(s.examples || []).join(" ")}`, query)
    );

    if (filtered.length === 0) {
        container.innerHTML = `<p class="kb-empty">Aucune échelle ne correspond à votre recherche.</p>`;
        return 0;
    }

    container.innerHTML = filtered.map(s => `
        <article class="card kb-card" style="border-left: 4px solid ${s.color || "#4ea8de"};" data-scale-id="${s.id}">
            <div class="kb-card-head">
                <h3>${s.code} — ${s.name}</h3>
                <span class="badge-pill">${s.speed || ""}</span>
            </div>
            <div class="kb-meta">
                <span class="kb-pill">Référentiel : ${s.referential || "—"}</span>
            </div>
            <p class="kb-physical" style="margin:6px 0;"><strong>Périmètre :</strong> ${s.scope}</p>
            <p class="kb-symbolic" style="margin:6px 0;"><strong>Rôle dans AstroHub :</strong> ${s.role}</p>
            ${Array.isArray(s.examples) && s.examples.length ? `
                <div class="kb-meta" style="margin-top:8px;">
                    ${s.examples.map(ex => `<span class="kb-pill">#${ex}</span>`).join("")}
                </div>
            ` : ""}
        </article>
    `).join("");

    return filtered.length;
}

function renderPlanetsSection(container, planets, query) {
    if (!container) return 0;
    const filtered = planets.filter(p =>
        matchesQuery(`${p.name} ${p.cycle} ${p.physical} ${p.symbolic}`, query)
    );

    if (filtered.length === 0) {
        container.innerHTML = `<p class="kb-empty">Aucune planète ne correspond à votre recherche.</p>`;
        return 0;
    }

    container.innerHTML = filtered.map(p => `
        <article class="card kb-card" data-kb-id="${p.id}">
            <div class="kb-card-head">
                <h3><span class="kb-glyph">${p.glyph || "✦"}</span> ${p.name}</h3>
                <span class="badge-pill">${p.cycle || "Cycle"}</span>
            </div>
            ${p.physical ? `<p class="kb-physical"><strong>Physique :</strong> ${p.physical}</p>` : ""}
            ${p.symbolic ? `<p class="kb-symbolic"><strong>Symbolique :</strong> ${p.symbolic}</p>` : ""}
            ${p.element ? `<span class="kb-tag el-${p.element.toLowerCase()}">${p.element}</span>` : ""}
        </article>
    `).join("");

    return filtered.length;
}

function renderZodiacSection(container, signs, query) {
    if (!container) return 0;
    const filtered = signs.filter(s =>
        matchesQuery(`${s.name} ${s.element} ${s.modality} ${s.ruler} ${s.dateStart} ${s.dateEnd} ${s.summary}`, query)
    );

    if (filtered.length === 0) {
        container.innerHTML = `<p class="kb-empty">Aucun signe du zodiaque trouvé.</p>`;
        return 0;
    }

    container.innerHTML = filtered.map(s => `
        <article class="card kb-card" data-zodiac-id="${s.id}">
            <div class="kb-card-head">
                <h3><span class="kb-glyph">${s.glyph}</span> ${s.name}</h3>
                <span class="badge-pill">${s.dateStart} – ${s.dateEnd}</span>
            </div>
            <div class="kb-meta">
                <span class="kb-pill">Élément : ${s.element}</span>
                <span class="kb-pill">Modalité : ${s.modality}</span>
                <span class="kb-pill">Maître : ${s.ruler}</span>
            </div>
            <p style="margin:6px 0 0;">${s.summary}</p>
        </article>
    `).join("");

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
                <h3>${t.term}</h3>
                ${t.category ? `<span class="badge-pill">${t.category}</span>` : ""}
            </div>
            <p>${t.definition}</p>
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
                <h3>${sign}</h3>
                <span class="badge-pill">${d.biodynamicPart || d.constellation || ""}</span>
            </div>
            <ul class="realm-list">
                ${d.humain?.energie ? `<li><strong>Humain :</strong> ${d.humain.energie}</li>` : ""}
                ${d.animal?.comportement ? `<li><strong>Animal :</strong> ${d.animal.comportement}</li>` : ""}
                ${d.vegetal?.action ? `<li><strong>Végétal :</strong> ${d.vegetal.action}</li>` : ""}
                ${d.mineral?.resonance ? `<li><strong>Minéral :</strong> ${d.mineral.resonance}</li>` : ""}
            </ul>
        </article>
    `).join("");

    return entries.length;
}

export async function initKB(selectors = {}) {
    const state = { ...DEFAULT_STATE };

    const scalesContainer = document.querySelector(selectors.scales || "#kb-scales-list");
    const planetsContainer = document.querySelector(selectors.planets || "#kb-planets-list");
    const zodiacContainer = document.querySelector(selectors.zodiac || "#kb-zodiac-list");
    const glossaryContainer = document.querySelector(selectors.glossary || "#kb-glossary-list");
    const vivantContainer = document.querySelector(selectors.vivant || "#kb-vivant-list");
    const searchInput = document.querySelector(selectors.search || "#kb-search");
    const countBadge = document.querySelector(selectors.count || "#kb-count-badge");
    const filterBtns = document.querySelectorAll(selectors.filters || "[data-kb-filter]");

    const [scalesRes, planetsRes, glossaryRes, vivantRes] = await Promise.all([
        loadJSON("./data/kb/echelle.json", { scales: [] }),
        loadPlanetsKB(),
        loadGlossaryKB(),
        loadJSON("./vivant-data.json", null)
    ]);

    state.scales = scalesRes?.scales || [];
    state.planets = planetsRes?.list || [];
    state.glossary = glossaryRes?.terms || glossaryRes?.glossary || [];
    state.vivant = vivantRes;

    function updateView() {
        const q = normalizeText(state.query.trim());
        let total = 0;

        const showScales = state.category === "all" || state.category === "scales";
        const showPlanets = state.category === "all" || state.category === "planets";
        const showZodiac = state.category === "all" || state.category === "zodiac";
        const showGlossary = state.category === "all" || state.category === "glossary";
        const showVivant = state.category === "all" || state.category === "vivant";

        if (scalesContainer) {
            scalesContainer.closest("section")?.toggleAttribute("hidden", !showScales);
            if (showScales) total += renderScalesSection(scalesContainer, state.scales, q);
        }
        if (planetsContainer) {
            planetsContainer.closest("section")?.toggleAttribute("hidden", !showPlanets);
            if (showPlanets) total += renderPlanetsSection(planetsContainer, state.planets, q);
        }
        if (zodiacContainer) {
            zodiacContainer.closest("section")?.toggleAttribute("hidden", !showZodiac);
            if (showZodiac) total += renderZodiacSection(zodiacContainer, ZODIAC_SIGNS_KB, q);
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

    filterBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            filterBtns.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            state.category = btn.dataset.kbFilter || "all";
            updateView();
        });
    });

    updateView();
    return state;
}