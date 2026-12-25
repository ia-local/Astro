import { ECHELLE_DATA } from "./config.js";
import { state, viewport } from "./state.js";

export function updateScaleGeometry() {
  viewport.unitScale = (Math.min(viewport.width, viewport.height) / ECHELLE_DATA.meta.viewBoxSize) * state.zoom;
  viewport.cx = viewport.width / 2 + state.panX;
  viewport.cy = viewport.height / 2 + state.panY;
}

export function setZoom(nextZoom) {
  if (state.camInsideBloch) {
    const delta = nextZoom - state.targetZoom;
    state.camFovDeg = Math.max(20, Math.min(125, state.camFovDeg - delta * 24));
    document.getElementById("hud-zoom").textContent = `FOV ${Math.round(state.camFovDeg)}°`;
    document.getElementById("zoom-reset-btn").textContent = `${Math.round(state.camFovDeg)}°`;
    return;
  }
  state.targetZoom = Math.max(0.35, Math.min(8.0, Number(nextZoom.toFixed(2))));
  document.getElementById("hud-zoom").textContent = `Zoom ${state.targetZoom.toFixed(2)}×`;
  document.getElementById("zoom-reset-btn").textContent = `${Math.round(state.targetZoom * 100)}%`;
}

export function focusOnWorldPoint(wx, wy, wz = 0, zoomLevel = 2.8, label = "") {
  state.targetPanX = -(wx - viewport.cx) * 0.55;
  state.targetPanY = -(wy - viewport.cy) * 0.55;
  if (state.camInsideBloch) {
    state.targetYaw = Math.atan2(wx, wy);
    state.targetPitch = Math.asin(Math.max(-1, Math.min(1, wz)));
    state.camFovDeg = Math.max(25, Math.min(90, 90 / zoomLevel));
    document.getElementById("hud-zoom").textContent = `FOV ${Math.round(state.camFovDeg)}°`;
  } else {
    setZoom(Math.min(8.0, zoomLevel));
  }
  state.focusedLabel = label;
  if (label) {
    document.getElementById("hud-hint").textContent = `Focus : ${label} · Glisser : tourner · ZQSD : déplacer · R : reset`;
  }
}

export function resetCamera() {
  state.targetYaw = state.focusConst3D ? -0.35 : -0.58;
  state.targetPitch = state.focusConst3D ? 0.25 : 0.42;
  state.velYaw = 0;
  state.velPitch = 0;
  state.targetPanX = 0;
  state.targetPanY = 0;
  state.focusedLabel = null;
  if (state.camInsideBloch) {
    state.camFovDeg = 75;
    document.getElementById("hud-zoom").textContent = "FOV 75°";
    document.getElementById("zoom-reset-btn").textContent = "75°";
  } else {
    setZoom(state.focusConst3D ? 1.15 : 1.0);
  }
}

export function applyCameraPreset(preset) {
  state.velYaw = 0;
  state.velPitch = 0;
  state.targetPanX = 0;
  state.targetPanY = 0;
  if (preset === "face") { state.targetYaw = 0; state.targetPitch = 0; }
  else if (preset === "pole") { state.targetYaw = 0; state.targetPitch = 1.42; }
  else if (preset === "ecliptic") { state.targetYaw = -0.58; state.targetPitch = 0.42; }
}

export function updateCameraPhysics(dt) {
  const lerp = Math.min(1, dt * 10);
  state.zoom += (state.targetZoom - state.zoom) * lerp;
  state.panX += (state.targetPanX - state.panX) * lerp;
  state.panY += (state.targetPanY - state.panY) * lerp;

  if (state.targetYaw !== null && state.targetPitch !== null) {
    state.camYaw += (state.targetYaw - state.camYaw) * lerp;
    state.camPitch += (state.targetPitch - state.camPitch) * lerp;
    if (Math.abs(state.targetYaw - state.camYaw) < 0.002 && Math.abs(state.targetPitch - state.camPitch) < 0.002) {
      state.camYaw = state.targetYaw;
      state.camPitch = state.targetPitch;
      state.targetYaw = null;
      state.targetPitch = null;
    }
  } else if (!state.dragMode) {
    state.camYaw += state.velYaw;
    state.camPitch = Math.max(-1.45, Math.min(1.45, state.camPitch + state.velPitch));
    state.velYaw *= 0.92;
    state.velPitch *= 0.92;
    if (Math.abs(state.velYaw) < 0.0001) state.velYaw = 0;
    if (Math.abs(state.velPitch) < 0.0001) state.velPitch = 0;
    if (state.autoRotate) state.camYaw += dt * 0.25;
  }

  updateScaleGeometry();
  const yawDeg = Math.round(((state.camYaw * 180) / Math.PI) % 360);
  const pitchDeg = Math.round((state.camPitch * 180) / Math.PI);
  document.getElementById("hud-cam").textContent = `Yaw ${yawDeg}° · Pitch ${pitchDeg}°`;
}

export function project3D(x, y, z, radius) {
  const cyaw = Math.cos(state.camYaw), syaw = Math.sin(state.camYaw);
  const cp = Math.cos(state.camPitch), sp = Math.sin(state.camPitch);
  const x1 = x * cyaw - y * syaw;
  const y1 = x * syaw + y * cyaw;
  const y2 = y1 * cp - z * sp;
  const z2 = y1 * sp + z * cp;
  return { sx: viewport.cx + x1 * radius, sy: viewport.cy - z2 * radius, depth: y2 };
}

export function projectInsideBloch(x, y, z) {
  const cyaw = Math.cos(-state.camYaw), syaw = Math.sin(-state.camYaw);
  const cp = Math.cos(-state.camPitch), sp = Math.sin(-state.camPitch);
  const x1 = x * cyaw - y * syaw;
  const y1 = x * syaw + y * cyaw;
  const z2 = y1 * sp + z * cp;
  const depth = y1 * cp - z * sp;
  if (depth <= 0.08) return null;
  const focal = (Math.min(viewport.width, viewport.height) * 0.5) / Math.tan(((state.camFovDeg * Math.PI) / 180) / 2);
  return {
    sx: viewport.width / 2 + (x1 / depth) * focal,
    sy: viewport.height / 2 - (z2 / depth) * focal,
    depth
  };
}
