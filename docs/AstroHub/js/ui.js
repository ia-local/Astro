import { CONSTELLATIONS_DATA, ECHELLE_DATA, MOON_ORBIT_DATA, PLANETS_KB } from "./config.js";
import { state } from "./state.js";
import { applyCameraPreset, focusOnWorldPoint, resetCamera, setZoom } from "./camera.js";
import { applyGate, syncQbitUI } from "./qbit.js";
import { getMoonSynodicState } from "./renderer.js";

export function toggleCamInside() {
  state.camInsideBloch = !state.camInsideBloch;
  if (state.camInsideBloch && state.focusConst3D) {
    state.focusConst3D = false;
    document.getElementById("exit-const-3d").hidden = true;
  }
  const btn = document.getElementById("toggle-cam-inside");
  btn.classList.toggle("active", state.camInsideBloch);
  btn.textContent = state.camInsideBloch ? "Extérieur" : "Intérieur";
  document.getElementById("hud-dim").textContent = state.camInsideBloch ? "INTÉRIEUR 360°" : state.dimension;
  document.getElementById("hud-zoom").textContent = state.camInsideBloch
    ? `FOV ${Math.round(state.camFovDeg)}°`
    : `Zoom ${state.targetZoom.toFixed(2)}×`;
  document.getElementById("hud-hint").textContent = state.camInsideBloch
    ? "Caméra au centre (0,0,0) · Glisser pour regarder à 360° · Molette : FOV"
    : "Cliquer une constellation ou planète pour zoomer · Glisser : rotation";
  updateConstellationInspector();
}

export function enterConstellation3D(constId) {
  if (state.camInsideBloch) toggleCamInside();
  if (constId) state.selectedConstId = constId;
  state.focusConst3D = true;
  state.targetPanX = 0;
  state.targetPanY = 0;
  state.targetYaw = -0.35;
  state.targetPitch = 0.25;
  state.velYaw = 0;
  state.velPitch = 0;
  setZoom(1.15);
  document.getElementById("exit-const-3d").hidden = false;
  document.getElementById("hud-dim").textContent = "FOCUS 3D";
  document.getElementById("hud-hint").textContent = "Glisser : tourner la constellation en 3D · Molette : zoom · Échap : retour";
  document.querySelectorAll(".zodiac-chip").forEach((b) => b.classList.toggle("active", b.dataset.constId === state.selectedConstId));
  updateConstellationInspector();
  setActiveTab("constellations");
}

export function exitConstellation3D() {
  state.focusConst3D = false;
  document.getElementById("exit-const-3d").hidden = true;
  document.getElementById("hud-dim").textContent = state.dimension;
  setDimension(state.dimension);
  resetCamera();
}

export function setDimension(dim) {
  state.dimension = dim;
  if (state.camInsideBloch) toggleCamInside();
  if (state.focusConst3D && dim !== "3D") {
    state.focusConst3D = false;
    document.getElementById("exit-const-3d").hidden = true;
  }
  document.querySelectorAll(".dim-btn").forEach((b) => b.classList.toggle("active", b.dataset.dim === dim));
  document.getElementById("hud-dim").textContent = state.focusConst3D ? "FOCUS 3D" : dim;
  const hint = document.getElementById("hud-hint");
  if (dim === "1D") hint.textContent = "Frise linéaire 0°–360° · Shift/Droit : pan · Molette : zoom";
  else if (dim === "2D") hint.textContent = "Cliquer une constellation ou planète pour zoomer · Glisser : pivoter";
  else if (dim === "3D") hint.textContent = "Cliquer une constellation ou planète pour zoomer · Glisser : rotation";
  else hint.textContent = "4D Timeline : rotation (inertie) + sillages orbitaux";
}

export function setActiveTab(tab) {
  state.activeTab = tab;
  document.querySelectorAll(".inspector-tab").forEach((btn) => btn.classList.toggle("active", btn.dataset.tab === tab));
  document.querySelectorAll("[data-tab-panel]").forEach((panel) => { panel.hidden = panel.dataset.tabPanel !== tab; });
}

export function updateScaleInspector() {
  const s = ECHELLE_DATA.scales.find((x) => x.id === state.selectedScaleId) || ECHELLE_DATA.scales[0];
  const badge = document.getElementById("scale-code-badge");
  badge.textContent = s.code; badge.style.color = s.color; badge.style.borderColor = s.color;
  document.getElementById("scale-name").textContent = s.name;
  document.getElementById("scale-ref").textContent = `Référentiel : ${s.referential}`;
  document.getElementById("scale-radius").textContent = s.innerRadius ? `r = ${s.innerRadius}–${s.radius}` : `r = ${s.radius}`;
  document.getElementById("scale-speed").textContent = s.speed;
  document.getElementById("scale-scope").textContent = s.scope;
  document.getElementById("scale-role").textContent = s.role;
  document.getElementById("scale-examples").innerHTML = s.examples
    .map((ex) => `<span class="px-2 py-0.5 rounded-full text-[11px] font-mono-tech bg-white/5 border border-white/15 text-slate-200">${ex}</span>`).join("");
}

export function updateMoonInspector(force = false) {
  const { angle, illumination, phase } = getMoonSynodicState(state.simDays);
  document.getElementById("hud-moon").textContent = `${phase.glyph} ${Math.round(angle)}° · ${illumination.toFixed(0)}%`;
  document.getElementById("moon-angle-badge").textContent = `${Math.round(angle)}°`;
  document.getElementById("moon-illum").textContent = `${illumination.toFixed(1).replace(".", ",")} %`;

  if (!force && state.lastMoonPhaseId === phase.id) return;
  state.lastMoonPhaseId = phase.id;

  const glyphBox = document.getElementById("moon-glyph-box");
  glyphBox.textContent = phase.glyph;
  glyphBox.style.borderColor = phase.color;
  document.getElementById("moon-phase-name").textContent = phase.name;
  document.getElementById("moon-tide").textContent = phase.tideRange;
  document.getElementById("moon-summary").textContent = phase.summary;
  document.querySelectorAll(".moon-phase-btn").forEach((btn) => btn.classList.toggle("active", btn.dataset.phaseId === phase.id));
}

export function renderMoonPhaseGrid() {
  const grid = document.getElementById("moon-phase-grid");
  grid.innerHTML = MOON_ORBIT_DATA.phases
    .map((p) => `<button type="button" class="moon-phase-btn p-2 rounded-xl border border-white/10 bg-slate-900/75 text-center flex flex-col items-center gap-0.5 cursor-pointer" data-phase-id="${p.id}" data-angle="${p.angleStart}" style="--m-color:${p.color};"><span class="text-lg leading-none">${p.glyph}</span><span class="text-[9px] font-mono-tech text-slate-300 leading-tight truncate w-full">${p.angleStart}°</span></button>`)
    .join("");
  grid.querySelectorAll("[data-phase-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.simDays = ((Number(btn.dataset.angle) + 12) / 360) * MOON_ORBIT_DATA.cycleDays;
      document.getElementById("timeline-slider").value = state.simDays.toFixed(1);
      document.getElementById("timeline-value").textContent = `J+${state.simDays.toFixed(1)} / 365`;
      state.playing = false;
      document.getElementById("toggle-play").classList.remove("active");
      document.getElementById("play-label").textContent = "É2 Pause";
      updateMoonInspector(true);
    });
  });
}

export function selectPlanet(planetId) {
  if (state.focusConst3D) exitConstellation3D();
  state.selectedPlanetId = planetId;
  document.querySelectorAll(".planet-chip").forEach((c) => c.classList.toggle("active", c.dataset.planetId === planetId));
  if (planetId === "moon") { updateMoonInspector(true); setActiveTab("moon"); }
  else { updatePlanetInspector(); setActiveTab("planets"); }

  const hb = state.planetHitboxes.find((h) => h.id === planetId);
  if (hb) focusOnWorldPoint(hb.x, hb.y, 0, 2.8, hb.id.toUpperCase());
}

export function renderPlanetStrip() {
  const strip = document.getElementById("planet-strip");
  strip.innerHTML = ECHELLE_DATA.planetScale.bodies
    .map((b) => `<button type="button" class="planet-chip ${b.id === state.selectedPlanetId ? "active" : ""} px-2.5 py-1.5 rounded-xl border border-white/15 bg-slate-900/75 text-xs flex items-center gap-1.5 cursor-pointer" data-planet-id="${b.id}" style="--p-color:${b.color};"><span style="color:${b.color}; font-size:14px;">${b.glyph}</span><span class="font-medium text-slate-200">${b.name}</span></button>`)
    .join("");
  strip.querySelectorAll("[data-planet-id]").forEach((btn) => btn.addEventListener("click", () => selectPlanet(btn.dataset.planetId)));
}

export function updatePlanetInspector() {
  const p = PLANETS_KB.find((x) => x.id === state.selectedPlanetId) || PLANETS_KB[0];
  const meta = ECHELLE_DATA.planetScale.bodies.find((x) => x.id === p.id);
  const color = meta ? meta.color : "#ffd166";
  const glyphBox = document.getElementById("planet-glyph-box");
  glyphBox.textContent = p.glyph; glyphBox.style.color = color; glyphBox.style.borderColor = color;
  document.getElementById("planet-name").textContent = p.name;
  document.getElementById("planet-type").textContent = `${p.type} · Inspecteur Planétaire (É2 — planets.json)`;
  const elBadge = document.getElementById("planet-element-badge");
  elBadge.textContent = p.element; elBadge.style.color = color; elBadge.style.borderColor = color; elBadge.style.background = "rgba(255,255,255,0.06)";
  document.getElementById("planet-cycle").textContent = p.cycle;
  document.getElementById("planet-physical").textContent = p.physical;
  document.getElementById("planet-symbolic").textContent = p.symbolic;
  document.getElementById("planet-keywords").innerHTML = p.keywords.map((kw) => `<span class="px-2 py-0.5 rounded-full text-[11px] font-mono-tech border border-white/15 bg-white/5 text-slate-200">${kw}</span>`).join("");
}

export function renderZodiacChips() {
  const container = document.getElementById("zodiac-chips");
  container.innerHTML = CONSTELLATIONS_DATA.map((c) => `<button type="button" class="zodiac-chip ${c.id === state.selectedConstId ? "active" : ""} px-1.5 py-1.5 rounded-lg border border-white/10 bg-slate-900/70 text-[11px] font-medium text-slate-300 flex items-center justify-center gap-1 cursor-pointer truncate" data-const-id="${c.id}" style="--z-color:${c.color};"><span style="color:${c.color};">${c.emoji}</span><span class="truncate">${c.iau}</span></button>`).join("");
  container.querySelectorAll("[data-const-id]").forEach((btn) => btn.addEventListener("click", () => enterConstellation3D(btn.dataset.constId)));
}

export function updateConstellationInspector() {
  const c = CONSTELLATIONS_DATA.find((x) => x.id === state.selectedConstId) || CONSTELLATIONS_DATA[0];
  document.getElementById("const-emoji").textContent = c.emoji;
  document.getElementById("const-name").textContent = `${c.name} (${c.latin})`;
  document.getElementById("const-meta").textContent = `UAI: ${c.iau} · Élément: ${c.element} · ${c.season}`;
  document.getElementById("const-brightest").textContent = c.brightestStar;
  document.getElementById("const-desc").textContent = c.description;
  document.getElementById("const-myth").textContent = c.mythology;
  document.getElementById("const-dso").innerHTML = c.deepSkyObjects.map((d) => `<span class="px-2 py-0.5 rounded-full text-[11px] font-mono-tech bg-purple-500/10 border border-purple-400/30 text-purple-200">${d.id} · ${d.name}</span>`).join("");
  document.getElementById("toggle-focus-3d-btn").textContent = state.focusConst3D ? "Vue Sphère" : "Focus 3D";

  const svg = document.getElementById("const-svg");
  const pad = 16, size = 180 - pad * 2;
  const px = (x) => pad + x * size, py = (y) => pad + y * size;
  const lines = c.links.map(([a, b]) => {
    const sa = c.stars[a], sb = c.stars[b];
    if (!sa || !sb) return "";
    return `<line x1="${px(sa.x).toFixed(1)}" y1="${py(sa.y).toFixed(1)}" x2="${px(sb.x).toFixed(1)}" y2="${py(sb.y).toFixed(1)}" stroke="${c.color}" stroke-opacity="0.7" stroke-width="1.6" />`;
  }).join("");
  const stars = c.stars.map((s) => `<circle cx="${px(s.x).toFixed(1)}" cy="${py(s.y).toFixed(1)}" r="${Math.max(2, 5.2 - (s.mag || 3) * 0.7).toFixed(1)}" fill="#fff" />`).join("");
  svg.innerHTML = lines + stars;
}

export function bindEvents(canvas, resizeCanvas) {
  window.addEventListener("resize", resizeCanvas);
  document.querySelectorAll(".dim-btn").forEach((btn) => btn.addEventListener("click", () => setDimension(btn.dataset.dim)));
  document.querySelectorAll("[data-preset]").forEach((btn) => btn.addEventListener("click", () => applyCameraPreset(btn.dataset.preset)));
  document.getElementById("toggle-cam-inside").addEventListener("click", toggleCamInside);
  document.getElementById("toggle-freecam").addEventListener("click", (e) => {
    state.freeCam = !state.freeCam;
    e.currentTarget.classList.toggle("active", state.freeCam);
    document.getElementById("hud-hint").textContent = state.freeCam
      ? "Caméra Libre active · Z/Q/S/D : déplacer · +/- : zoom · Glisser : orienter"
      : "Cliquer un élément pour zoomer · Glisser : rotation";
  });
  document.getElementById("exit-const-3d").addEventListener("click", exitConstellation3D);
  document.getElementById("toggle-focus-3d-btn").addEventListener("click", () => {
    if (state.focusConst3D) exitConstellation3D();
    else enterConstellation3D(state.selectedConstId);
  });
  document.getElementById("toggle-autorot").addEventListener("click", (e) => {
    state.autoRotate = !state.autoRotate;
    e.currentTarget.classList.toggle("active", state.autoRotate);
  });

  document.getElementById("zoom-in-btn").addEventListener("click", () => setZoom(state.targetZoom + 0.25));
  document.getElementById("zoom-out-btn").addEventListener("click", () => setZoom(state.targetZoom - 0.25));
  document.getElementById("zoom-reset-btn").addEventListener("click", resetCamera);

  document.getElementById("timeline-slider").addEventListener("input", (e) => {
    state.simDays = Number(e.target.value);
    document.getElementById("timeline-value").textContent = `J+${state.simDays.toFixed(1)} / 365`;
    state.playing = false;
    document.getElementById("toggle-play").classList.remove("active");
    document.getElementById("play-label").textContent = "É2 Pause";
    updateMoonInspector(true);
  });
  document.querySelectorAll(".inspector-tab").forEach((btn) => btn.addEventListener("click", () => setActiveTab(btn.dataset.tab)));
  document.querySelectorAll(".scale-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (state.camInsideBloch) toggleCamInside();
      if (state.focusConst3D) exitConstellation3D();
      document.querySelectorAll(".scale-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const val = btn.dataset.scale;
      if (val === "all") { state.activeScale = "all"; document.getElementById("hud-scale").textContent = "ALL (É1–É5)"; }
      else { state.activeScale = Number(val); state.selectedScaleId = Number(val); document.getElementById("hud-scale").textContent = `É${val}`; updateScaleInspector(); setActiveTab("scales"); }
    });
  });
  document.getElementById("toggle-lines").addEventListener("click", (e) => { state.showLines = !state.showLines; e.currentTarget.classList.toggle("active", state.showLines); });
  document.getElementById("toggle-labels").addEventListener("click", (e) => { state.showLabels = !state.showLabels; e.currentTarget.classList.toggle("active", state.showLabels); });
  document.getElementById("toggle-play").addEventListener("click", (e) => { state.playing = !state.playing; e.currentTarget.classList.toggle("active", state.playing); document.getElementById("play-label").textContent = state.playing ? "É2 Play" : "É2 Pause"; });
  document.getElementById("speed-slider").addEventListener("input", (e) => { state.speedMultiplier = Number(e.target.value); document.getElementById("speed-value").textContent = `${state.speedMultiplier}×`; });
  document.getElementById("theta-slider").addEventListener("input", (e) => { state.thetaDeg = Number(e.target.value); syncQbitUI(); });
  document.getElementById("phi-slider").addEventListener("input", (e) => { state.phiDeg = Number(e.target.value); syncQbitUI(); });
  document.querySelectorAll(".gate-btn").forEach((btn) => btn.addEventListener("click", () => applyGate(btn.dataset.gate)));
  document.querySelectorAll(".nqubit-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.nQubits = Number(btn.dataset.nq);
      document.querySelectorAll(".nqubit-btn").forEach((b) => b.classList.remove("active", "bg-sky-500/25", "text-sky-200"));
      btn.classList.add("active", "bg-sky-500/25", "text-sky-200");
      syncQbitUI();
    });
  });

  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    if (state.camInsideBloch) {
      state.camFovDeg = Math.max(20, Math.min(125, state.camFovDeg + (e.deltaY < 0 ? -4 : 4)));
      document.getElementById("hud-zoom").textContent = `FOV ${Math.round(state.camFovDeg)}°`;
      document.getElementById("zoom-reset-btn").textContent = `${Math.round(state.camFovDeg)}°`;
    } else {
      setZoom(state.targetZoom + (e.deltaY < 0 ? 0.22 : -0.22));
    }
  }, { passive: false });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  canvas.addEventListener("dblclick", resetCamera);

  const startDrag = (x, y, isPan) => {
    state.dragMode = isPan ? "pan" : "rotate";
    state.dragMoved = false;
    state.lastX = x; state.lastY = y;
    state.targetYaw = null; state.targetPitch = null;
    state.velYaw = 0; state.velPitch = 0;
  };
  const moveDrag = (x, y) => {
    if (!state.dragMode) return;
    const dx = x - state.lastX, dy = y - state.lastY;
    if (Math.hypot(dx, dy) > 2) state.dragMoved = true;
    if (state.dragMode === "pan") {
      state.targetPanX += dx; state.targetPanY += dy;
      state.panX = state.targetPanX; state.panY = state.targetPanY;
    } else {
      state.velYaw = dx * 0.008; state.velPitch = dy * 0.008;
      state.camYaw += state.velYaw;
      state.camPitch = Math.max(-1.45, Math.min(1.45, state.camPitch + state.velPitch));
    }
    state.lastX = x; state.lastY = y;
  };
  const endDrag = () => { state.dragMode = null; state.pinchStartDist = null; };

  canvas.addEventListener("mousedown", (e) => {
    const isPan = !state.camInsideBloch && (e.button === 1 || e.button === 2 || e.shiftKey || (state.dimension === "1D" && !state.focusConst3D));
    startDrag(e.clientX, e.clientY, isPan);
  });
  window.addEventListener("mousemove", (e) => moveDrag(e.clientX, e.clientY));
  window.addEventListener("mouseup", endDrag);

  canvas.addEventListener("touchstart", (e) => {
    if (e.touches.length === 1) startDrag(e.touches[0].clientX, e.touches[0].clientY, !state.camInsideBloch && state.dimension === "1D" && !state.focusConst3D);
    else if (e.touches.length === 2) {
      state.dragMode = null;
      state.pinchStartDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      state.pinchStartZoom = state.targetZoom;
    }
  }, { passive: true });
  canvas.addEventListener("touchmove", (e) => {
    if (e.touches.length === 1 && state.dragMode) moveDrag(e.touches[0].clientX, e.touches[0].clientY);
    else if (e.touches.length === 2 && state.pinchStartDist) {
      setZoom(state.pinchStartZoom * (Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY) / state.pinchStartDist));
    }
  }, { passive: true });
  window.addEventListener("touchend", endDrag);

  canvas.addEventListener("click", (e) => {
    if (state.dragMoved || state.focusConst3D || state.camInsideBloch) return;
    const rect = canvas.getBoundingClientRect(), x = e.clientX - rect.left, y = e.clientY - rect.top;
    for (const hb of state.planetHitboxes) {
      if (Math.hypot(x - hb.x, y - hb.y) <= hb.r) { selectPlanet(hb.id); return; }
    }
    for (const cb of state.constHitboxes) {
      if (Math.hypot(x - cb.x, y - cb.y) <= cb.r) { enterConstellation3D(cb.id); return; }
    }
  });

  window.addEventListener("keydown", (e) => {
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;
    const step = 0.08, panStep = 28;
    const key = e.key.toLowerCase();
    if (e.key === "ArrowLeft") { state.velYaw = -step; state.targetYaw = null; }
    else if (e.key === "ArrowRight") { state.velYaw = step; state.targetYaw = null; }
    else if (e.key === "ArrowUp") { state.velPitch = -step; state.targetPitch = null; }
    else if (e.key === "ArrowDown") { state.velPitch = step; state.targetPitch = null; }
    else if (key === "z") { state.targetPanY += panStep; }
    else if (key === "s") { state.targetPanY -= panStep; }
    else if (key === "q") { state.targetPanX += panStep; }
    else if (key === "d") { state.targetPanX -= panStep; }
    else if (e.key === "+" || e.key === "=") { setZoom(state.targetZoom + 0.25); }
    else if (e.key === "-" || e.key === "_") { setZoom(state.targetZoom - 0.25); }
    else if (key === "r") { resetCamera(); }
    else if (e.key === "Escape") {
      if (state.focusConst3D) exitConstellation3D();
      else if (state.camInsideBloch) toggleCamInside();
    }
    else if (e.code === "Space") { e.preventDefault(); document.getElementById("toggle-play").click(); }
  });
}
