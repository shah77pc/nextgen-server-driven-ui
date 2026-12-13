// Effect: Lissajous Curves
// Dot-traced Lissajous figure centred at (500, 340). Phase drifts each frame so the
// curve folds and unfolds; frequency ratio morphs between a=3,b=2 and a=5,b=4.
// Pure ESM, no imports, no deps.

export const meta = { id: 'lissajous', label: 'Lissajous Curves' };

const N = 70;             // dot count
const CX = 500;
const CY = 340;
const AMP_X = 360;
const AMP_Y = 260;
const DOT = 10;           // dot size (radius = DOT / 2)
const DURATION = 700;     // ms, matches ~700 ms frame cadence
const CURVE = 'easeInOut';
const DELTA_SPEED = 0.035; // phase drift per frame (radians)
const MORPH_TICKS = 180;   // frames for one full a/b morph cycle

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function round2(v) {
  return Math.round(v * 100) / 100;
}

// HSL (hue in degrees, sat/light 0..1) -> "#rrggbb"
export function hueToHex(hue, sat = 0.9, light = 0.6) {
  const h = (((hue % 360) + 360) % 360) / 60;
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs((h % 2) - 1));
  const m = light - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 1) { r = c; g = x; }
  else if (h < 2) { r = x; g = c; }
  else if (h < 3) { g = c; b = x; }
  else if (h < 4) { g = x; b = c; }
  else if (h < 5) { r = x; b = c; }
  else { r = c; b = x; }
  const toHex = (v) => Math.round(clamp01(v + m) * 255).toString(16).padStart(2, '0');
  return '#' + toHex(r) + toHex(g) + toHex(b);
}

// Frequency ratio morph: eases a 3->5 and b 2->4 and back, smoothly.
function frequencies(tick) {
  const mix = (1 - Math.cos((tick * 2 * Math.PI) / MORPH_TICKS)) / 2; // 0..1
  return { a: 3 + 2 * mix, b: 2 + 2 * mix };
}

function bgComponent() {
  return {
    id: 'bg',
    widget: 'box',
    x: 0,
    y: 0,
    w: 1000,
    h: 680,
    radius: 0,
    color: '#0b0a1f',
    gradient: ['#0b0a1f', '#1e0f3c'],
    opacity: 1,
    duration: DURATION,
    curve: CURVE,
  };
}

function dotComponents(state, tick) {
  const { a, b } = frequencies(tick);
  const delta = state.delta;
  const out = [];
  for (let i = 0; i < N; i++) {
    const t = (i / N) * 2 * Math.PI;
    const px = CX + AMP_X * Math.sin(a * t + delta);
    const py = CY + AMP_Y * Math.sin(b * t);
    const hue = (i / N) * 360 + tick * 1.5;
    const pulse = 0.5 + 0.5 * Math.sin(tick * 0.25 - i * 0.18);
    out.push({
      id: 'p' + i,
      widget: 'box',
      x: round2(px - DOT / 2),
      y: round2(py - DOT / 2),
      w: DOT,
      h: DOT,
      radius: DOT / 2,
      color: hueToHex(hue, 0.95, 0.45 + 0.25 * pulse),
      opacity: round2(0.45 + 0.55 * pulse),
      shadow: round2(6 + 14 * pulse),
      duration: DURATION,
      curve: CURVE,
    });
  }
  return out;
}

export function init(state) {
  state.n = N;
  state.delta = 0;
  return [bgComponent(), ...dotComponents(state, 0)];
}

export function step(state, tick) {
  state.delta += DELTA_SPEED;
  return dotComponents(state, tick);
}
