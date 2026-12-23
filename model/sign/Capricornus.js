const fs = require("fs");
const Groq = require("groq-sdk");
const groq = new Groq();

async function main(
) {
  const sign = "Capricornus";

  groq.chat.completions.create({
    messages: [
      {
        role: "system",
        content: `"${sign}"`
      },
      {
        role: "assistant",
        content:
          "genère un document Markdown détaillé sur le signe astrologique du Capricorne, incluant les sections suivantes : Introduction, Caractéristiques, Compatibilité, Santé, Carrière, Amour et Relations, Astrologie et Mythologie. Chaque section doit contenir des informations pertinentes et intéressantes sur le signe du Capricorne."
      },
     //{
     //  role: "user",
     //  content:"users"
     //}
    ],
    model: "qwen/qwen3.8-27b",
    temperature: 0.7,
    max_tokens: 4096,
    top_p: 1,
    stop: null,
    stream: false
}).then((chatCompletion) => {
    const mdContent = chatCompletion.choices[0]?.message?.content;
    const outputFilePath =
      "data/Capricornus_" + new Date().toISOString().replace(/[-:TZ]/g, "") + ".md";
    fs.writeFileSync(outputFilePath, mdContent);
    console.log(
      "Documentation générée et enregistrée dans " + outputFilePath
    );
  });
}

main();
