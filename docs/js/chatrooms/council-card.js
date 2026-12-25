// docs/js/chatrooms/council-card.js
import { esc } from "./config.js";

const FENCED_JSON_RE = /```(?:json)?\s*([\s\S]*?)```/i;
const RAW_JSON_RE = /(\{\s*"consensus"[\s\S]*?\})\s*$/;

/**
 * Extrait un éventuel bloc ```json ... ``` (ou JSON nu) de synthèse du Conseil.
 * Retourne { cleanText, summary } où summary vaut null si absent ou invalide.
 */
export function parseCouncilResponse(rawText = "") {
  const text = String(rawText);
  let match = text.match(FENCED_JSON_RE);
  if (!match) match = text.match(RAW_JSON_RE);
  if (!match) return { cleanText: text, summary: null };

  try {
    const parsed = JSON.parse(match[1].trim());
    const hasExpectedShape =
      typeof parsed?.consensus === "string" ||
      Array.isArray(parsed?.risques_critiques) ||
      typeof parsed?.action_suivante === "string";

    if (!hasExpectedShape) return { cleanText: text, summary: null };

    const cleanText = text.replace(match[0], "").trim();
    return {
      cleanText,
      summary: {
        consensus: parsed.consensus || "",
        risques: Array.isArray(parsed.risques_critiques) ? parsed.risques_critiques : [],
        action: parsed.action_suivante || "",
        rawJson: JSON.stringify(parsed, null, 2)
      }
    };
  } catch (err) {
    console.warn("[council-card] JSON invalide :", err);
    return { cleanText: text, summary: null };
  }
}

/**
 * Construit le nœud DOM de la carte de synthèse interactive.
 */
export function createCouncilCard(summary, { onTransferAction } = {}) {
  const card = document.createElement("section");
  card.className = "council-card";
  card.setAttribute("aria-label", "Synthèse du Conseil");

  const risquesHtml = summary.risques.length
    ? `<ul class="council-risks">${summary.risques.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>`
    : "";

  card.innerHTML = `
    <div class="council-card-head">
      <span class="council-card-title">✦ Synthèse du Conseil</span>
      <button type="button" class="council-btn-copy" title="Copier le JSON">📋 Copier JSON</button>
    </div>
    ${
      summary.consensus
        ? `<div class="council-block">
             <span class="council-label">Consensus</span>
             <p class="council-text">${esc(summary.consensus)}</p>
           </div>`
        : ""
    }
    ${
      risquesHtml
        ? `<div class="council-block">
             <span class="council-label">Risques critiques (${summary.risques.length})</span>
             ${risquesHtml}
           </div>`
        : ""
    }
    ${
      summary.action
        ? `<div class="council-action-box">
             <div>
               <span class="council-label">Action suivante</span>
               <p class="council-text">${esc(summary.action)}</p>
             </div>
             <button type="button" class="council-btn-transfer">⇄ Transférer l'action</button>
           </div>`
        : ""
    }
  `;

  const copyBtn = card.querySelector(".council-btn-copy");
  copyBtn?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(summary.rawJson);
      copyBtn.textContent = "✓ Copié";
      setTimeout(() => {
        copyBtn.textContent = "📋 Copier JSON";
      }, 1500);
    } catch {
      copyBtn.textContent = "Erreur";
    }
  });

  const transferBtn = card.querySelector(".council-btn-transfer");
  transferBtn?.addEventListener("click", () => {
    if (typeof onTransferAction === "function") {
      onTransferAction(summary.action);
    }
  });

  return card;
}
