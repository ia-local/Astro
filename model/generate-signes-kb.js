/**
 * generate-signes-kb.js
 * Génère data/kb/signe.json (12 fiches complètes) via Groq + qwen/qwen3.8-27b
 *
 * Usage :
 *   node generate-signes-kb.js Gemini   (met à jour uniquement Gémeaux)
 *   node generate-signes-kb.js --all    (génère les 12 signes)
 */

const fs = require("fs");
const path = require("path");
const Groq = require("groq-sdk");

const groq = new Groq();
const MODEL = "qwen/qwen3.8-27b";
const KB_PATH = path.join(__dirname, "data", "kb", "signe.json");

const SIGNS = [
  { id: "belier", key: "Aries", name: "Bélier", glyph: "♈", element: "Feu", dates: "21 mars – 19 avril", ruler: "Mars" },
  { id: "taureau", key: "Taurus", name: "Taureau", glyph: "♉", element: "Terre", dates: "20 avril – 20 mai", ruler: "Vénus" },
  { id: "gemeaux", key: "Gemini", name: "Gémeaux", glyph: "♊", element: "Air", dates: "21 mai – 20 juin", ruler: "Mercure" },
  { id: "cancer", key: "Cancer", name: "Cancer", glyph: "♋", element: "Eau", dates: "21 juin – 22 juillet", ruler: "Lune" },
  { id: "lion", key: "Leo", name: "Lion", glyph: "♌", element: "Feu", dates: "23 juillet – 22 août", ruler: "Soleil" },
  { id: "vierge", key: "Virgo", name: "Vierge", glyph: "♍", element: "Terre", dates: "23 août – 22 septembre", ruler: "Mercure" },
  { id: "balance", key: "Libra", name: "Balance", glyph: "♎", element: "Air", dates: "23 septembre – 22 octobre", ruler: "Vénus" },
  { id: "scorpion", key: "Scorpius", name: "Scorpion", glyph: "♏", element: "Eau", dates: "23 octobre – 21 novembre", ruler: "Pluton / Mars" },
  { id: "sagittaire", key: "Sagittarius", name: "Sagittaire", glyph: "♐", element: "Feu", dates: "22 novembre – 21 décembre", ruler: "Jupiter" },
  { id: "capricorne", key: "Capricornus", name: "Capricorne", glyph: "♑", element: "Terre", dates: "22 décembre – 19 janvier", ruler: "Saturne" },
  { id: "verseau", key: "Aquarius", name: "Verseau", glyph: "♒", element: "Air", dates: "20 janvier – 18 février", ruler: "Uranus / Saturne" },
  { id: "poissons", key: "Pisces", name: "Poissons", glyph: "♓", element: "Eau", dates: "19 février – 20 mars", ruler: "Neptune / Jupiter" }
];

function ensureKBFile() {
  const dir = path.dirname(KB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (fs.existsSync(KB_PATH)) {
    return JSON.parse(fs.readFileSync(KB_PATH, "utf8"));
  }
  return { signs: [] };
}

function parseStrictJSON(raw) {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  return JSON.parse(cleaned);
}

async function generateSignEntry(sign) {
  const completion = await groq.chat.completions.create({
    messages: [
      {
        role: "system",
        content: `Tu es un expert en astrologie et astronomie pour AstroHub. Tu réponds UNIQUEMENT en JSON valide (RFC 8259), sans texte autour.`
      },
      {
        role: "user",
        content: `Génère une fiche complète en français sur le signe astrologique ${sign.name} (${sign.key}, élément ${sign.element}, planète ${sign.ruler}) avec exactement ces clés JSON :
{
  "introduction": "2 à 3 phrases claires",
  "caracteristiques": "Points forts, nuances et tempérament (2 à 3 phrases)",
  "compatibilite": "Affinités et complémentarités majeures (1 à 2 phrases)",
  "sante": "Énergie, équilibre et points de vigilance (1 à 2 phrases)",
  "carriere": "Talents professionnels et environnements porteurs (1 à 2 phrases)",
  "amour": "Dynamique en amour et relations (2 phrases)",
  "mythologie": "Origine mythologique et lien astronomique (2 phrases)",
  "keywords": ["mot1", "mot2", "mot3", "mot4"]
}`
      }
    ],
    model: MODEL,
    temperature: 0.65,
    max_tokens: 1200,
    response_format: { type: "json_object" },
    stream: false
  });

  const data = parseStrictJSON(completion.choices[0].message.content);
  return {
    id: sign.id,
    key: sign.key,
    name: sign.name,
    glyph: sign.glyph,
    element: sign.element,
    dates: sign.dates,
    ruler: sign.ruler,
    ...data
  };
}

async function main() {
  const arg = process.argv[2];
  if (!arg) {
    console.log("Usage : node generate-signes-kb.js <Gemini|--all>");
    process.exit(0);
  }

  const kb = ensureKBFile();
  if (!Array.isArray(kb.signs)) kb.signs = [];

  const targets =
    arg === "--all"
      ? SIGNS
      : SIGNS.filter((s) => s.key.toLowerCase() === arg.toLowerCase() || s.id === arg.toLowerCase());

  if (!targets.length) {
    console.error(`Signe introuvable : "${arg}"`);
    process.exit(1);
  }

  for (const sign of targets) {
    const entry = await generateSignEntry(sign);
    const idx = kb.signs.findIndex((s) => s.id === sign.id);
    if (idx >= 0) kb.signs[idx] = entry;
    else kb.signs.push(entry);
    console.log(`✅ [${sign.name}] ajouté/mis à jour dans data/kb/signe.json`);
  }

  fs.writeFileSync(KB_PATH, JSON.stringify(kb, null, 2), "utf8");
  console.log(`🎉 Fichier sauvegardé : ${KB_PATH}`);
}

main().catch((err) => {
  console.error("❌ Erreur :", err.message);
  process.exit(1);
});
