export const meta = { id: 'wavegrid', label: 'Wave Terrain' };

const W = 1000;
const H = 680;

const COLS = 10;
const ROWS = 8;

const CX = 500;          // canvas centre x
const HORIZON = 160;     // screen y of the back row (r = 0)
const SPACING = 80;      // base column spacing
const ROW_GAP = 56;      // vertical distance between rows
const AMP = 70;          // wave height amplitude (px)

const KX = 0.75;         // spatial frequency across columns
const KY = 0.9;          // spatial frequency across rows
const SPEED1 = 0.45;     // travelling-wave speed (column phase)
const SPEED2 = 0.3;      // travelling-wave speed (row phase)

const DURATION = 700;
const CURVE = 'easeInOut';

const round = (v) => Math.round(v * 10) / 10;

// HSL (h in degrees, s and l in 0..1) to "#rrggbb".
export function hslToHex(h, s, l) {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.min(1, Math.max(0, s));
  const light = Math.min(1, Math.max(0, l));
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const hp = hue / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r = 0;
  let g = 0;
  let b = 0;
  if (hp < 1) { r = c; g = x; }
  else if (hp < 2) { r = x; g = c; }
  else if (hp < 3) { g = c; b = x; }
  else if (hp < 4) { g = x; b = c; }
  else if (hp < 5) { r = x; b = c; }
  else { r = c; b = x; }
  const m = light - c / 2;
  const toHex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return '#' + toHex(r) + toHex(g) + toHex(b);
}

// Travelling-wave height field, returns value in [-1, 1].
function wave(c, r, tick) {
  return Math.sin(c * KX + tick * SPEED1) * Math.cos(r * KY + tick * SPEED2);
}

function background() {
  return {
    id: 'bg',
    widget: 'box',
    x: 0,
    y: 0,
    w: W,
    h: H,
    radius: 0,
    gradient: ['#05060f', '#0b1030', '#1c0b2e'],
    angle: 0.25,
    color: '#070a1a',
    duration: DURATION,
    curve: CURVE,
  };
}

// One grid node: position, size, and colour all driven by the wave at this tick.
function node(c, r, tick) {
  const v = wave(c, r, tick);
  const t = (v + 1) / 2;                       // 0 = trough, 1 = peak
  const depth = 0.6 + (r / (ROWS - 1)) * 0.8;  // perspective: back rows small, front rows wide
  const height = AMP * v * depth;
  const sx = CX + (c - (COLS - 1) / 2) * SPACING * depth;
  const sy = HORIZON + r * ROW_GAP - height;
  const size = (5 + 9 * t) * depth;            // peaks bigger
  const hue = 225 - 225 * t;                   // cool blue troughs to hot red peaks
  const light = 0.3 + 0.35 * t;                // peaks brighter
  return {
    id: `n${c}_${r}`,
    widget: 'box',
    x: round(sx - size / 2),
    y: round(sy - size / 2),
    w: round(size),
    h: round(size),
    radius: round(size / 2),
    color: hslToHex(hue, 0.95, light),
    opacity: round(0.45 + 0.55 * t),
    shadow: round(4 + 14 * t),
    duration: DURATION,
    curve: CURVE,
  };
}

function grid(tick) {
  const out = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      out.push(node(c, r, tick));
    }
  }
  return out;
}

export function init(state) {
  state.cols = COLS;
  state.rows = ROWS;
  state.seed = 1;
  return [background(), ...grid(0)];
}

export function step(state, tick) {
  return grid(tick);
}
