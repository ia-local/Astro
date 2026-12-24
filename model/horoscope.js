import fs from "node:fs/promises";
import path from "node:path";
import Groq from "groq-sdk";

const MODEL = "qwen/qwen3.8-27b";
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const KB_DIR = path.resolve("./docs/data/kb");
const ZODIAC_OUT_DIR = path.resolve("./docs/data/zodiac");

const SIGN_IDS = [
  "belier", "taureau", "gemeaux", "cancer",
  "lion", "vierge", "balance", "scorpion",
  "sagittaire", "capricorne", "verseau", "poissons"
];

const SIGN_IMAGES = {
  belier: "Aries.jpeg",
  taureau: "Taurus.jpeg",
  gemeaux: "Gemini.jpeg",
  cancer: "Cancer.jpeg",
  lion: "Leo.jpeg",
  vierge: "Virgo.jpeg",
  balance: "Libra.jpeg",
  scorpion: "Scorpius.jpeg",
  sagittaire: "Sagittarius.jpeg",
  capricorne: "Capricornus.jpeg",
  verseau: "Aquarius.jpeg",
  poissons: "Pisces.jpeg"
};

function formatDateFr(isoDate) {
  const d = new Date(`${isoDate}T12:00:00Z`);
  return new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  })
    .format(d)
    .replace(/^\w/, c => c.toUpperCase());
}

async function readJson(filePath, fallback = {}) {
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export async function loadAllKB() {
  const [signes, constellations, echelle, saisons, moonOrbit, planets, glossary] =
    await Promise.all([
      readJson(path.join(KB_DIR, "signe.json"), { signs: [] }),
      readJson(path.join(KB_DIR, "constellations.json"), { constellations: [] }),
      readJson(path.join(KB_DIR, "echelle.json"), {}),
      readJson(path.join(KB_DIR, "saisons.json"), {}),
      readJson(path.join(KB_DIR, "moon-orbit.json"), {}),
      readJson(path.join(KB_DIR, "planets.json"), {}),
      readJson(path.join(KB_DIR, "glossary.json"), {})
    ]);

  return {
    signs: Array.isArray(signes) ? signes : (signes.signs || []),
    constellations: Array.isArray(constellations)
      ? constellations
      : (constellations.constellations || constellations.items || []),
    echelle,
    saisons,
    moonOrbit,
    planets,
    glossary
  };
}

function buildSystemPrompt(sign, constellation, kb, timelineDate) {
  const dateLabel = formatDateFr(timelineDate);
  return [
    `Tu incarnes la voix du signe astrologique **${sign?.name || "Capricorne"}** dans l'observatoire AstroHub.`,
    `Date active de la timeline : ${dateLabel} (${timelineDate}).`,
    `Style : lucide, structuré, chaleureux sans lyrisme excessif, fidèle au tempérament de ${sign?.name || "ce signe"}.`,
    `Données KB du signe :`,
    JSON.stringify({
      element: sign?.element,
      ruler: sign?.ruler,
      mode: sign?.mode,
      dates: sign?.dates,
      tagline: sign?.tagline,
      forces: sign?.caracteristiques?.forces,
      faiblesses: sign?.caracteristiques?.faiblesses,
      mythologie: sign?.mythologie?.enseignement
    }),
    constellation
      ? `Constellation associée (É3) : ${JSON.stringify({
          name: constellation.name || constellation.nom,
          latin: constellation.latin,
          brightestStar: constellation.brightestStar,
          season: constellation.season
        })}`
      : "",
    `Tu réponds en français, de manière concise et directement exploitable pour le cercle zodiacal (axes É1–É5).`
  ]
    .filter(Boolean)
    .join("\n");
}

export async function generateDailyHoroscopeJson(timelineDate, kb = null) {
  const loadedKb = kb || (await loadAllKB());
  const formattedDate = formatDateFr(timelineDate);

  const completion = await groq.chat.completions.create({
    model: MODEL,
    temperature: 0.4,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: [
          "Tu es le moteur JSON déterministe d'AstroHub.",
          "Retourne EXCLUSIVEMENT un objet JSON valide respectant ce schéma exact :",
          JSON.stringify({
            date: timelineDate,
            formattedDate,
            signs: {
              belier: {
                imageUrl: "images/zodiac/Aries.jpeg",
                transit: "...",
                love: "...",
                projects: "...",
                activities: "...",
                intimacy: "..."
              }
            }
          }),
          `Utilise exactement ces 12 clés dans "signs" : ${SIGN_IDS.join(", ")}.`,
          "Chaque signe doit avoir exactement les 6 champs : imageUrl, transit, love, projects, activities, intimacy."
        ].join("\n")
      },
      {
        role: "user",
        content: `Génère l'horoscope complet du ${formattedDate} (${timelineDate}) à partir des KB AstroHub.`
      }
    ]
  });

  const parsed = JSON.parse(completion.choices[0]?.message?.content || "{}");
  parsed.date = timelineDate;
  parsed.formattedDate = formattedDate;
  parsed.signs = parsed.signs || {};

  // Garantit les chemins d'images exacts vers docs/images/zodiac/*.jpeg
  for (const id of SIGN_IDS) {
    if (parsed.signs[id]) {
      parsed.signs[id].imageUrl = `images/zodiac/${SIGN_IMAGES[id]}`;
    }
  }

  await fs.mkdir(ZODIAC_OUT_DIR, { recursive: true });
  const outPath = path.join(ZODIAC_OUT_DIR, `${timelineDate}.json`);
  await fs.writeFile(outPath, JSON.stringify(parsed, null, 2), "utf-8");

  return parsed;
}

export async function handleChatCommand({ signId = "capricorne", message = "", timelineDate, history = [] }) {
  const activeDate = timelineDate || new Date().toISOString().slice(0, 10);
  const kb = await loadAllKB();
  const sign = kb.signs.find(s => s.id === signId) || kb.signs[0];
  const constellation = kb.constellations.find(
    c => String(c.id || c.name || "").toLowerCase().includes(signId)
  );

  const trimmed = message.trim();

  // Routage des commandes /cmd
  if (trimmed.startsWith("/")) {
    const [cmd, ...args] = trimmed.split(/\s+/);
    const argStr = args.join(" ").trim();

    if (cmd === "/timeline") {
      const nextDate = /^\d{4}-\d{2}-\d{2}$/.test(argStr) ? argStr : activeDate;
      return {
        command: "/timeline",
        timelineDate: nextDate,
        reply: `Timeline synchronisée sur le ${formatDateFr(nextDate)} (${nextDate}). Le cercle zodiacal de l'observatoire peut être actualisé.`
      };
    }

    if (cmd === "/horoscope" || cmd === "/cercle") {
      const targetDate = args.find(a => /^\d{4}-\d{2}-\d{2}$/.test(a)) || activeDate;
      const jsonPayload = await generateDailyHoroscopeJson(targetDate, kb);
      return {
        command: cmd,
        timelineDate: targetDate,
        jsonPayload,
        reply:
          argStr.includes("--all") || cmd === "/cercle"
            ? `Horoscope des 12 signes généré et enregistré dans docs/data/zodiac/${targetDate}.json.`
            : `Voici la lecture du ${formatDateFr(targetDate)} pour **${sign?.name || signId}** :\n• Transit : ${jsonPayload.signs[signId]?.transit}\n• Projets : ${jsonPayload.signs[signId]?.projects}\n• Amour : ${jsonPayload.signs[signId]?.love}`
      };
    }

    if (cmd === "/kb") {
      const q = argStr.toLowerCase();
      const found = kb.constellations.filter(c =>
        JSON.stringify(c).toLowerCase().includes(q)
      );
      return {
        command: "/kb",
        timelineDate: activeDate,
        reply: found.length
          ? `${found.length} entrée(s) trouvée(s) dans constellations.json pour « ${argStr} » : ${found
              .map(f => f.name || f.nom)
              .join(", ")}.`
          : `Aucune entrée exacte pour « ${argStr} » dans la base de connaissances.`
      };
    }
  }

  // Réponse conversationnelle incarnée par le signe
  const systemPrompt = buildSystemPrompt(sign, constellation, kb, activeDate);
  const messages = [
    { role: "system", content: systemPrompt },
    ...history.slice(-6).map(m => ({ role: m.role, content: m.content })),
    { role: "user", content: trimmed }
  ];

  const completion = await groq.chat.completions.create({
    model: MODEL,
    temperature: 0.65,
    max_tokens: 600,
    messages
  });

  return {
    command: null,
    timelineDate: activeDate,
    reply: completion.choices[0]?.message?.content || "Aucune réponse générée."
  };
}
