/**
 * loader.js — Chargeur de données JSON avec cache pour AstroHub (@astrogem)
 */

const _cache = new Map();

export async function loadJSON(url, fallback = null) {
    if (_cache.has(url)) return _cache.get(url);

    try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status} sur ${url}`);
        const data = await res.json();
        _cache.set(url, data);
        return data;
    } catch (err) {
        console.warn(`[AstroLoader] Impossible de charger ${url}:`, err.message);
        return fallback;
    }
}

export async function loadPlanetsKB() {
    const data = await loadJSON("./data/kb/planets.json", { planets: [] });
    const map = {};
    (data.planets || []).forEach(p => { map[p.id] = p; });
    return { list: data.planets || [], map };
}

export async function loadGlossaryKB() {
    return loadJSON("./data/kb/glossary.json", { terms: [] });
}

export async function loadDailyZodiac(dateStr) {
    if (!dateStr) {
        const now = new Date();
        dateStr = now.toISOString().slice(0, 10);
    }
    return loadJSON(`./data/zodiac.${dateStr}.json`, null);
}

export function clearLoaderCache() {
    _cache.clear();
}
