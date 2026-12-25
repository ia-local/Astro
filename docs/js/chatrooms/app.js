// docs/js/chatrooms/app.js
import { esc, normalize, getTodayIso, formatFrenchDate, loadChatroomsConfig } from "./config.js";
import { createCmsClient } from "./cms.js";
import { parseCouncilResponse, createCouncilCard } from "./council-card.js";

let config;
let cms;
let signs = [];
let activeRoomId;
let lastHoroscopeJson = null;
const histories = new Map();

const getTimelineDate = () => document.getElementById("timeline-date").value || getTodayIso();
const getSignImage = (id) =>
  config.signImages[normalize(id)] ? `./images/zodiac/${config.signImages[normalize(id)]}` : "./images/logo.png";

function setSyncBadge(online) {
  const badge = document.getElementById("cms-sync-badge");
  if (!badge) return;
  badge.innerHTML = online
    ? `<span class="cms-status-dot online"></span>CMS serveur`
    : `<span class="cms-status-dot offline"></span>CMS local`;
}

function updateCmsBadges() {
  const cmsState = cms.getState();
  setSyncBadge(cms.isOnline());

  document.querySelectorAll(".sign-card").forEach((card) => {
    const id = card.dataset.signId;
    const badge = card.querySelector(".sign-card-cms");
    const e = cmsState[id];
    if (!badge || !e) return;
    badge.className = `sign-card-cms lvl-${e.level}`;
    badge.textContent = `${e.pinned ? "📌" : ""}${e.level}`;
  });

  const roomBadge = document.getElementById("room-cms-badge");
  if (activeRoomId === config.hubId) {
    const totalHits = Object.values(cmsState).reduce((acc, x) => acc + (x?.hits || 0), 0);
    roomBadge.className = "room-badge cms-HUB";
    roomBadge.textContent = `CMS: HUB · ${totalHits} hits cumulés`;
  } else if (cmsState[activeRoomId]) {
    const e = cmsState[activeRoomId];
    roomBadge.className = `room-badge cms-${e.level}`;
    roomBadge.textContent = `CMS: ${config.cmsLabels[e.level]} · hits:${e.hits} · ret:${Math.round(e.retention * 100)}%${e.pinned ? " · 📌" : ""}`;
  }
}

function renderCmsTable() {
  const cmsState = cms.getState();
  const tbody = document.getElementById("cms-table-body");
  tbody.innerHTML = signs
    .map((s) => {
      const e = cmsState[s.id] || cms.defaultEntry(s.id);
      return `
        <tr>
          <td>${esc(s.emoji || s.glyph || "✦")} ${esc(s.name)}</td>
          <td><span class="room-badge cms-${e.level}">${config.cmsLabels[e.level]}</span></td>
          <td class="cms-mono">${e.hits}</td>
          <td class="cms-mono">${Math.round(e.retention * 100)}%</td>
          <td>${e.pinned ? "📌 Épinglé" : "Adaptatif"}</td>
          <td><button type="button" class="btn-transfer-inline" data-pin-sign="${esc(s.id)}">${e.pinned ? "unpin" : "pin"}</button></td>
        </tr>`;
    })
    .join("");
}

function updateTimelineSummary() {
  const d = new Date(`${getTimelineDate()}T12:00:00`);
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const season =
    (m === 12 && day >= 21) || m === 1 || m === 2 || (m === 3 && day < 20)
      ? "Hiver (É1)"
      : (m >= 3 && m < 6) || (m === 6 && day < 21)
        ? "Printemps (É1)"
        : (m >= 6 && m < 9) || (m === 9 && day < 22)
          ? "Été (É1)"
          : "Automne (É1)";
  document.getElementById("timeline-summary").textContent = season;
}

function appendMessage(role, content, meta = "") {
  const feed = document.getElementById("chat-feed");
  const el = document.createElement("div");
  el.className = `msg ${role}`;

  if (role === "system") {
    el.textContent = content;
  } else {
    const { cleanText, summary } =
      role === "assistant"
        ? parseCouncilResponse(content)
        : { cleanText: content, summary: null };

    el.innerHTML = `
      <div class="msg-head">
        <span class="msg-meta">${esc(meta)}</span>
        <button type="button" class="btn-transfer-inline" title="Transférer">⇄ Transférer</button>
      </div>
      <div class="msg-body">${esc(cleanText)}</div>`;

    el.querySelector(".btn-transfer-inline").addEventListener("click", () =>
      openTransferModal(cleanText)
    );

    if (summary) {
      el.appendChild(
        createCouncilCard(summary, {
          onTransferAction: (actionText) => openTransferModal(actionText)
        })
      );
    }
  }

  feed.appendChild(el);
  feed.scrollTop = feed.scrollHeight;
}

function renderHistory() {
  const feed = document.getElementById("chat-feed");
  feed.innerHTML = "";
  const list = histories.get(activeRoomId) || [];
  if (!list.length) {
    if (activeRoomId === config.hubId) {
      appendMessage("system", `Salon Central (Hub) initialisé — endpoint=${config.endpoints.council} | timeline ${getTimelineDate()}`);
    } else {
      const s = signs.find((x) => x.id === activeRoomId);
      const e = cms.getState()[activeRoomId];
      appendMessage("system", `Salon ${s?.name || activeRoomId} initialisé — role=system:${activeRoomId} | CMS ${e ? config.cmsLabels[e.level] : "L1_SESSION"}`);
    }
    return;
  }
  list.forEach((m) => appendMessage(m.role, m.content, m.meta || (m.role === "assistant" ? "✦ Salon Central" : "Vous")));
}

function selectRoom(roomId) {
  const shell = document.getElementById("chat-shell");
  const hubBanner = document.getElementById("hub-banner");
  const input = document.getElementById("chat-input");

  if (roomId === config.hubId || normalize(roomId) === "hub" || normalize(roomId) === "central") {
    activeRoomId = config.hubId;
    shell.dataset.activeElement = "hub";
    document.getElementById("room-avatar").src = "./images/logo.png";
    document.getElementById("room-title").textContent = "✦ Salon Central (Hub)";
    document.getElementById("room-tagline").textContent = "Conseil des 12 signes appliqué à l'axe É1 et à la synthèse globale.";
    document.getElementById("room-role-badge").textContent = `endpoint=${config.endpoints.council}`;
    input.placeholder = "Interroger le Salon Central (Conseil des 12 signes) ou taper /cms, /transfer...";
    hubBanner.classList.add("active");
    hubBanner.setAttribute("aria-selected", "true");
    document.querySelectorAll(".sign-card").forEach((btn) => {
      btn.classList.remove("active");
      btn.setAttribute("aria-selected", "false");
    });
  } else {
    const target = signs.find((s) => normalize(s.id) === normalize(roomId)) || signs[0];
    if (!target) return;
    activeRoomId = target.id;
    shell.dataset.activeElement = normalize(target.element || "hub");
    document.getElementById("room-avatar").src = getSignImage(target.id);
    document.getElementById("room-title").innerHTML = `${esc(target.emoji || target.glyph || "✦")} ${esc(target.name)}`;
    document.getElementById("room-tagline").textContent = target.tagline || target.dates || "";
    document.getElementById("room-role-badge").textContent = `role=system:${target.id}`;
    input.placeholder = `Écrire à ${target.name} ou taper /hub, /cms, /transfer...`;
    hubBanner.classList.remove("active");
    hubBanner.setAttribute("aria-selected", "false");
    document.querySelectorAll(".sign-card").forEach((btn) => {
      const isActive = btn.dataset.signId === target.id;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", isActive ? "true" : "false");
    });
  }
  updateCmsBadges();
  renderHistory();
}

const transferBackdrop = document.getElementById("transfer-modal-backdrop");
function openTransferModal(prefill = "") {
  const lastMsg = [...(histories.get(activeRoomId) || [])].reverse()[0]?.content || "";
  document.getElementById("transfer-message").value = prefill || lastMsg;
  const hubOption = `
    <label class="target-item" style="border-color:rgba(255,209,102,0.45);">
      <input type="checkbox" name="target-sign" value="${config.hubId}" ${activeRoomId === config.hubId ? "disabled" : ""}>
      <span>✦ Salon Central (Hub)</span>
    </label>`;
  const signOptions = signs
    .map(
      (s) => `
    <label class="target-item">
      <input type="checkbox" name="target-sign" value="${esc(s.id)}" ${s.id === activeRoomId ? "disabled" : ""}>
      <span>${esc(s.emoji || s.glyph || "✦")} ${esc(s.name)} <small style="opacity:0.65;">(${cms.getState()[s.id]?.level || "L1"})</small></span>
    </label>`
    )
    .join("");
  document.getElementById("transfer-target-grid").innerHTML = hubOption + signOptions;
  transferBackdrop.hidden = false;
  document.body.classList.add("modal-open");
}

function closeTransferModal() {
  transferBackdrop.hidden = true;
  document.body.classList.remove("modal-open");
}

async function executeTransfer() {
  const msg = document.getElementById("transfer-message").value.trim();
  const mode = document.querySelector('input[name="transfer-mode"]:checked')?.value || "bridge";
  const targets = [...document.querySelectorAll('input[name="target-sign"]:checked')].map((el) => el.value);
  if (!msg || !targets.length) return appendMessage("system", "Sélectionnez au moins 1 destination et un message.");

  closeTransferModal();
  const submitBtn = document.getElementById("transfer-submit-btn");
  submitBtn.disabled = true;

  try {
    const sendToHub = targets.includes(config.hubId);
    const signTargets = targets.filter((t) => t !== config.hubId);

    if (sendToHub) {
      const res = await fetch(config.endpoints.council, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: msg,
          date: getTimelineDate(),
          bridgeFrom: activeRoomId === config.hubId ? null : activeRoomId
        })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const hList = histories.get(config.hubId) || [];
      hList.push({ role: "user", content: msg, meta: `Transféré depuis ${activeRoomId}` });
      hList.push({ role: "assistant", content: data.reply || "", meta: "✦ Salon Central (Hub)" });
      histories.set(config.hubId, hList);
      appendMessage("assistant", data.reply || "", "⇄ Réponse du Salon Central (Hub)");
    }

    if (signTargets.length > 0) {
      if (mode === "bridge" && signTargets.length >= 2) {
        const route = activeRoomId === config.hubId ? signTargets : [activeRoomId, ...signTargets];
        const res = await fetch(config.endpoints.bridge, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ route, message: msg, date: getTimelineDate() })
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        (data.hops || []).forEach((hop) => {
          if (hop.cms) cms.setEntry(hop.to, hop.cms);
          const hList = histories.get(hop.to) || [];
          hList.push({ role: "user", content: msg, meta: `Tunnel depuis ${hop.from}` });
          hList.push({ role: "assistant", content: hop.output, meta: `Relais ${hop.from} → ${hop.to}` });
          histories.set(hop.to, hList);
        });
        updateCmsBadges();
        appendMessage("assistant", data.finalReply || "", `⇄ Tunnel (${route.join(" → ")})`);
      } else {
        for (const tId of signTargets) {
          const hList = histories.get(tId) || [];
          hList.push({ role: "user", content: msg, meta: `Transféré depuis ${activeRoomId}` });
          histories.set(tId, hList);
          const res = await fetch(config.endpoints.chat, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              sign: tId,
              bridgeFrom: activeRoomId === config.hubId ? null : activeRoomId,
              date: getTimelineDate(),
              messages: hList.slice(-12).map(({ role, content }) => ({ role, content }))
            })
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          if (data.cms) cms.setEntry(tId, data.cms);
          hList.push({ role: "assistant", content: data.reply || "" });
          histories.set(tId, hList);
          appendMessage("assistant", data.reply || "", `⇄ Réponse de ${tId}`);
        }
        updateCmsBadges();
      }
    }

    if (targets.length === 1) {
      selectRoom(targets[0]);
    } else {
      appendMessage(
        "system",
        `⇄ Transfert groupé terminé (${targets.length} cibles). Vous restez dans ${activeRoomId === config.hubId ? "le Salon Central" : activeRoomId}.`
      );
    }
  } catch (err) {
    appendMessage("system", `Transfert indisponible (${err.message}). Vérifie que srv.js tourne.`);
  } finally {
    submitBtn.disabled = false;
  }
}

const cmsBackdrop = document.getElementById("cms-modal-backdrop");
const openCmsModal = async () => {
  await cms.fetchState();
  updateCmsBadges();
  renderCmsTable();
  cmsBackdrop.hidden = false;
  document.body.classList.add("modal-open");
};
const closeCmsModal = () => {
  cmsBackdrop.hidden = true;
  document.body.classList.remove("modal-open");
};

const exportBackdrop = document.getElementById("export-modal-backdrop");
function buildHoroscopeModuleCode() {
  const date = getTimelineDate();
  const payload =
    lastHoroscopeJson && lastHoroscopeJson.date === date
      ? lastHoroscopeJson
      : {
          date,
          formattedDate: formatFrenchDate(date),
          signs: Object.fromEntries(
            signs.map((s) => [
              s.id,
              {
                imageUrl: `images/zodiac/${config.signImages[normalize(s.id)] || "Aries.jpeg"}`,
                transit: s.tagline || "",
                love: "Constance et clarté.",
                projects: "Consolidation méthodique.",
                activities: "Marche active.",
                intimacy: "Calme et simplicité."
              }
            ])
          )
        };
  return `// docs/js/horoscope.js — Généré depuis chatrooms.html\nexport const HOROSCOPE_DATE = ${JSON.stringify(date)};\nexport const HOROSCOPE_DATA = ${JSON.stringify(payload, null, 2)};\n`;
}

const openExportModal = () => {
  document.getElementById("export-date-label").textContent = getTimelineDate();
  document.getElementById("export-code").value = buildHoroscopeModuleCode();
  exportBackdrop.hidden = false;
  document.body.classList.add("modal-open");
};
const closeExportModal = () => {
  exportBackdrop.hidden = true;
  document.body.classList.remove("modal-open");
};

async function sendMessage(text) {
  const trimmed = text.trim();
  if (!trimmed) return;

  if (trimmed === "/hub") return selectRoom(config.hubId);
  if (trimmed === "/export") return openExportModal();
  if (trimmed === "/transfer") return openTransferModal();
  if (trimmed === "/cms") return openCmsModal();
  if (trimmed === "/cms pin" && activeRoomId !== config.hubId) {
    await cms.togglePin(activeRoomId);
    updateCmsBadges();
    return renderCmsTable();
  }
  if (trimmed === "/cms consolidate") {
    const { promotedCount, online } = await cms.consolidate();
    updateCmsBadges();
    renderCmsTable();
    return appendMessage("system", `/cms consolidate (${online ? "srv.js" : "local"}) : ${promotedCount} signe(s) promu(s).`);
  }
  if (trimmed.startsWith("/sign ")) return selectRoom(trimmed.slice(6).trim());

  const history = histories.get(activeRoomId) || [];
  history.push({ role: "user", content: trimmed });
  histories.set(activeRoomId, history);
  appendMessage("user", trimmed, "Vous");

  const sendBtn = document.getElementById("send-btn");
  sendBtn.disabled = true;

  try {
    if (activeRoomId === config.hubId) {
      const res = await fetch(config.endpoints.chat, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sign: activeRoomId,
          date: getTimelineDate(),
          messages: history.slice(-12).map(({ role, content }) => ({ role, content }))
        })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const reply = data.reply || "(Réponse vide)";
      history.push({ role: "assistant", content: reply, meta: "✦ Salon Central (Hub)" });
      appendMessage("assistant", reply, "✦ Salon Central (Hub)");
    } else {
      const s = signs.find((x) => x.id === activeRoomId);
      const res = await fetch(config.endpoints.chat, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sign: activeRoomId, date: getTimelineDate(), messages: history.slice(-12) })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.cms) {
        cms.setEntry(activeRoomId, data.cms);
        updateCmsBadges();
      }
      const reply = data.reply || "(Réponse vide)";
      const label = `${s?.emoji || s?.glyph || "✦"} ${s?.name || activeRoomId}`;
      history.push({ role: "assistant", content: reply, meta: label });
      appendMessage("assistant", reply, label);

      const jsonMatch = reply.match(/\{[\s\S]*"signs"\s*:\s*\{[\s\S]*\}\s*\}/);
      if (jsonMatch) {
        try {
          lastHoroscopeJson = JSON.parse(jsonMatch[0]);
        } catch {}
      }
    }
  } catch (err) {
    appendMessage("system", `Serveur indisponible (${err.message}). Vérifie que srv.js tourne avec GROQ_API_KEY.`);
  } finally {
    sendBtn.disabled = false;
  }
}

async function init() {
  config = await loadChatroomsConfig();
  activeRoomId = config.hubId;
  cms = createCmsClient({
    apiBase: config.endpoints.cms,
    storageKey: config.cmsStorageKey,
    getSigns: () => signs
  });

  const dateInput = document.getElementById("timeline-date");
  dateInput.value = getTodayIso();
  updateTimelineSummary();
  dateInput.addEventListener("change", () => {
    updateTimelineSummary();
    appendMessage("system", `Timeline déplacée au ${getTimelineDate()}`);
  });

  try {
    const res = await fetch(config.endpoints.signsKb);
    if (res.ok) {
      const data = await res.json();
      signs = Array.isArray(data) ? data : data.signs || [];
    }
  } catch {
    signs = config.fallbackSigns;
  }
  if (!signs.length) signs = config.fallbackSigns;

  document.getElementById("hub-banner").addEventListener("click", () => selectRoom(config.hubId));
  const grid = document.getElementById("sign-grid");
  grid.innerHTML = signs
    .map(
      (s) => `
    <button type="button" class="sign-card" role="tab" data-sign-id="${esc(s.id)}" style="--card-accent:${config.elementColors[normalize(s.element || "")] || "#ffd166"};">
      <div class="sign-card-media">
        <img src="${esc(getSignImage(s.id))}" alt="${esc(s.name)}" loading="lazy" onerror="this.hidden = true;">
        <span class="sign-card-emoji" aria-hidden="true">${esc(s.emoji || s.glyph || "✦")}</span>
        <span class="sign-card-cms lvl-L1">L1</span>
      </div>
      <span class="sign-card-name">${esc(s.name)}</span>
    </button>`
    )
    .join("");
  grid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-sign-id]");
    if (btn) selectRoom(btn.dataset.signId);
  });

  document.getElementById("open-transfer-btn").addEventListener("click", () => openTransferModal());
  document.getElementById("transfer-modal-close").addEventListener("click", closeTransferModal);
  document.getElementById("transfer-cancel-btn").addEventListener("click", closeTransferModal);
  transferBackdrop.addEventListener("click", (e) => {
    if (e.target === transferBackdrop) closeTransferModal();
  });
  document.getElementById("transfer-select-all").addEventListener("click", () =>
    document.querySelectorAll('input[name="target-sign"]:not(:disabled)').forEach((c) => {
      c.checked = true;
    })
  );
  document.getElementById("transfer-select-none").addEventListener("click", () =>
    document.querySelectorAll('input[name="target-sign"]').forEach((c) => {
      c.checked = false;
    })
  );
  document.getElementById("transfer-submit-btn").addEventListener("click", executeTransfer);

  document.getElementById("open-cms-btn").addEventListener("click", openCmsModal);
  document.getElementById("cms-modal-close").addEventListener("click", closeCmsModal);
  cmsBackdrop.addEventListener("click", (e) => {
    if (e.target === cmsBackdrop) closeCmsModal();
  });
  document.getElementById("cms-refresh-btn").addEventListener("click", async () => {
    await cms.fetchState();
    updateCmsBadges();
    renderCmsTable();
  });
  document.getElementById("cms-consolidate-btn").addEventListener("click", async () => {
    const { promotedCount, online } = await cms.consolidate();
    updateCmsBadges();
    renderCmsTable();
    appendMessage("system", `/cms consolidate (${online ? "srv.js" : "local"}) : ${promotedCount} signe(s) promu(s).`);
  });
  document.getElementById("cms-purge-btn").addEventListener("click", async () => {
    const { purgedIds, online } = await cms.purgeL1();
    purgedIds.forEach((id) => histories.delete(id));
    updateCmsBadges();
    renderCmsTable();
    renderHistory();
    appendMessage("system", `/cms purge (${online ? "srv.js" : "local"}) : ${purgedIds.length} salon(s) L1 non épinglé(s) réinitialisé(s).`);
  });
  document.getElementById("cms-table-body").addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-pin-sign]");
    if (!btn) return;
    await cms.togglePin(btn.dataset.pinSign);
    updateCmsBadges();
    renderCmsTable();
  });

  document.getElementById("open-export-btn").addEventListener("click", openExportModal);
  document.getElementById("export-modal-close").addEventListener("click", closeExportModal);
  exportBackdrop.addEventListener("click", (e) => {
    if (e.target === exportBackdrop) closeExportModal();
  });
  document.getElementById("copy-export-btn").addEventListener("click", async () => {
    await navigator.clipboard.writeText(document.getElementById("export-code").value);
    document.getElementById("copy-export-btn").textContent = "✓ Copié";
    setTimeout(() => {
      document.getElementById("copy-export-btn").textContent = "📋 Copier";
    }, 1600);
  });
  document.getElementById("download-export-btn").addEventListener("click", () => {
    const blob = new Blob([document.getElementById("export-code").value], { type: "text/javascript;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "horoscope.js";
    a.click();
    URL.revokeObjectURL(url);
  });

  document.querySelectorAll(".cmd-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const cmd = chip.dataset.cmd;
      if (cmd === "/hub") return selectRoom(config.hubId);
      if (cmd === "/export") return openExportModal();
      if (cmd === "/transfer") return openTransferModal();
      if (cmd === "/cms") return openCmsModal();
      if (cmd === "/cms pin" || cmd === "/cms consolidate") return sendMessage(cmd);
      const input = document.getElementById("chat-input");
      input.value = cmd;
      input.focus();
    });
  });

  const input = document.getElementById("chat-input");
  document.getElementById("composer").addEventListener("submit", (e) => {
    e.preventDefault();
    const v = input.value;
    input.value = "";
    sendMessage(v);
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const v = input.value;
      input.value = "";
      sendMessage(v);
    }
  });

  await cms.fetchState();
  const params = new URLSearchParams(window.location.search);
  selectRoom(params.get("sign") || config.hubId);
}

init();
