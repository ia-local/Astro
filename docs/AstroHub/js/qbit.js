import { state } from "./state.js";

const BRAILLE_BLOCKS = ["⠀","⡀","⡄","⡆","⡇","⣇","⣧","⣷","⣿"];

export function brailleGauge(prob, cells = 10) {
  const scaled = Math.max(0, Math.min(1, prob)) * cells;
  let out = "";
  for (let i = 0; i < cells; i++) {
    out += BRAILLE_BLOCKS[Math.round(Math.max(0, Math.min(1, scaled - i)) * 8)];
  }
  return out;
}

export function computeStateVector() {
  const t = (state.thetaDeg * Math.PI) / 180;
  const p = (state.phiDeg * Math.PI) / 180;
  const a0 = { re: Math.cos(t / 2), im: 0 };
  const a1 = { re: Math.sin(t / 2) * Math.cos(p), im: Math.sin(t / 2) * Math.sin(p) };
  const n = state.nQubits, dim = 1 << n, amps = [];
  for (let idx = 0; idx < dim; idx++) {
    let re = 1, im = 0;
    for (let q = 0; q < n; q++) {
      const f = ((idx >> (n - 1 - q)) & 1) === 0 ? a0 : a1;
      const nRe = re * f.re - im * f.im;
      im = re * f.im + im * f.re;
      re = nRe;
    }
    amps.push({ label: idx.toString(2).padStart(n, "0"), re, im, prob: re * re + im * im });
  }
  return amps;
}

export function applyGate(gate) {
  let t = state.thetaDeg, p = state.phiDeg;
  if (gate === "RESET") { t = 0; p = 0; }
  else if (gate === "H") {
    const tr = (t * Math.PI) / 180, pr = (p * Math.PI) / 180;
    const bx = Math.sin(tr) * Math.cos(pr), by = Math.sin(tr) * Math.sin(pr), bz = Math.cos(tr);
    t = (Math.acos(Math.max(-1, Math.min(1, bx))) * 180) / Math.PI;
    p = ((Math.atan2(-by, bz) * 180) / Math.PI + 360) % 360;
  } else if (gate === "X") { t = 180 - t; p = (360 - p) % 360; }
  else if (gate === "Y") { t = 180 - t; p = (180 - p + 360) % 360; }
  else if (gate === "Z") { p = (p + 180) % 360; }
  else if (gate === "S") { p = (p + 90) % 360; }
  else if (gate === "T") { p = (p + 45) % 360; }
  state.thetaDeg = Math.round(t);
  state.phiDeg = Math.round(p);
  document.getElementById("theta-slider").value = state.thetaDeg;
  document.getElementById("phi-slider").value = state.phiDeg;
  syncQbitUI();
}

export function syncQbitUI() {
  document.getElementById("theta-val").textContent = `${state.thetaDeg}°`;
  document.getElementById("phi-val").textContent = `${state.phiDeg}°`;
  document.getElementById("hud-angles").textContent = `θ=${state.thetaDeg}° · φ=${state.phiDeg}°`;
  document.getElementById("state-list").innerHTML = computeStateVector()
    .map((a) => `
      <div class="flex items-center justify-between gap-2 py-0.5 border-b border-white/5 last:border-0">
        <span class="text-amber-300">|${a.label}⟩ <span class="text-slate-400">${a.re.toFixed(2)}${a.im >= 0 ? "+" : "-"}${Math.abs(a.im).toFixed(2)}i</span></span>
        <span class="text-sky-300 whitespace-nowrap">${(a.prob * 100).toFixed(1).padStart(5, " ")}% <span class="text-emerald-300">${brailleGauge(a.prob, 10)}</span></span>
      </div>`)
    .join("");
}
