import { state, viewport } from "./state.js";
import { updateCameraPhysics, updateScaleGeometry } from "./camera.js";
import { drawFrame } from "./renderer.js";
import {
  bindEvents,
  renderMoonPhaseGrid,
  renderPlanetStrip,
  renderZodiacChips,
  setDimension,
  updateConstellationInspector,
  updateMoonInspector,
  updatePlanetInspector,
  updateScaleInspector
} from "./ui.js";
import { syncQbitUI } from "./qbit.js";
import { setZoom } from "./camera.js";

const canvas = document.getElementById("bloch-canvas");
const ctx = canvas.getContext("2d");

export function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  viewport.width = Math.max(260, rect.width);
  viewport.height = Math.max(260, rect.height);
  canvas.width = Math.round(viewport.width * dpr);
  canvas.height = Math.round(viewport.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  updateScaleGeometry();
}

function animate(now) {
  const dt = Math.min(0.05, (now - state.lastFrameTime) / 1000 || 0);
  state.lastFrameTime = now;
  if (state.playing) {
    state.simDays += dt * state.speedMultiplier * 0.65;
    const modDay = ((state.simDays % 365) + 365) % 365;
    document.getElementById("timeline-slider").value = modDay.toFixed(1);
    document.getElementById("timeline-value").textContent = `J+${modDay.toFixed(1)} / 365`;
  }
  updateCameraPhysics(dt);
  updateMoonInspector();
  drawFrame(ctx);
  requestAnimationFrame(animate);
}

window.addEventListener("load", () => {
  if (window.lucide && typeof window.lucide.createIcons === "function") {
    window.lucide.createIcons();
  }
  renderPlanetStrip();
  renderZodiacChips();
  renderMoonPhaseGrid();
  updateScaleInspector();
  updateMoonInspector(true);
  updatePlanetInspector();
  updateConstellationInspector();
  syncQbitUI();
  setDimension("3D");
  setZoom(1.0);
  bindEvents(canvas, resizeCanvas);
  resizeCanvas();
  state.lastFrameTime = performance.now();
  requestAnimationFrame(animate);
});
