// 44_radialeq.js - "Radial Spectrum" effect for the server-driven Flutter client.
// Pure ESM, no imports, no deps. Canvas 1000 x 680.

export const meta = { id: 'radialeq', label: 'Radial Spectrum' };

const W = 1000;
const H = 680;
const CX = 500;
const CY = 340;

const N = 60;        // outer bars
const M = 24;        // inner bars
const R0 = 120;      // outer base radius
const RI = 100;      // inner base radius
const OUT_W = 4;     // outer bar thickness
const IN_W = 3;      // inner bar thickness
const DURATION = 700;
const CURVE = 'easeOut';
const TAU = Math.PI * 2;

function r2(v) { return Math.round(v * 100) / 100; }
function r4(v) { return Math.round(v * 10000) / 10000; }

// HSL (h in degrees, s and l in 0..100) -> "#rrggbb"
function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = h / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r = 0, g = 0, b = 0;
  if (hp < 1) { r = c; g = x; }
  else if (hp < 2) { r = x; g = c; }
  else if (hp < 3) { g = c; b = x; }
  else if (hp < 4) { g = x; b = c; }
  else if (hp < 5) { r = x; b = c; }
  else { r = c; b = x; }
  const m = l - c / 2;
  const hex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return '#' + hex(r) + hex(g) + hex(b);
}

// Layered sines, mirror-symmetric around index 0 (left/right match). Returns 0..1.
function level(j, count, tick) {
  const kk = Math.min(j, count - j);
  const s = 0.5 * Math.sin(kk * 0.5 - tick * 0.4) + 0.5 * Math.sin(kk * 0.2 + tick * 0.25);
  return Math.max(0, Math.min(1, 0.5 + 0.5 * s));
}

// Box is vertical by default with its top pointing up (-y). Rotation is about the
// box centre (clockwise, in turns). Angle `dir` (radians, screen coords) is the
// direction the box's top end must point.
function turnsFor(dir) {
  const t = dir / TAU + 0.25;
  return r4(((t % 1) + 1) % 1);
}

// Builds one radial bar. Inner end stays on the base circle of radius `base`;
// the bar grows outward (outward = true) or inward (outward = false).
function barComp(id, a, outward, len, w, color, glow) {
  const base = outward ? R0 : RI;
  // distance from centre to the bar's centre point
  const dist = outward ? base + len / 2 : base - len / 2;
  const cx = CX + dist * Math.cos(a);
  const cy = CY + dist * Math.sin(a);
  return {
    id,
    widget: 'box',
    x: r2(cx - w / 2),
    y: r2(cy - len / 2),
    w,
    h: r2(len),
    color,
    radius: w / 2,
    angle: turnsFor(outward ? a : a + Math.PI),
    shadow: r2(glow),
    duration: DURATION,
    curve: CURVE,
  };
}

function background() {
  return {
    id: 'bg',
    widget: 'box',
    x: 0,
    y: 0,
    w: W,
    h: H,
    color: '#07050f',
    gradient: { type: 'radial', colors: ['#1d1540', '#07050f'], center: [0.5, 0.5], radius: 0.8 },
    radius: 0,
    duration: DURATION,
    curve: CURVE,
  };
}

function scene(state, tick) {
  const out = [];
  let energy = 0;

  // Outer ring: bars pointing outward, rainbow by angle, hotter/brighter when tall.
  for (let k = 0; k < N; k++) {
    const a = state.outerAngles[k];
    const v = level(k, N, tick);
    energy += v;
    const len = 20 + 160 * v;
    const hue = (k * 360) / N + tick * 1.5;
    const color = hslToHex(hue, 85, 40 + 25 * v);
    out.push(barComp('bar' + k, a, true, len, OUT_W, color, 4 + 14 * v));
  }
  energy /= N;

  // Inner ring: short bars pointing inward, complementary hue.
  for (let j = 0; j < M; j++) {
    const a = state.innerAngles[j];
    const v = level(j, M, tick + 5);
    const len = 6 + 44 * v;
    const hue = (j * 360) / M + 180 - tick * 1.5;
    const color = hslToHex(hue, 80, 45 + 20 * v);
    out.push(barComp('ibar' + j, a, false, len, IN_W, color, 2 + 8 * v));
  }

  // Centre disc (album-art style) pulsing with overall energy.
  const r = 34 + 8 * energy;
  out.push({
    id: 'center',
    widget: 'box',
    x: r2(CX - r),
    y: r2(CY - r),
    w: r2(2 * r),
    h: r2(2 * r),
    color: hslToHex(280 + energy * 60, 80, 35 + 20 * energy),
    radius: r2(r),
    shadow: r2(10 + 30 * energy),
    borderWidth: 2,
    borderColor: '#66ffffff',
    duration: DURATION,
    curve: CURVE,
  });

  return out;
}

export function init(state) {
  state.tick = 0;
  state.outerAngles = Array.from({ length: N }, (_, k) => (TAU * k) / N);
  state.innerAngles = Array.from({ length: M }, (_, j) => (TAU * j) / M);
  return [background(), ...scene(state, 0)];
}

export function step(state, tick) {
  state.tick = tick;
  return scene(state, tick);
}
