// Kaleidoscope effect: radial symmetry around (500,340).
// Seed shapes live in one wedge; each is repeated into S sectors.
// Pure ESM, no imports, no deps.

export const meta = { id: 'kaleidoscope', label: 'Kaleidoscope' };

const CANVAS_W = 1000;
const CANVAS_H = 680;
const CX = 500;
const CY = 340;
const S = 12;                     // sectors
const TWO_PI = Math.PI * 2;
const SECTOR = TWO_PI / S;
const DURATION = 700;             // ms per frame
const CURVE = 'easeInOut';
const ROT_PER_TICK = 0.09;        // global spin, radians per tick
const BG_ID = 'bg';

// Seed shapes in one wedge (theta within [0, SECTOR)).
// r: radius from center, theta: angle in wedge (rad), w/h: size,
// rot: box rotation (rad), hue: base hue (deg), radius: corner radius.
const SEED_DEFS = [
  { r: 70,  theta: 0.10, w: 36, h: 36, rot: 0,     hue: 330, radius: 4 },
  { r: 150, theta: 0.30, w: 52, h: 52, rot: 0.785, hue: 280, radius: 6 },
  { r: 215, theta: 0.12, w: 40, h: 40, rot: 0,     hue: 190, radius: 20 },
  { r: 275, theta: 0.38, w: 30, h: 66, rot: 0.3,   hue: 45,  radius: 6 },
  { r: 180, theta: 0.45, w: 28, h: 28, rot: 0.6,   hue: 120, radius: 0 },
  { r: 245, theta: 0.25, w: 56, h: 24, rot: -0.4,  hue: 10,  radius: 12 },
  { r: 110, theta: 0.36, w: 22, h: 22, rot: 0.2,   hue: 160, radius: 11 },
];

// HSL (h in degrees, s and l in 0..1) to "#rrggbb".
function hslToHex(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r = 0, g = 0, b = 0;
  if (hp < 1) { r = c; g = x; }
  else if (hp < 2) { r = x; g = c; }
  else if (hp < 3) { g = c; b = x; }
  else if (hp < 4) { g = x; b = c; }
  else if (hp < 5) { r = x; b = c; }
  else { r = c; b = x; }
  const m = l - c / 2;
  const toHex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function round1(v) {
  return Math.round(v * 10) / 10;
}

// Turns (1 turn = 2PI) normalized to [0, 1).
function toTurns(rad) {
  const t = rad / TWO_PI;
  return round1(((t % 1) + 1) % 1 * 1000) / 1000;
}

function ensureState(state) {
  if (!state.seeds) {
    state.seeds = SEED_DEFS.map((d) => ({ ...d }));
  }
  return state;
}

// Build every seed shape in every sector for a given tick.
function buildShapes(state, tick) {
  ensureState(state);
  const spin = tick * ROT_PER_TICK;     // global rotation of whole pattern
  const out = [];

  for (let s = 0; s < S; s++) {
    const sectorAngle = s * SECTOR;

    for (let i = 0; i < state.seeds.length; i++) {
      const seed = state.seeds[i];

      // Gentle breathing: radius and size pulse, phase-shifted per seed.
      const pulseR = 1 + 0.04 * Math.sin(tick * 0.25 + i * 0.9);
      const pulseS = 1 + 0.12 * Math.sin(tick * 0.35 + i);

      const r = seed.r * pulseR;
      const phi = seed.theta + sectorAngle + spin;
      const cx = CX + r * Math.cos(phi);
      const cy = CY + r * Math.sin(phi);

      const w = seed.w * pulseS;
      const h = seed.h * pulseS;

      // Shape rotation mirrors the sector rotation plus global spin.
      const shapeRad = seed.rot + sectorAngle + spin;

      // Hue sweep: per seed over time, offset per sector.
      const hue = (seed.hue + tick * 5 + s * 9) % 360;

      out.push({
        id: `sec${s}_seed${i}`,
        widget: 'box',
        x: round1(cx - w / 2),
        y: round1(cy - h / 2),
        w: round1(w),
        h: round1(h),
        color: hslToHex(hue, 0.95, 0.55),
        radius: seed.radius,
        angle: toTurns(shapeRad),
        shadow: 18,
        duration: DURATION,
        curve: CURVE,
      });
    }
  }

  return out;
}

export function init(state) {
  ensureState(state);

  const bg = {
    id: BG_ID,
    widget: 'box',
    x: 0,
    y: 0,
    w: CANVAS_W,
    h: CANVAS_H,
    color: '#07030f',
    radius: 0,
    duration: DURATION,
    curve: CURVE,
  };

  return [bg, ...buildShapes(state, 0)];
}

export function step(state, tick) {
  return buildShapes(state, tick);
}
