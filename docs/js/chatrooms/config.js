// docs/js/chatrooms/config.js
export const esc = (s = "") =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export const normalize = (s = "") =>
  String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

export const getTodayIso = () => new Date().toISOString().slice(0, 10);

export function formatFrenchDate(iso) {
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

export async function loadChatroomsConfig() {
  const res = await fetch("./data/chatrooms-config.json");
  if (!res.ok) {
    throw new Error(`Impossible de charger chatrooms-config.json (HTTP ${res.status})`);
  }
  return res.json();
}
