import { AYANAMSA_DEG, CONSTELLATIONS_DATA, ECHELLE_DATA, MOON_ORBIT_DATA } from "./config.js";
import { state, viewport } from "./state.js";
import { project3D, projectInsideBloch } from "./camera.js";

export function getMoonSynodicState(days) {
  const cycle = MOON_ORBIT_DATA.cycleDays;
  const angle = ((((days % cycle) + cycle) % cycle) / cycle) * 360;
  const rad = (angle * Math.PI) / 180;
  const illumination = ((1 - Math.cos(rad)) / 2) * 100;
  const phase =
    MOON_ORBIT_DATA.phases.find((p) => angle >= p.angleStart && angle < p.angleEnd) ||
    MOON_ORBIT_DATA.phases[0];
  return { angle, illumination, phase };
}

function drawBlochInsideView(ctx) {
  const { width, height } = viewport;
  ctx.clearRect(0, 0, width, height);

  ctx.save();
  ctx.strokeStyle = "rgba(82, 183, 136, 0.25)";
  ctx.lineWidth = 1;
  for (let lat = -60; lat <= 60; lat += 30) {
    const lr = (lat * Math.PI) / 180;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= 72; i++) {
      const lon = (i / 72) * Math.PI * 2;
      const p = projectInsideBloch(Math.cos(lr) * Math.cos(lon), Math.cos(lr) * Math.sin(lon), Math.sin(lr));
      if (!p) { started = false; continue; }
      if (!started) { ctx.moveTo(p.sx, p.sy); started = true; } else { ctx.lineTo(p.sx, p.sy); }
    }
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
  for (let lonDeg = 0; lonDeg < 360; lonDeg += 30) {
    const lon = (lonDeg * Math.PI) / 180;
    ctx.beginPath();
    let started = false;
    for (let latDeg = -90; latDeg <= 90; latDeg += 5) {
      const lat = (latDeg * Math.PI) / 180;
      const p = projectInsideBloch(Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat));
      if (!p) { started = false; continue; }
      if (!started) { ctx.moveTo(p.sx, p.sy); started = true; } else { ctx.lineTo(p.sx, p.sy); }
    }
    ctx.stroke();
  }
  ctx.restore();

  const poles = [
    { label: "|0⟩", x: 0, y: 0, z: 1, color: "#ffd166" },
    { label: "|1⟩", x: 0, y: 0, z: -1, color: "#38bdf8" },
    { label: "|+⟩", x: 1, y: 0, z: 0, color: "#52b788" },
    { label: "|−⟩", x: -1, y: 0, z: 0, color: "#f4a261" }
  ];
  poles.forEach((pt) => {
    const p = projectInsideBloch(pt.x, pt.y, pt.z);
    if (!p) return;
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(p.sx, p.sy, 5, 0, Math.PI * 2); ctx.fill();
    ctx.font = `700 12px "JetBrains Mono", monospace`;
    ctx.textAlign = "center";
    ctx.fillText(pt.label, p.sx, p.sy - 12);
  });

  const tr = (state.thetaDeg * Math.PI) / 180;
  const pr = (state.phiDeg * Math.PI) / 180;
  const psi = projectInsideBloch(Math.sin(tr) * Math.cos(pr), Math.sin(tr) * Math.sin(pr), Math.cos(tr));
  if (psi) {
    ctx.fillStyle = "#ffd166";
    ctx.beginPath(); ctx.arc(psi.sx, psi.sy, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255, 209, 102, 0.5)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(psi.sx, psi.sy, 18, 0, Math.PI * 2); ctx.stroke();
    ctx.font = `700 11px "JetBrains Mono", monospace`;
    ctx.textAlign = "center";
    ctx.fillText("|ψ⟩", psi.sx, psi.sy + 26);
  }
// === LIGNE D'HORIZON ZODIACAL & AXE TERRE–SOLEIL (Vue 360°) ===
const earthLonRad = ((state.simDays / 365.25) * Math.PI * 2) + 4 * 0.65;
const sunLonRad = earthLonRad + Math.PI;

// Cercle d'horizon écliptique / zodiacal (lat = 0°)
ctx.save();
ctx.strokeStyle = "rgba(255, 209, 102, 0.55)";
ctx.lineWidth = 1.8;
ctx.setLineDash([6, 4]);
ctx.beginPath();
let hStarted = false;
for (let i = 0; i <= 72; i++) {
  const lon = (i / 72) * Math.PI * 2;
  const hp = projectInsideBloch(Math.cos(lon), Math.sin(lon), 0);
  if (!hp) { hStarted = false; continue; }
  if (!hStarted) { ctx.moveTo(hp.sx, hp.sy); hStarted = true; } else { ctx.lineTo(hp.sx, hp.sy); }
}
ctx.stroke();
ctx.setLineDash([]);

// Repères Soleil & Anti-Soleil (Terre) sur l'horizon
const sunPt = projectInsideBloch(Math.cos(sunLonRad), Math.sin(sunLonRad), 0);
if (sunPt) {
  ctx.fillStyle = "#ffd166";
  ctx.beginPath(); ctx.arc(sunPt.sx, sunPt.sy, 7, 0, Math.PI * 2); ctx.fill();
  ctx.font = `700 11px "JetBrains Mono", monospace`;
  ctx.textAlign = "center";
  ctx.fillText("☉ Axe Solaire", sunPt.sx, sunPt.sy - 14);
}
const earthPt = projectInsideBloch(Math.cos(earthLonRad), Math.sin(earthLonRad), 0);
if (earthPt) {
  ctx.fillStyle = "#2a9d8f";
  ctx.beginPath(); ctx.arc(earthPt.sx, earthPt.sy, 7, 0, Math.PI * 2); ctx.fill();
  ctx.font = `700 11px "JetBrains Mono", monospace`;
  ctx.textAlign = "center";
  ctx.fillText("⊕ Axe Terre", earthPt.sx, earthPt.sy - 14);
}
ctx.restore();

  CONSTELLATIONS_DATA.forEach((c, idx) => {
    const centerLon = ((idx * 30 - AYANAMSA_DEG) * Math.PI) / 180;
    const pts = c.stars.map((s) => {
      const lon = centerLon + (s.x - 0.5) * 0.42;
      const lat = (0.5 - s.y) * 0.42;
      return projectInsideBloch(Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat));
    });
    if (state.showLines) {
      ctx.strokeStyle = c.color;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 1.4;
      c.links.forEach(([a, b]) => {
        if (!pts[a] || !pts[b]) return;
        ctx.beginPath(); ctx.moveTo(pts[a].sx, pts[a].sy); ctx.lineTo(pts[b].sx, pts[b].sy); ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }
    pts.forEach((p) => {
      if (!p) return;
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(p.sx, p.sy, 2.5, 0, Math.PI * 2); ctx.fill();
    });
    if (state.showLabels) {
      const lp = projectInsideBloch(Math.cos(0) * Math.cos(centerLon), Math.cos(0) * Math.sin(centerLon), 0.28);
      if (lp) {
        ctx.fillStyle = c.color;
        ctx.font = `700 12px "Inter", sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(`${c.emoji} ${c.iau}`, lp.sx, lp.sy);
      }
    }
  });

  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 8, height / 2); ctx.lineTo(width / 2 + 8, height / 2);
  ctx.moveTo(width / 2, height / 2 - 8); ctx.lineTo(width / 2, height / 2 + 8);
  ctx.stroke();
}

function drawConstellation3DFocus(ctx) {
  const { width, height } = viewport;
  ctx.clearRect(0, 0, width, height);
  const c = CONSTELLATIONS_DATA.find((x) => x.id === state.selectedConstId) || CONSTELLATIONS_DATA[0];
  const radius = Math.min(width, height) * 0.36 * state.zoom;

  ctx.save();
  for (let m = 0; m < 3; m++) {
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const ang = (i / 64) * Math.PI * 2;
      const pt = m === 0
        ? project3D(Math.cos(ang), Math.sin(ang), 0, radius)
        : m === 1
        ? project3D(Math.cos(ang), 0, Math.sin(ang), radius)
        : project3D(0, Math.cos(ang), Math.sin(ang), radius);
      if (i === 0) ctx.moveTo(pt.sx, pt.sy); else ctx.lineTo(pt.sx, pt.sy);
    }
    ctx.strokeStyle = m === 0 ? `${c.color}55` : "rgba(148,163,184,0.14)";
    ctx.lineWidth = m === 0 ? 1.3 : 0.8;
    ctx.stroke();
  }
  ctx.restore();

  const projected = c.stars.map((s) => {
    const x = (s.x - 0.5) * 1.9;
    const y = (0.5 - s.y) * 1.9;
    const z = (s.mag - 2.6) * 0.28;
    return { ...s, ...project3D(x, y, z, radius) };
  });

  if (state.showLines) {
    ctx.save();
    ctx.lineWidth = 2;
    c.links.forEach(([a, b]) => {
      const pa = projected[a], pb = projected[b];
      if (!pa || !pb) return;
      const grad = ctx.createLinearGradient(pa.sx, pa.sy, pb.sx, pb.sy);
      grad.addColorStop(0, c.color);
      grad.addColorStop(1, "rgba(255,255,255,0.65)");
      ctx.strokeStyle = grad;
      ctx.globalAlpha = 0.78;
      ctx.beginPath(); ctx.moveTo(pa.sx, pa.sy); ctx.lineTo(pb.sx, pb.sy); ctx.stroke();
    });
    ctx.restore();
  }

  [...projected].sort((a, b) => a.depth - b.depth).forEach((p) => {
    const baseR = Math.max(3, 8.5 - (p.mag || 3) * 1.15) * Math.min(state.zoom, 1.4);
    const perspScale = Math.max(0.6, Math.min(1.5, 1 + p.depth * 0.25));
    const r = baseR * perspScale;

    const glow = ctx.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, r * 3.2);
    glow.addColorStop(0, "#ffffff");
    glow.addColorStop(0.28, c.color);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(p.sx, p.sy, r * 3.2, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(p.sx, p.sy, r * 0.75, 0, Math.PI * 2); ctx.fill();

    if (state.showLabels) {
      ctx.fillStyle = "rgba(241,245,249,0.92)";
      ctx.font = `600 ${Math.max(10, Math.round(11 * perspScale))}px "JetBrains Mono", monospace`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(p.name, p.sx + r + 5, p.sy);
    }
  });

  ctx.save();
  ctx.fillStyle = c.color;
  ctx.font = `700 18px "Inter", sans-serif`;
  ctx.textAlign = "left";
  ctx.fillText(`${c.emoji} ${c.name} (${c.latin})`, 18, height - 42);
  ctx.fillStyle = "rgba(148,163,184,0.85)";
  ctx.font = `500 11px "JetBrains Mono", monospace`;
  ctx.fillText(`Vue 3D isolée · ${c.stars.length} étoiles · Relief Z par magnitude`, 18, height - 24);
  ctx.restore();
}

function draw1DView(ctx) {
  const { width, height, cx, cy } = viewport;
  ctx.clearRect(0, 0, width, height);
  const padX = Math.max(26, width * 0.06);
  const usableW = Math.min(width - padX * 2, (width - padX * 2) * state.zoom);
  const startX = cx - usableW / 2, axisY = cy;
  const { phase: moonPhase } = getMoonSynodicState(state.simDays);

  ctx.save();
  ctx.strokeStyle = "rgba(255,209,102,0.55)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(startX, axisY); ctx.lineTo(startX + usableW, axisY); ctx.stroke();

  state.constHitboxes = [];
  CONSTELLATIONS_DATA.forEach((c, idx) => {
    const x0 = startX + (idx / 12) * usableW, xMid = startX + ((idx + 0.5) / 12) * usableW;
    const isSel = c.id === state.selectedConstId;
    state.constHitboxes.push({ id: c.id, x: xMid, y: axisY - 26, r: 18 });
    ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x0, axisY - 56); ctx.lineTo(x0, axisY + 56); ctx.stroke();
    if (state.showLabels) {
      ctx.fillStyle = isSel ? c.color : "#cbd5e1";
      ctx.font = `${isSel ? 700 : 500} 13px "Inter", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(c.emoji, xMid, axisY - 26);
      ctx.fillStyle = "rgba(148,163,184,0.85)";
      ctx.font = `500 9px "JetBrains Mono", monospace`;
      ctx.fillText(`${idx * 30}°`, x0, axisY + 72);
    }
  });

  const gcX = startX + (ECHELLE_DATA.meta.galacticCenterLon / 360) * usableW;
  ctx.strokeStyle = "#90e0ef"; ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(gcX, axisY - 90); ctx.lineTo(gcX, axisY + 90); ctx.stroke();
  ctx.setLineDash([]);
  if (state.showLabels) {
    ctx.fillStyle = "#90e0ef";
    ctx.font = `700 10px "JetBrains Mono", monospace`;
    ctx.textAlign = "center";
    ctx.fillText("GC 266°", gcX, axisY - 98);
  }

  state.planetHitboxes = [];
  ECHELLE_DATA.planetScale.bodies.forEach((b, i) => {
    const lon = ((((state.simDays / b.cycleDays) * 360) + b.order * 31.5) % 360 + 360) % 360;
    const px = startX + (lon / 360) * usableW;
    const py = axisY + (i % 2 === 0 ? 1 : -1) * (16 + (i % 4) * 14);
    const isSel = b.id === state.selectedPlanetId;
    state.planetHitboxes.push({ id: b.id, x: px, y: py, r: 15 });
    ctx.strokeStyle = b.color; ctx.globalAlpha = 0.45;
    ctx.beginPath(); ctx.moveTo(px, axisY); ctx.lineTo(px, py); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(px, py, isSel ? 12 : 10, 0, Math.PI * 2);
    ctx.fillStyle = "#0b1120"; ctx.fill();
    ctx.strokeStyle = b.color; ctx.lineWidth = isSel ? 2.4 : 1.4; ctx.stroke();
    ctx.fillStyle = b.color; ctx.font = `700 12px "Inter", sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(b.id === "moon" ? moonPhase.glyph : b.glyph, px, py + 0.5);
  });
  ctx.restore();
}

export function drawFrame(ctx) {
  if (state.camInsideBloch) { drawBlochInsideView(ctx); return; }
  if (state.focusConst3D) { drawConstellation3DFocus(ctx); return; }
  if (state.dimension === "1D") { draw1DView(ctx); return; }

  const { width, height, cx, cy, unitScale } = viewport;
  ctx.clearRect(0, 0, width, height);

  const focus = state.activeScale;
  const alphaFor = (id) => (focus === "all" || focus === id ? 1 : 0.16);
  const is4D = state.dimension === "4D", is2D = state.dimension === "2D";
  const wheelRot = is2D ? state.camYaw : 0;
  const { angle: moonSynodicDeg, phase: moonPhase } = getMoonSynodicState(state.simDays);

  ECHELLE_DATA.scales.forEach((sc) => {
    const r = sc.radius * unitScale, a = alphaFor(sc.id);
    ctx.save(); ctx.globalAlpha = a;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = sc.color; ctx.lineWidth = focus === sc.id ? 2.4 : 1.2;
    if (sc.id === 5 || sc.id === 4) ctx.setLineDash([5, 5]);
    ctx.stroke(); ctx.setLineDash([]);
    if (sc.innerRadius) {
      ctx.beginPath(); ctx.arc(cx, cy, sc.innerRadius * unitScale, 0, Math.PI * 2);
      ctx.strokeStyle = sc.color; ctx.globalAlpha = a * 0.45; ctx.lineWidth = 1; ctx.stroke();
    }
    if (state.showLabels) {
      ctx.globalAlpha = a * 0.9; ctx.fillStyle = sc.color;
      ctx.font = `700 ${Math.max(9, Math.round(10 * Math.min(unitScale, 1.4)))}px "JetBrains Mono", monospace`;
      ctx.textAlign = "left"; ctx.fillText(sc.code, cx + 6, cy - r + 12);
    }
    ctx.restore();
  });

  const vRad = -Math.PI / 2 + wheelRot;
  ctx.save(); ctx.globalAlpha = alphaFor(1) * 0.85;
  ctx.strokeStyle = "#52b788"; ctx.lineWidth = 1.1; ctx.setLineDash([3, 3]);
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(vRad) * 218 * unitScale, cy + Math.sin(vRad) * 218 * unitScale); ctx.stroke();
  ctx.setLineDash([]);
  if (state.showLabels) {
    ctx.fillStyle = "#52b788"; ctx.font = `700 9px "JetBrains Mono", monospace`; ctx.textAlign = "center";
    ctx.fillText("0°γ Vernal", cx + Math.cos(vRad) * 228 * unitScale, cy + Math.sin(vRad) * 228 * unitScale - 6);
  }
  ctx.restore();

  const gcRad = ((ECHELLE_DATA.meta.galacticCenterLon - 90) * Math.PI) / 180 + wheelRot;
  const gcR = 274 * unitScale;
  ctx.save(); ctx.globalAlpha = alphaFor(4) * 0.85;
  ctx.strokeStyle = "#90e0ef"; ctx.lineWidth = 1.3; ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(gcRad) * gcR, cy + Math.sin(gcRad) * gcR); ctx.stroke();
  ctx.setLineDash([]);
  if (state.showLabels) {
    ctx.fillStyle = "#90e0ef"; ctx.font = `700 10px "JetBrains Mono", monospace`; ctx.textAlign = "center";
    ctx.fillText("GC 266°", cx + Math.cos(gcRad) * (gcR + 12), cy + Math.sin(gcRad) * (gcR + 12));
  }
  ctx.restore();

  const midR = ((176 + 218) / 2) * unitScale;
  state.constHitboxes = [];
  CONSTELLATIONS_DATA.forEach((c, idx) => {
    const baseAngle = ((idx * 30 - AYANAMSA_DEG) - 90) * (Math.PI / 180) + wheelRot;
    const isSel = c.id === state.selectedConstId;
    ctx.save(); ctx.globalAlpha = alphaFor(3) * (isSel ? 1 : 0.72);
    const sepA = baseAngle - Math.PI / 12;
    ctx.strokeStyle = "rgba(255,255,255,0.08)"; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(sepA) * 176 * unitScale, cy + Math.sin(sepA) * 176 * unitScale);
    ctx.lineTo(cx + Math.cos(sepA) * 218 * unitScale, cy + Math.sin(sepA) * 218 * unitScale);
    ctx.stroke();

    const span = 34 * unitScale, ax = cx + Math.cos(baseAngle) * midR, ay = cy + Math.sin(baseAngle) * midR;
    state.constHitboxes.push({ id: c.id, x: ax, y: ay, r: Math.max(18, 22 * unitScale) });

    const pts = c.stars.map((s) => ({ x: ax + (s.x - 0.5) * span, y: ay + (s.y - 0.5) * span, mag: s.mag || 3 }));
    if (state.showLines) {
      ctx.strokeStyle = isSel ? c.color : "rgba(199,125,255,0.55)";
      ctx.lineWidth = isSel ? 1.5 : 0.9;
      c.links.forEach(([a, b]) => {
        if (!pts[a] || !pts[b]) return;
        ctx.beginPath(); ctx.moveTo(pts[a].x, pts[a].y); ctx.lineTo(pts[b].x, pts[b].y); ctx.stroke();
      });
    }
    pts.forEach((p) => {
      ctx.fillStyle = isSel ? "#fff" : "#e2e8f0";
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, (isSel ? 2.1 : 1.4) * (1.2 - p.mag * 0.1)), 0, Math.PI * 2); ctx.fill();
    });
    if (state.showLabels) {
      const lx = cx + Math.cos(baseAngle) * (234 * unitScale), ly = cy + Math.sin(baseAngle) * (234 * unitScale);
      state.constHitboxes.push({ id: c.id, x: lx, y: ly, r: 16 });
      ctx.fillStyle = isSel ? c.color : "#cbd5e1";
      ctx.font = `${isSel ? 700 : 500} ${Math.max(10, Math.round(12 * Math.min(unitScale, 1.4)))}px "Inter", sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(c.emoji, lx, ly);
    }
    ctx.restore();
  });

  const basePR = ECHELLE_DATA.planetScale.orbitRadius * unitScale;
  state.planetHitboxes = [];
  let earthPos = { x: cx, y: cy };

  ECHELLE_DATA.planetScale.bodies.forEach((b) => {
    if (b.id === "moon") return;
    const rOrbit = basePR * (b.orbitFactor || 0);
    if (rOrbit > 0) {
      ctx.save(); ctx.globalAlpha = alphaFor(2) * 0.18;
      ctx.beginPath(); ctx.arc(cx, cy, rOrbit, 0, Math.PI * 2);
      ctx.strokeStyle = b.color; ctx.lineWidth = 0.8; ctx.stroke();
      ctx.restore();
    }
    const angle = ((state.simDays / b.cycleDays) * Math.PI * 2) - Math.PI / 2 + b.order * 0.65 + wheelRot;
    const px = b.orbitFactor === 0 ? cx : cx + Math.cos(angle) * rOrbit;
    const py = b.orbitFactor === 0 ? cy : cy + Math.sin(angle) * rOrbit;
    if (b.id === "earth") earthPos = { x: px, y: py };

    const isSel = b.id === state.selectedPlanetId;
    state.planetHitboxes.push({ id: b.id, x: px, y: py, r: Math.max(13, 14 * Math.min(unitScale, 1.25)) });

    ctx.save(); ctx.globalAlpha = alphaFor(2);
    if (is4D && rOrbit > 0) {
      for (let s = 1; s <= 12; s++) {
        const pa = (((state.simDays - s * 2.2) / b.cycleDays) * Math.PI * 2) - Math.PI / 2 + b.order * 0.65 + wheelRot;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(pa) * rOrbit, cy + Math.sin(pa) * rOrbit, Math.max(1, (1 - s / 12) * 4), 0, Math.PI * 2);
        ctx.fillStyle = b.color; ctx.globalAlpha = alphaFor(2) * (1 - s / 12) * 0.5; ctx.fill();
      }
      ctx.globalAlpha = alphaFor(2);
    }
    if (isSel) {
      ctx.beginPath(); ctx.arc(px, py, 13 * Math.min(unitScale, 1.2) + 3, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,209,102,0.16)"; ctx.fill();
      ctx.strokeStyle = b.color; ctx.lineWidth = 1.6; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(px, py, Math.max(8, 9.5 * Math.min(unitScale, 1.2)), 0, Math.PI * 2);
    ctx.fillStyle = "#0b1120"; ctx.fill();
    ctx.strokeStyle = b.color; ctx.lineWidth = isSel ? 2 : 1.2; ctx.stroke();
    ctx.fillStyle = b.color;
    ctx.font = `700 ${Math.max(10, Math.round(11.5 * Math.min(unitScale, 1.2)))}px "Inter", sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(b.glyph, px, py + 0.5);
    ctx.restore();
  });
// === AXE TERRE–SOLEIL & LIGNE D'HORIZON ZODIACAL (É2 -> É3) ===
const sunToEarthAngle = Math.atan2(earthPos.y - cy, earthPos.x - cx);
const horizonR = 232 * unitScale; // Atteint le bord externe de l'anneau zodiacal É3

const xEarthSide = cx + Math.cos(sunToEarthAngle) * horizonR;
const yEarthSide = cy + Math.sin(sunToEarthAngle) * horizonR;
const xSunSide = cx - Math.cos(sunToEarthAngle) * horizonR;
const ySunSide = cy - Math.sin(sunToEarthAngle) * horizonR;

ctx.save();
ctx.globalAlpha = focus === "all" || focus === 1 || focus === 2 || focus === 3 ? 0.92 : 0.18;

// Ligne d'horizon zodiacal (axe continu traversant Soleil -> Terre -> Zodiaque)
const axisGrad = ctx.createLinearGradient(xSunSide, ySunSide, xEarthSide, yEarthSide);
axisGrad.addColorStop(0, "rgba(255, 209, 102, 0.9)");   // Côté Soleil (Or)
axisGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.35)"); // Centre
axisGrad.addColorStop(1, "rgba(42, 157, 143, 0.95)");    // Côté Terre (Teal)

ctx.strokeStyle = axisGrad;
ctx.lineWidth = 1.6;
ctx.setLineDash([6, 4]);
ctx.beginPath();
ctx.moveTo(xSunSide, ySunSide);
ctx.lineTo(xEarthSide, yEarthSide);
ctx.stroke();
ctx.setLineDash([]);

// Marqueurs d'horizon sur l'anneau É3
ctx.fillStyle = "#2a9d8f";
ctx.beginPath();
ctx.arc(xEarthSide, yEarthSide, 4, 0, Math.PI * 2);
ctx.fill();

ctx.fillStyle = "#ffd166";
ctx.beginPath();
ctx.arc(xSunSide, ySunSide, 4, 0, Math.PI * 2);
ctx.fill();

// Étiquettes de la ligne d'horizon zodiacal
if (state.showLabels) {
  ctx.font = `700 9px "JetBrains Mono", monospace`;
  ctx.textAlign = "center";
  ctx.fillStyle = "#2a9d8f";
  ctx.fillText("⊕ Axe Terre–Horizon", xEarthSide, yEarthSide - 9);
  ctx.fillStyle = "#ffd166";
  ctx.fillText("☉ Axe Solaire", xSunSide, ySunSide + 14);
}
ctx.restore();

  const moonOrbitR = Math.max(19, MOON_ORBIT_DATA.orbitRadiusUnit * unitScale);
  const moonRad = ((moonSynodicDeg - 90) * Math.PI) / 180 + wheelRot;
  const mx = earthPos.x + Math.cos(moonRad) * moonOrbitR, my = earthPos.y + Math.sin(moonRad) * moonOrbitR;
  state.planetHitboxes.push({ id: "moon", x: mx, y: my, r: 13 });
  ctx.save(); ctx.globalAlpha = focus === "all" || focus === 1 || focus === 2 ? 0.95 : 0.2;
  ctx.beginPath(); ctx.arc(earthPos.x, earthPos.y, moonOrbitR, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(144,224,239,0.55)"; ctx.lineWidth = 1.1; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(mx, my, 8.5, 0, Math.PI * 2);
  ctx.fillStyle = "#0b1120"; ctx.fill();
  ctx.strokeStyle = state.selectedPlanetId === "moon" ? "#ffd166" : moonPhase.color; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.font = `10px "Inter", sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(moonPhase.glyph, mx, my + 0.5);
  ctx.restore();

  const blochR = ECHELLE_DATA.meta.coreRadius * unitScale * 0.92;
  ctx.save(); ctx.globalAlpha = alphaFor(1) * 0.9;
  if (is2D) {
    ctx.beginPath(); ctx.arc(cx, cy, blochR, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(82,183,136,0.55)"; ctx.lineWidth = 1.3; ctx.stroke();
  } else {
    for (let m = 0; m < 3; m++) {
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const ang = (i / 48) * Math.PI * 2;
        const pt = m === 0 ? project3D(Math.cos(ang), Math.sin(ang), 0, blochR) : m === 1 ? project3D(Math.cos(ang), 0, Math.sin(ang), blochR) : project3D(0, Math.cos(ang), Math.sin(ang), blochR);
        if (i === 0) ctx.moveTo(pt.sx, pt.sy); else ctx.lineTo(pt.sx, pt.sy);
      }
      ctx.strokeStyle = m === 0 ? "rgba(82,183,136,0.55)" : "rgba(148,163,184,0.22)";
      ctx.lineWidth = m === 0 ? 1.4 : 0.85; ctx.stroke();
    }
    const p0 = project3D(0, 0, 1, blochR);
    const p1 = project3D(0, 0, -1, blochR);
    ctx.strokeStyle = "rgba(255,255,255,0.25)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(p0.sx, p0.sy); ctx.lineTo(p1.sx, p1.sy); ctx.stroke();
    if (state.showLabels) {
      ctx.fillStyle = "#cbd5e1"; ctx.font = `700 9px "JetBrains Mono", monospace`; ctx.textAlign = "center";
      ctx.fillText("|0⟩", p0.sx, p0.sy - 6);
      ctx.fillText("|1⟩", p1.sx, p1.sy + 11);
    }

    const tr = (state.thetaDeg * Math.PI) / 180;
    const pr = ((is4D ? state.phiDeg + state.simDays * 1.4 : state.phiDeg) * Math.PI) / 180;
    const pv = project3D(Math.sin(tr) * Math.cos(pr), Math.sin(tr) * Math.sin(pr), Math.cos(tr), blochR);
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(pv.sx, pv.sy); ctx.stroke();
    ctx.beginPath(); ctx.arc(pv.sx, pv.sy, 4.8, 0, Math.PI * 2); ctx.fillStyle = "#ffd166"; ctx.fill();
  }
  ctx.restore();
}
