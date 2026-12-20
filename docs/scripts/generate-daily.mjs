import fs from "node:fs";
import path from "node:path";
import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const today = new Date().toISOString().slice(0, 10);
const formattedDate = new Date().toLocaleDateString("fr-FR", {
  weekday: "long", day: "numeric", month: "long", year: "numeric"
});

const TARGETS = [
  { id: "couple",  dir: "docs/data",         focus: "Synastrie du Duo (Mickael Vierge/Taureau & Sandra Bélier/Gémeaux)." },
  { id: "mickael", dir: "docs/data-mickael", focus: "Mickael (L'Ancre) : ancrage, rigueur du code, stabilité terrestre." },
  { id: "sandra",  dir: "docs/data-sandra",  focus: "Sandra (La Voile) : élan vital, créativité, agilité intellectuelle." },
  { id: "zodiac",  dir: "docs/data/zodiac",  type: "zodiac", focus: "Les 12 signes du zodiaque (/horoscope --all)." }
];

const ZODIAC_SIGNS = [
  "belier", "taureau", "gemeaux", "cancer", "lion", "vierge",
  "balance", "scorpion", "sagittaire", "capricorne", "verseau", "poissons"
];

async function generateJSON(target) {
  let systemPrompt;
  let userPrompt;

  if (target.type === "zodiac") {
    systemPrompt = `Tu es @astrogem. Réponds UNIQUEMENT avec un objet JSON strict contenant "date": "${today}", "formattedDate": "${formattedDate}", "imageUrl": "images/zodiac-${today}.png", et une clé "signs" contenant un objet avec exactement les 12 clés suivantes : ${ZODIAC_SIGNS.join(", ")}. Chaque signe doit être un objet contenant : transit, love, projects, activities, intimacy.`;
    userPrompt = `Génère l'horoscope quotidien du ${formattedDate} pour les 12 signes du zodiaque (/horoscope --all).`;
  } else {
    systemPrompt = `Tu es @astrogem. Réponds UNIQUEMENT avec un objet JSON strict contenant les clés : date, formattedDate, imageUrl, transit, love, projects, activities, intimacy. Utilise la date "${today}" et formattedDate "${formattedDate}". imageUrl doit être exactement "images/${target.id}-${today}.png".`;
    userPrompt = `Génère l'horoscope du ${formattedDate} pour : ${target.focus}`;
  }

  const completion = await groq.chat.completions.create({
    model: "qwen/qwen3.8-27b",
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ]
  });

  const outDir = path.join(process.cwd(), target.dir);
  fs.mkdirSync(outDir, { recursive: true });
  const filePath = path.join(outDir, `${today}.json`);
  fs.writeFileSync(filePath, completion.choices[0].message.content, "utf-8");
  console.log(`✅ Généré : ${filePath}`);
}

for (const t of TARGETS) {
  await generateJSON(t);
}
