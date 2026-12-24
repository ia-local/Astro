// srv.js — Serveur AstroHub (Express + groq-sdk)
// Lancer : GROQ_API_KEY="gsk_..." node srv.js
import express from "express";
import Groq from "groq-sdk";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3222);
const MODEL = "qwen/qwen3.8-27b";
const DOCS_DIR = path.join(__dirname, "docs");
const KB_DIR = path.join(DOCS_DIR, "data", "kb");
const SIGNS_IDENTITIES_DIR = path.join(KB_DIR, "signs");
const ZODIAC_DATA_DIR = path.join(DOCS_DIR, "data", "zodiac");
const LOGS_DIR = path.join(DOCS_DIR, "data", "logs");
const HOROSCOPE_JS_PATH = path.join(DOCS_DIR, "js", "horoscope.js");

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const COUNCIL_VECTOR_SYSTEM = {
  role: "system",
  content:
    "Simule un conseil des 12 signes (Bélier, Taureau, Gémeaux, Cancer, Lion, Vierge, Balance, Scorpion, Sagittaire, Capricorne, Verseau, Poissons) appliqué à l'ingénierie logicielle et à l'axe É1. Chaque signe réagit en 2-3 phrases max avec son élément et son rôle système (init, persistance, bus, cache, rendu, QA, arbitrage, audit/reset, cap, schéma, rupture, fallback). Conclure par un JSON valide contenant: consensus, risques_critiques, action_suivante."
};

function normalize(str = "") {
  return String(str)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function loadJsonSafe(filePath, fallback = []) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (err) {
    console.warn(`[KB] Erreur de lecture sur ${filePath}:`, err.message);
    return fallback;
  }
}

function loadIdentities() {
  // 1. Charge le fichier global Sign_identities.json
  const globalPath = path.join(KB_DIR, "Sign_identities.json");
  const identities = { ...loadJsonSafe(globalPath, {}) };

  // 2. Fusionne d'éventuels fichiers individuels docs/data/kb/signs/<sign>.json
  if (fs.existsSync(SIGNS_IDENTITIES_DIR)) {
    const files = fs.readdirSync(SIGNS_IDENTITIES_DIR).filter((f) => f.endsWith(".json"));
    for (const file of files) {
      const data = loadJsonSafe(path.join(SIGNS_IDENTITIES_DIR, file), {});
      if (data && typeof data === "object") {
        // Supporte le format { "taureau": { ... } } ou directement { "id": "taureau", ... }
        if (data.id && !data[data.id]) {
          identities[normalize(data.id)] = data;
        } else {
          for (const [k, v] of Object.entries(data)) {
            identities[normalize(k)] = v;
          }
        }
      }
    }
  }
  return identities;
}

function loadAllKB() {
  return {
    signs: loadJsonSafe(path.join(KB_DIR, "signe.json"), []),
    identities: loadIdentities(),
    constellations: loadJsonSafe(path.join(KB_DIR, "constellations.json"), []),
    scales: loadJsonSafe(path.join(KB_DIR, "echelle.json"), []),
    seasons: loadJsonSafe(path.join(KB_DIR, "saisons.json"), []),
    moonOrbit: loadJsonSafe(path.join(KB_DIR, "moon-orbit.json"), []),
    planets: loadJsonSafe(path.join(KB_DIR, "planets.json"), []),
    glossary: loadJsonSafe(path.join(KB_DIR, "glossary.json"), [])
  };
}

let KB = loadAllKB();

function getSignsList() {
  return Array.isArray(KB.signs) ? KB.signs : (KB.signs.signs || []);
}

function getIdentitiesMap() {
  return KB.identities && typeof KB.identities === "object" ? KB.identities : {};
}

function getConstellationsList() {
  return Array.isArray(KB.constellations)
    ? KB.constellations
    : (KB.constellations.constellations || KB.constellations.items || []);
}

function formatFrenchDate(iso) {
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d
    .toLocaleDateString("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    })
    .replace(/^\w/, (c) => c.toUpperCase());
}

function getSeasonFromDate(iso) {
  const d = new Date(`${iso}T12:00:00`);
  const m = d.getMonth() + 1;
  const day = d.getDate();
  if ((m === 12 && day >= 21) || m === 1 || m === 2 || (m === 3 && day < 20)) return "Hiver (É1)";
  if ((m >= 3 && m < 6) || (m === 6 && day < 21)) return "Printemps (É1)";
  if ((m >= 6 && m < 9) || (m === 9 && day < 22)) return "Été (É1)";
  return "Automne (É1)";
}

function findIdentity(signId = "belier") {
  const map = getIdentitiesMap();
  const key = normalize(signId);
  if (map[key]) return map[key];
  return (
    Object.values(map).find(
      (idObj) =>
        normalize(idObj?.id || "") === key ||
        normalize(idObj?.nameFr || "") === key ||
        normalize(idObj?.nameEn || "") === key
    ) || null
  );
}

function findSign(signId = "belier") {
  const list = getSignsList();
  const key = normalize(signId);
  return (
    list.find((s) => normalize(s.id) === key || normalize(s.name) === key) ||
    list[0] || {
      id: "belier",
      name: "Bélier",
      emoji: "♈",
      element: "feu",
      dates: "21 mars – 19 avr.",
      tagline: "Impulsion franche et initiative."
    }
  );
}

function searchKB(term = "") {
  const q = normalize(term).trim();
  if (!q) return [];
  const hits = [];

  for (const [kbName, data] of Object.entries(KB)) {
    const arr =
      kbName === "identities"
        ? Object.values(data || {})
        : Array.isArray(data)
          ? data
          : (data.items || data.signs || data.constellations || []);
    if (!Array.isArray(arr)) continue;
    for (const item of arr) {
      const text = normalize(JSON.stringify(item));
      if (text.includes(q)) {
        const label = item.nameFr || item.name || item.nom || item.title || item.term || item.id || kbName;
        hits.push({
          source: kbName,
          label,
          excerpt: item.tagline || item.description || item.definition || item.summary || ""
        });
      }
      if (hits.length >= 8) break;
    }
    if (hits.length >= 8) break;
  }
  return hits;
}

function buildSignSystemPrompt(signId, timelineDate, bridgeFrom = null) {
  const sign = findSign(signId);
  const identity = findIdentity(signId);
  const season = getSeasonFromDate(timelineDate);
  const constList = getConstellationsList();
  const constellation = constList.find(
    (c) =>
      normalize(c.id || "") === normalize(sign.id) ||
      normalize(c.name || c.nom || "").includes(normalize(sign.name))
  );

  const name = identity?.nameFr || sign.name;
  const symbol = identity?.symbol || sign.emoji || sign.glyph || "";
  const element = identity?.element || sign.element || "";
  const mode = identity?.mode || sign.mode || "";
  const planet = identity?.planet || sign.ruler || "";
  const dates = identity?.dates || sign.dates || "";
  const tagline = identity?.tagline || sign.tagline || "";

  const coreTraits = identity?.personality?.coreTraits || [];
  const strengths = identity?.personality?.strengths || sign.caracteristiques?.forces || [];
  const challenges = identity?.personality?.challenges || sign.caracteristiques?.faiblesses || [];
  const myth = identity?.personality?.myth || sign.mythologie?.mythe || "";
  const voiceStyle = identity?.personality?.voiceStyle || "";

  const mainStar = identity?.astronomy?.mainStar || constellation?.brightestStar || "N/A";
  const seasonalInfluence = identity?.astronomy?.seasonalInfluence || "";

  const tone = identity?.interactionRules?.tone || "";
  const avoid = identity?.interactionRules?.avoid || [];

  const bridgeLine = bridgeFrom
    ? `\n[TUNNEL ACTIF] Signal entrant depuis ${findSign(bridgeFrom).name} (${findSign(bridgeFrom).element || ""}). Reformule, filtre ou conteste selon ton rôle système.`
    : "";

  return `
Tu es l'incarnation vivante et lucide du signe astrologique **${name}** (${symbol}), opérant au sein d'AstroHub à la date de timeline **${timelineDate}** (${formatFrenchDate(timelineDate)} — ${season}).

Identité issue de Sign_identities.json :
- Dates : ${dates}
- Élément : ${element} | Mode : ${mode} | Planète : ${planet}
- Tagline : ${tagline}
- Traits clés : ${coreTraits.join(", ") || "N/A"}
- Forces : ${strengths.join(" | ")}
- Vigilances / Défis : ${challenges.join(" | ")}
- Mythe : ${myth}
- Style de voix : ${voiceStyle || "Clair, juste et incarné"}

Repères astronomiques (constellations.json & astronomy) :
- Constellation : ${constellation?.name || identity?.astronomy?.constellation || name} (${constellation?.latin || ""})
- Étoile principale : ${mainStar}
- Influence saisonnière : ${seasonalInfluence || season}${bridgeLine}

Règles d'interaction :
- Ton : ${tone || "Bienveillant et lucide."}
- À éviter : ${avoid.join(", ") || "Le dogmatisme"}
1. En conversation normale, réponds à la première personne en incarnant le tempérament de ${name}, avec clarté, justesse et concision.
2. Appuie-toi naturellement sur l'axe astronomique É1–É5 et sur la saison active (${season}).
3. Si l'utilisateur invoque /horoscope ou /horoscope --all, produis un JSON strictement conforme au schéma attendu par docs/data/zodiac/YYYY-MM-DD.json :
   { "date": "${timelineDate}", "formattedDate": "${formatFrenchDate(timelineDate)}", "signs": { "<id_fr>": { "imageUrl": "images/zodiac/<NomAnglais>.jpeg", "transit": "...", "love": "...", "projects": "...", "activities": "...", "intimacy": "..." } } }
   Clés françaises obligatoires : belier, taureau, gemeaux, cancer, lion, vierge, balance, scorpion, sagittaire, capricorne, verseau, poissons.
`.trim();
}

function appendCouncilLog(entry) {
  try {
    fs.mkdirSync(LOGS_DIR, { recursive: true });
    const day = (entry.date || new Date().toISOString().slice(0, 10)).slice(0, 10);
    const logPath = path.join(LOGS_DIR, `council-${day}.ndjson`);
    const record = {
      ts: new Date().toISOString(),
      model: MODEL,
      vector_role: COUNCIL_VECTOR_SYSTEM.role,
      ...entry
    };
    fs.appendFileSync(logPath, `${JSON.stringify(record)}\n`, "utf8");
    return `docs/data/logs/council-${day}.ndjson`;
  } catch (err) {
    console.warn("[LOG] Écriture impossible:", err.message);
    return null;
  }
}

const app = express();
app.use(express.json({ limit: "2mb" }));
app.use(express.static(DOCS_DIR));

// Healthcheck
app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    model: MODEL,
    hasGroqKey: Boolean(process.env.GROQ_API_KEY),
    kbCounts: {
      signs: getSignsList().length,
      identities: Object.keys(getIdentitiesMap()).length,
      constellations: getConstellationsList().length
    }
  });
});

// Recharger les KB (y compris Sign_identities.json) à chaud
app.post("/api/kb/reload", (_req, res) => {
  KB = loadAllKB();
  res.json({
    ok: true,
    reloadedAt: new Date().toISOString(),
    identitiesCount: Object.keys(getIdentitiesMap()).length
  });
});

// Endpoints dédiés aux identités des 12 signes
app.get("/api/identities", (_req, res) => {
  res.json({
    count: Object.keys(getIdentitiesMap()).length,
    identities: getIdentitiesMap()
  });
});

app.get("/api/identities/:sign", (req, res) => {
  const identity = findIdentity(req.params.sign);
  if (!identity) {
    return res.status(404).json({ error: `Identité introuvable pour '${req.params.sign}'.` });
  }
  res.json(identity);
});

// Recherche KB directe
app.get("/api/kb/search", (req, res) => {
  const q = String(req.query.q || "");
  res.json({ query: q, results: searchKB(q) });
});

// Lecture des logs NDJSON récents
app.get("/api/logs", (req, res) => {
  try {
    const day = String(req.query.date || new Date().toISOString().slice(0, 10)).slice(0, 10);
    const limit = Math.min(200, Math.max(1, Number(req.query.limit || 40)));
    const logPath = path.join(LOGS_DIR, `council-${day}.ndjson`);
    if (!fs.existsSync(logPath)) {
      return res.json({ date: day, entries: [] });
    }
    const lines = fs.readFileSync(logPath, "utf8").trim().split("\n").filter(Boolean);
    const entries = lines.slice(-limit).map((l) => JSON.parse(l));
    res.json({ date: day, count: entries.length, entries });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Chat principal avec role=system:$sign + gestion des /cmd + log auto
app.post("/api/chat", async (req, res) => {
  try {
    const {
      sign = "belier",
      bridgeFrom = null,
      date = new Date().toISOString().slice(0, 10),
      messages = []
    } = req.body || {};

    if (!process.env.GROQ_API_KEY) {
      return res.status(500).json({
        error: "GROQ_API_KEY manquante dans l'environnement."
      });
    }

    const lastUserMsg = [...messages].reverse().find((m) => m.role === "user")?.content?.trim() || "";

    if (lastUserMsg.startsWith("/kb ")) {
      const term = lastUserMsg.slice(4).trim();
      const hits = searchKB(term);
      const reply = hits.length
        ? hits.map((h) => `[${h.source}] ${h.label} : ${h.excerpt || "(entrée trouvée)"}`).join("\n")
        : `Aucun résultat KB pour « ${term} ».`;
      return res.json({ sign, date, model: "local-kb", reply });
    }

    if (lastUserMsg === "/timeline" || lastUserMsg.startsWith("/timeline ")) {
      const targetDate = lastUserMsg.split(/\s+/)[1] || date;
      const season = getSeasonFromDate(targetDate);
      const reply = [
        `Timeline : ${formatFrenchDate(targetDate)} (${targetDate})`,
        `Saison (É1) : ${season}`,
        `Signe actif : ${findSign(sign).name}`,
        "Pour générer le JSON des 12 signes à cette date : /horoscope --all"
      ].join("\n");
      return res.json({ sign, date: targetDate, model: "local-timeline", reply });
    }

    const systemPrompt = buildSignSystemPrompt(sign, date, bridgeFrom);
    const completion = await groq.chat.completions.create({
      model: MODEL,
      temperature: lastUserMsg.startsWith("/horoscope") ? 0.5 : 0.7,
      max_completion_tokens: lastUserMsg.includes("--all") ? 2048 : 1024,
      messages: [
        { role: "system", content: systemPrompt },
        ...messages.slice(-12)
      ]
    });

    const reply = completion.choices?.[0]?.message?.content || "";
    const logFile = appendCouncilLog({
      type: "chat_sign",
      date,
      sign,
      bridgeFrom,
      system_vector: { role: "system", content: systemPrompt },
      input: lastUserMsg,
      reply
    });

    res.json({ sign, date, model: MODEL, logFile, reply });
  } catch (err) {
    console.error("[/api/chat]", err);
    res.status(500).json({ error: err.message || "Erreur interne serveur" });
  }
});

// Vecteur Conseil des 12 Signes (rôle system figé + log auto)
app.post("/api/council", async (req, res) => {
  try {
    const {
      message = "",
      date = new Date().toISOString().slice(0, 10),
      bridgeFrom = null,
      sign = "belier"
    } = req.body || {};

    if (!process.env.GROQ_API_KEY) {
      return res.status(500).json({ error: "GROQ_API_KEY manquante dans l'environnement." });
    }
    if (!message.trim()) {
      return res.status(400).json({ error: "Paramètre 'message' requis." });
    }

    const season = getSeasonFromDate(date);
    const vectorMsg = {
      role: "system",
      content: `${COUNCIL_VECTOR_SYSTEM.content} Date: ${date} (${season}). Signe pivot: ${findSign(sign).name}.${bridgeFrom ? ` Signal entrant depuis: ${findSign(bridgeFrom).name}.` : ""}`
    };

    const completion = await groq.chat.completions.create({
      model: MODEL,
      temperature: 0.55,
      max_completion_tokens: 2048,
      messages: [vectorMsg, { role: "user", content: message.trim() }]
    });

    const reply = completion.choices?.[0]?.message?.content || "";
    const logFile = appendCouncilLog({
      type: "council_vector",
      date,
      sign,
      bridgeFrom,
      system_vector: COUNCIL_VECTOR_SYSTEM,
      input: message.trim(),
      reply
    });

    res.json({ ok: true, date, model: MODEL, logFile, reply });
  } catch (err) {
    console.error("[/api/council]", err);
    res.status(500).json({ error: err.message || "Erreur Conseil" });
  }
});

// Pont / Tunnel multi-signes avec sauvegarde LOG auto
app.post("/api/bridge", async (req, res) => {
  try {
    const {
      route = [],
      message = "",
      date = new Date().toISOString().slice(0, 10),
      useCouncilVector = false
    } = req.body || {};

    if (!process.env.GROQ_API_KEY) {
      return res.status(500).json({ error: "GROQ_API_KEY manquante." });
    }
    if (!Array.isArray(route) || route.length < 2 || !message.trim()) {
      return res.status(400).json({ error: "Fournir route (>=2 signes) et message." });
    }

    let currentSignal = message.trim();
    const hops = [];

    for (let i = 1; i < route.length; i++) {
      const fromSign = findSign(route[i - 1]);
      const toSign = findSign(route[i]);
      const basePrompt = buildSignSystemPrompt(toSign.id, date, fromSign.id);
      const bridgePrompt = [
        basePrompt,
        useCouncilVector ? `[VECTEUR CONSEIL] ${COUNCIL_VECTOR_SYSTEM.content}` : ""
      ]
        .filter(Boolean)
        .join("\n\n");

      const completion = await groq.chat.completions.create({
        model: MODEL,
        temperature: 0.65,
        max_completion_tokens: 600,
        messages: [
          { role: "system", content: bridgePrompt },
          { role: "user", content: currentSignal }
        ]
      });

      const output = completion.choices?.[0]?.message?.content?.trim() || "";
      hops.push({ from: fromSign.id, to: toSign.id, output });
      currentSignal = output;
    }

    const logFile = appendCouncilLog({
      type: "bridge_tunnel",
      date,
      route,
      useCouncilVector,
      system_vector: COUNCIL_VECTOR_SYSTEM,
      input: message.trim(),
      hops,
      finalReply: currentSignal
    });

    res.json({ ok: true, date, route, hops, finalReply: currentSignal, logFile });
  } catch (err) {
    console.error("[/api/bridge]", err);
    res.status(500).json({ error: err.message || "Erreur tunnel" });
  }
});

// Export optionnel direct vers docs/js/horoscope.js et docs/data/zodiac/YYYY-MM-DD.json
app.post("/api/export-horoscope", (req, res) => {
  try {
    const { date, payload } = req.body || {};
    if (!date || !payload || typeof payload !== "object") {
      return res.status(400).json({ error: "Paramètres 'date' et 'payload' requis." });
    }

    fs.mkdirSync(ZODIAC_DATA_DIR, { recursive: true });
    fs.mkdirSync(path.dirname(HOROSCOPE_JS_PATH), { recursive: true });

    const jsonPath = path.join(ZODIAC_DATA_DIR, `${date}.json`);
    fs.writeFileSync(jsonPath, JSON.stringify(payload, null, 2), "utf8");

    const jsContent = `// docs/js/horoscope.js — Généré par srv.js (AstroHub)\nexport const HOROSCOPE_DATE = ${JSON.stringify(date)};\nexport const HOROSCOPE_DATA = ${JSON.stringify(payload, null, 2)};\n`;
    fs.writeFileSync(HOROSCOPE_JS_PATH, jsContent, "utf8");

    res.json({
      ok: true,
      jsonPath: `docs/data/zodiac/${date}.json`,
      jsPath: "docs/js/horoscope.js"
    });
  } catch (err) {
    console.error("[/api/export-horoscope]", err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`✦ AstroHub server actif sur http://localhost:${PORT}`);
  console.log(`  - Modèle Groq : ${MODEL}`);
  console.log(`  - Chatrooms   : http://localhost:${PORT}/chatrooms.html`);
  console.log(
    `  - KB chargées : ${getSignsList().length} signes, ${Object.keys(getIdentitiesMap()).length} identités, ${getConstellationsList().length} constellations`
  );
});
