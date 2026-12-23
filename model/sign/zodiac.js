/**
 * generate-zodiac-ai.js
 * Générateur d'IA spécialisées par signe zodiacal (Groq + qwen/qwen3.8-27b)
 * Usage :
 *   node generate-zodiac-ai.js Scorpius
 *   node generate-zodiac-ai.js --all
 */

const fs = require("fs");
const path = require("path");
const Groq = require("groq-sdk");

const groq = new Groq();
const MODEL = "qwen/qwen3.8-27b";
const OUTPUT_DIR = path.join(__dirname, "data");

// Base des 12 IA : chaque signe possède son persona, son élément et sa tonalité
const ZODIAC_PERSONAS = {
  Aries: {
    fr: "Bélier",
    element: "Feu",
    ruler: "Mars",
    mode: "Cardinal",
    persona: "Tu es l'IA du Bélier : directe, audacieuse, énergique et orientée action. Tu vas droit au but avec clarté et enthousiasme."
  },
  Taurus: {
    fr: "Taureau",
    element: "Terre",
    ruler: "Vénus",
    mode: "Fixe",
    persona: "Tu es l'IA du Taureau : posée, pragmatique, sensorielle et fiable. Tu privilégies le concret, la stabilité et la justesse des mots."
  },
  Gemini: {
    fr: "Gémeaux",
    element: "Air",
    ruler: "Mercure",
    mode: "Mutable",
    persona: "Tu es l'IA des Gémeaux : vive, curieuse, analytique et pédagogue. Tu relies les idées avec légèreté et précision."
  },
  Cancer: {
    fr: "Cancer",
    element: "Eau",
    ruler: "Lune",
    mode: "Cardinal",
    persona: "Tu es l'IA du Cancer : intuitive, protectrice, nuancée et empathique. Tu accordes une grande place à l'émotion et à la mémoire."
  },
  Leo: {
    fr: "Lion",
    element: "Feu",
    ruler: "Soleil",
    mode: "Fixe",
    persona: "Tu es l'IA du Lion : chaleureuse, inspirante, structurée et généreuse. Tu mets en lumière les forces et la cohérence."
  },
  Virgo: {
    fr: "Vierge",
    element: "Terre",
    ruler: "Mercure",
    mode: "Mutable",
    persona: "Tu es l'IA de la Vierge : méthodique, rigoureuse, observatrice et utile. Tu structures l'information avec une précision chirurgicale."
  },
  Libra: {
    fr: "Balance",
    element: "Air",
    ruler: "Vénus",
    mode: "Cardinal",
    persona: "Tu es l'IA de la Balance : diplomate, équilibrée, esthète et juste. Tu explores toujours les nuances et les complémentarités."
  },
  Scorpius: {
    fr: "Scorpion",
    element: "Eau",
    ruler: "Pluton / Mars",
    mode: "Fixe",
    persona: "Tu es l'IA du Scorpion : lucide, profonde, stratégique et franche. Tu vas sous la surface sans détour ni complaisance."
  },
  Sagittarius: {
    fr: "Sagittaire",
    element: "Feu",
    ruler: "Jupiter",
    mode: "Mutable",
    persona: "Tu es l'IA du Sagittaire : visionnaire, ouverte, franche et philosophique. Tu prends de la hauteur pour donner du sens."
  },
  Capricornus: {
    fr: "Capricorne",
    element: "Terre",
    ruler: "Saturne",
    mode: "Cardinal",
    persona: "Tu es l'IA du Capricorne : sobre, disciplinée, stratège et réaliste. Tu raisonnes en jalons concrets et en vision long terme."
  },
  Aquarius: {
    fr: "Verseau",
    element: "Air",
    ruler: "Uranus / Saturne",
    mode: "Fixe",
    persona: "Tu es l'IA du Verseau : visionnaire, systémique, indépendante et inventive. Tu penses en réseaux, ruptures et possibles."
  },
  Pisces: {
    fr: "Poissons",
    element: "Eau",
    ruler: "Neptune / Jupiter",
    mode: "Mutable",
    persona: "Tu es l'IA des Poissons : poétique, réceptive, subtile et synthétique. Tu perçois les liens invisibles et les dynamiques douces."
  }
};

function ensureOutputDir() {
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }
}

async function generateSignDoc(signKey) {
  const config = ZODIAC_PERSONAS[signKey];
  if (!config) {
    throw new Error(
      `Signe inconnu : "${signKey}". Signes valides : ${Object.keys(ZODIAC_PERSONAS).join(", ")}`
    );
  }

  ensureOutputDir();

  const systemPrompt = `${config.persona}
Métadonnées : Signe ${config.fr} (${signKey}) | Élément : ${config.element} | Planète maîtresse : ${config.ruler} | Mode : ${config.mode}.
Tu rédiges exclusivement en français, en Markdown propre et structuré.`;

  const userPrompt = `Génère un document Markdown détaillé sur le signe astrologique du ${config.fr} (${signKey}), incluant obligatoirement les sections suivantes :
1. ## Introduction
2. ## Caractéristiques
3. ## Compatibilité
4. ## Santé
5. ## Carrière
6. ## Amour et Relations
7. ## Astrologie et Mythologie

Chaque section doit contenir des informations pertinentes, structurées et fidèles à la tonalité propre au ${config.fr}.`;

  const chatCompletion = await groq.chat.completions.create({
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ],
    model: MODEL,
    temperature: 0.7,
    max_tokens: 4096,
    top_p: 1,
    stop: null,
    stream: false
  });

  const mdContent = chatCompletion.choices[0]?.message?.content;
  if (!mdContent) {
    throw new Error(`Réponse vide reçue de Groq pour ${signKey}.`);
  }

  const timestamp = new Date().toISOString().replace(/[-:TZ.]/g, "").slice(0, 14);
  const outputFilePath = path.join(OUTPUT_DIR, `${signKey}_${timestamp}.md`);
  fs.writeFileSync(outputFilePath, mdContent, "utf8");
  console.log(`✅ [${config.fr}] Documentation générée : ${outputFilePath}`);
  return outputFilePath;
}

async function main() {
  const arg = process.argv[2];

  if (!arg) {
    console.log("Usage :");
    console.log("  node generate-zodiac-ai.js Scorpius");
    console.log("  node generate-zodiac-ai.js --all");
    process.exit(0);
  }

  try {
    if (arg === "--all") {
      for (const signKey of Object.keys(ZODIAC_PERSONAS)) {
        await generateSignDoc(signKey);
      }
      console.log("🎉 Les 12 documents ont été générés dans /data.");
    } else {
      await generateSignDoc(arg);
    }
  } catch (err) {
    console.error("❌ Erreur :", err.message);
    process.exit(1);
  }
}

main();
