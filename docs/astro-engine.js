/**
 * astro-engine.js — Moteur de calcul astronomique & symbolique (AstroHub / @astrogem)
 * Dépendance : window.Astronomy (astronomy-engine@2.1.19 via jsDelivr)
 */

export const ZODIAC_NAMES = [
    "Bélier", "Taureau", "Gémeaux", "Cancer", "Lion", "Vierge",
    "Balance", "Scorpion", "Sagittaire", "Capricorne", "Verseau", "Poissons"
];

export const ZODIAC_ELEMENTS = [
    "feu", "terre", "air", "eau", "feu", "terre",
    "air", "eau", "feu", "terre", "air", "eau"
];

export const PLANET_META = [
    { key: "Sun",     name: "Soleil",  symbol: "☉", color: "#ffd166", scale: 2 },
    { key: "Moon",    name: "Lune",    symbol: "☽", color: "#e2e8f0", scale: 1 },
    { key: "Mercury", name: "Mercure", symbol: "☿", color: "#90e0ef", scale: 2 },
    { key: "Venus",   name: "Vénus",   symbol: "♀", color: "#f4a261", scale: 2 },
    { key: "Mars",    name: "Mars",    symbol: "♂", color: "#ff4d6d", scale: 2 },
    { key: "Jupiter", name: "Jupiter", symbol: "♃", color: "#ee9b00", scale: 3 },
    { key: "Saturn",  name: "Saturne", symbol: "♄", color: "#a8dadc", scale: 3 },
    { key: "Uranus",  name: "Uranus",  symbol: "♅", color: "#4ea8de", scale: 3 },
    { key: "Neptune", name: "Neptune", symbol: "♆", color: "#7b2cbf", scale: 3 },
    { key: "Pluto",   name: "Pluton",  symbol: "♇", color: "#c77dff", scale: 3 }
];

export const SCALES_INFO = [
    { id: 5, name: "Échelle 5 — Galactique / Sidérale", speed: "~1° / 72 ans", role: "Constellations réelles, précession & Centre Galactique (GC)." },
    { id: 4, name: "Échelle 4 — Tropicale / Saisons",   speed: "1 an / cycle",  role: "Équinoxes, photopériode et chronobiologie terrestre." },
    { id: 3, name: "Échelle 3 — Planètes Lentes",       speed: "12 à 248 ans",  role: "Jupiter → Pluton : cycles structurels et générationnels." },
    { id: 2, name: "Échelle 2 — Planètes Rapides",      speed: "88 j à 687 j",  role: "Soleil, Mercure, Vénus, Mars : rythme personnel et quotidien." },
    { id: 1, name: "Échelle 1 — Terre & Lune",          speed: "27,3 j / 29,5 j", role: "Gravité, marées océaniques/terrestres, sève et biodynamie." }
];

function norm360(deg) {
    return ((deg % 360) + 360) % 360;
}

export function getLahiriAyanamsa(date) {
    const year = date.getUTCFullYear() + (date.getUTCMonth() + date.getUTCDate() / 30) / 12;
    return 23.857 + (year - 2000) * 0.013969;
}

export function lonToSign(lonDeg) {
    const total = norm360(lonDeg);
    const index = Math.floor(total / 30);
    const degInSign = total - index * 30;
    const d = Math.floor(degInSign);
    const m = Math.floor((degInSign - d) * 60); // troncature : jamais 60'
    return {
        index,
        signName: ZODIAC_NAMES[index],
        element: ZODIAC_ELEMENTS[index],
        degreeTotal: total,
        degreeInSign: degInSign,
        formatted: `${d}°${String(m).padStart(2, "0")}' ${ZODIAC_NAMES[index]}`
    };
}

export class AstroEngine {
    constructor() {
        this.referentialMode = "double";
        this.lastSnapshot = null;
    }

    async init() {
        if (typeof window === "undefined" || !window.Astronomy) {
            throw new Error("astronomy-engine (window.Astronomy) non chargé.");
        }
        return true;
    }

    computeBody(meta, date, observer, ayanamsa) {
        const A = window.Astronomy;
        const time = new A.AstroTime(date);
        const timeNext = new A.AstroTime(new Date(date.getTime() + 86400 * 1000));

        const eq = A.Equator(meta.key, time, observer, true, true);
        const eqNext = A.Equator(meta.key, timeNext, observer, true, true);
        const hor = A.Horizon(time, observer, eq.ra, eq.dec, "normal");
        const ecl = A.Ecliptic(A.GeoVector(meta.key, time, true));
        const eclNext = A.Ecliptic(A.GeoVector(meta.key, timeNext, true));

        let speed = eclNext.elon - ecl.elon;
        if (speed > 180) speed -= 360;
        if (speed < -180) speed += 360;

        const tropLon = norm360(ecl.elon);
        const sidLon = norm360(tropLon - ayanamsa);
        const constell = A.Constellation(eq.ra, eq.dec);
        const distAU = eq.dist;

        return {
            key: meta.key,
            name: meta.name,
            symbol: meta.symbol,
            color: meta.color,
            scale: meta.scale,
            lon: tropLon,
            tropicalLonDeg: tropLon,
            siderealLonDeg: sidLon,
            lat: ecl.elat,
            distGeoAU: distAU,
            distGeoKm: distAU * 149597870.7,
            altitude: hor.altitude,
            azimuth: hor.azimuth,
            declinationDeg: eq.dec,
            declinationSpeedDegPerDay: eqNext.dec - eq.dec,
            speedDegPerDay: speed,
            isRetrograde: speed < 0,
            iauConstellation: constell ? constell.name : "--",
            tropicalZodiac: lonToSign(tropLon),
            siderealZodiac: lonToSign(sidLon)
        };
    }

    computeSnapshot(date, lat = 49.23, lon = -0.18) {
        const A = window.Astronomy;
        if (!A) throw new Error("astronomy-engine indisponible.");

        const observer = new A.Observer(lat, lon, 10);
        const ayanamsaDeg = getLahiriAyanamsa(date);
        const bodies = PLANET_META.map(meta => this.computeBody(meta, date, observer, ayanamsaDeg));

        const sun = bodies.find(b => b.key === "Sun");
        const moon = bodies.find(b => b.key === "Moon");

        // Phase lunaire & illumination
        const phaseAngle = A.MoonPhase(date);
        const illum = A.Illumination("Moon", date);
        const illuminationPct = (illum?.phase_fraction ?? 0.5) * 100;

        let phaseName = "Croissante";
        if (phaseAngle < 22.5 || phaseAngle >= 337.5) phaseName = "Nouvelle Lune";
        else if (phaseAngle < 67.5) phaseName = "Premier Croissant";
        else if (phaseAngle < 112.5) phaseName = "Premier Quartier";
        else if (phaseAngle < 157.5) phaseName = "Gibbeuse Croissante";
        else if (phaseAngle < 202.5) phaseName = "Pleine Lune";
        else if (phaseAngle < 247.5) phaseName = "Gibbeuse Décroissante";
        else if (phaseAngle < 292.5) phaseName = "Dernier Quartier";
        else phaseName = "Dernier Croissant";

        // Distance / Apogée-Périgée & indice de marée ESTIMÉ (heuristique 35..120 : syzygie + périgée),
        // à ne pas confondre avec le coefficient officiel du SHOM.
        const minKm = 356500, maxKm = 406700;
        const perigeeRatio = Math.max(0, Math.min(100, ((maxKm - moon.distGeoKm) / (maxKm - minKm)) * 100));
        const apsisLabel = perigeeRatio >= 75 ? "Périgée proche" : perigeeRatio <= 25 ? "Apogée proche" : "Distance moyenne";
        const syzygyFactor = Math.abs(Math.cos((phaseAngle * Math.PI) / 180));
        const tidalIndex = Math.round(35 + syzygyFactor * 60 + (perigeeRatio / 100) * 25);
        const tidalRegime = tidalIndex >= 95 ? "Vive-eau exceptionnelle" : tidalIndex >= 70 ? "Vive-eau" : "Morte-eau";

        // Photopériode
        let dayLengthStr = "--";
        try {
            const rise = A.SearchRiseSet("Sun", observer, +1, date, 1);
            const set = A.SearchRiseSet("Sun", observer, -1, date, 1);
            if (rise && set) {
                let hrs = (set.date - rise.date) / 3600000;
                if (hrs < 0) hrs += 24;
                const h = Math.floor(hrs);
                const m = Math.round((hrs - h) * 60);
                dayLengthStr = `${h}h${String(m).padStart(2, "0")}`;
            }
        } catch { /* fallback */ }

        const gcTrop = 266.85;
        const gcSid = norm360(gcTrop - ayanamsaDeg);

        const snapshot = {
            date,
            observer: { lat, lon },
            ayanamsaDeg,
            galacticCenterTropical: gcTrop,
            galacticCenterSidereal: gcSid,
            bodies,
            sun,
            moon,
            phaseAngle,
            phaseName,
            illuminationPct,
            tidalIndex,
            tidalRegime,
            perigeeRatio,
            apsisLabel,
            isMoonAscending: moon.declinationSpeedDegPerDay > 0, // lune montante (biodynamie) = déclinaison croissante
            moonDeclinationDeg: moon.declinationDeg,
            dayLengthStr
        };

        // Alias par clé minuscule : snap.mercury, snap.venus, … (en plus du tableau snap.bodies)
        bodies.forEach(b => { snapshot[b.key.toLowerCase()] = b; });

        this.lastSnapshot = snapshot;
        return snapshot;
    }

    analyzeDuoWithSky(dateStr1, dateStr2, snap) {
        if (!dateStr1 || !dateStr2 || !snap) return null;
        const d1 = new Date(`${dateStr1}T12:00:00Z`);
        const d2 = new Date(`${dateStr2}T12:00:00Z`);
        if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return null;

        const pA = this.computeSnapshot(d1, snap.observer.lat, snap.observer.lon);
        const pB = this.computeSnapshot(d2, snap.observer.lat, snap.observer.lon);

        return {
            pA: { sunTrop: pA.sun.tropicalZodiac, moonTrop: pA.moon.tropicalZodiac },
            pB: { sunTrop: pB.sun.tropicalZodiac, moonTrop: pB.moon.tropicalZodiac },
            synergieBase: `${pA.sun.tropicalZodiac.element.toUpperCase()} + ${pB.sun.tropicalZodiac.element.toUpperCase()}`,
            transitA: `Lune du jour en ${snap.moon.tropicalZodiac.signName} face au Soleil ${pA.sun.tropicalZodiac.signName}.`,
            transitB: `Lune du jour en ${snap.moon.tropicalZodiac.signName} face au Soleil ${pB.sun.tropicalZodiac.signName}.`
        };
    }
}
