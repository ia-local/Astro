// docs/js/chatrooms/cms.js
import { normalize } from "./config.js";

export function createCmsClient({ apiBase, storageKey, getSigns }) {
  let state = {};
  let online = false;

  const defaultEntry = (signId) => {
    const s = getSigns().find((x) => x.id === signId);
    const el = normalize(s?.element || "");
    return {
      id: signId,
      level: signId === "vierge" || signId === "capricorne" || signId === "taureau" ? "L2" : "L1",
      hits: 0,
      retention: el === "terre" ? 0.85 : el === "eau" ? 0.72 : 0.6,
      pinned: false,
      lastTs: null
    };
  };

  const ensureAll = () => {
    for (const s of getSigns()) {
      if (!state[s.id]) state[s.id] = defaultEntry(s.id);
    }
  };

  const saveLocal = () => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {}
  };

  async function fetchState() {
    try {
      const res = await fetch(apiBase);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      state = data.state || {};
      ensureAll();
      saveLocal();
      online = true;
    } catch {
      try {
        const raw = localStorage.getItem(storageKey);
        state = raw ? JSON.parse(raw) : {};
      } catch {
        state = {};
      }
      ensureAll();
      online = false;
    }
    return { state, online };
  }

  async function togglePin(signId) {
    try {
      const res = await fetch(`${apiBase}/pin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sign: signId })
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      if (data.entry) state[signId] = data.entry;
      online = true;
    } catch {
      const entry = state[signId] || defaultEntry(signId);
      entry.pinned = !entry.pinned;
      if (entry.pinned) entry.retention = Math.max(entry.retention, 0.95);
      state[signId] = entry;
      online = false;
    }
    saveLocal();
    return { state, online };
  }

  async function consolidate() {
    let promotedCount = 0;
    try {
      const res = await fetch(`${apiBase}/consolidate`, { method: "POST" });
      if (!res.ok) throw new Error();
      const data = await res.json();
      state = data.state || state;
      promotedCount = data.promotedCount || 0;
      online = true;
    } catch {
      for (const s of getSigns()) {
        const e = state[s.id];
        if (!e) continue;
        if (e.level === "L1" && (e.hits >= 2 || e.pinned || e.retention >= 0.78)) {
          e.level = "L2";
          promotedCount++;
        } else if (e.level === "L2" && (e.hits >= 6 || e.pinned || e.retention >= 0.92)) {
          e.level = "L3";
          promotedCount++;
        }
      }
      online = false;
    }
    saveLocal();
    return { promotedCount, state, online };
  }

  async function purgeL1() {
    const purgedIds = [];
    try {
      const res = await fetch(`${apiBase}/purge`, { method: "POST" });
      if (!res.ok) throw new Error();
      const data = await res.json();
      if (Array.isArray(data.purged)) purgedIds.push(...data.purged);
      await fetchState();
    } catch {
      for (const s of getSigns()) {
        const e = state[s.id];
        if (e && e.level === "L1" && !e.pinned) {
          e.hits = 0;
          e.retention = 0.5;
          purgedIds.push(s.id);
        }
      }
      saveLocal();
      online = false;
    }
    return { purgedIds, state, online };
  }

  function setEntry(signId, entry) {
    if (!signId || !entry) return;
    state[signId] = entry;
    saveLocal();
  }

  return {
    getState: () => state,
    isOnline: () => online,
    defaultEntry,
    fetchState,
    togglePin,
    consolidate,
    purgeL1,
    setEntry
  };
}
