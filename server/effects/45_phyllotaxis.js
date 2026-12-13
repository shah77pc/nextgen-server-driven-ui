// Sunflower Spiral: Fermat/Vogel phyllotaxis seed head, animated.
// Pure ESM, no imports. Canvas 1000 x 680. Seeds s0..s84.

export const meta = { id: 'phyllotaxis', label: 'Sunflower Spiral' };

const CANVAS_W = 1000;
const CANVAS_H = 680;
const CX = 500;
const CY = 340;
const C = 16;
const GOLDEN_ANGLE = 2.399963229728653; // 137.5 deg in rad
const SEED_COUNT = 85;
const DURATION = 700;
const CURVE = 'easeInOut';

const r1 = (v) => Math.round(v * 10) / 10;

// HSL (h in degrees, s and l in 0..1) to "#rrggbb"
function hslToHex(h, s, l) {
  const hue = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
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
  const m = l - c / 2;
  const toHex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return '#' + toHex(r) + toHex(g) + toHex(b);
}

function background() {
  return {
    id: 'bg',
    widget: 'box',
    x: 0,
    y: 0,
    w: CANVAS_W,
    h: CANVAS_H,
    radius: 0,
    color: '#07060d',
    opacity: 1,
    duration: DURATION,
    curve: CURVE,
  };
}

// Faint radial glow behind the spiral (large circle, low opacity).
function glow() {
  const d = 700;
  return {
    id: 'glow',
    widget: 'box',
    x: CX - d / 2,
    y: CY - d / 2,
    w: d,
    h: d,
    radius: d / 2,
    color: '#2a1f4d',
    opacity: 0.55,
    duration: DURATION,
    curve: CURVE,
  };
}

// Build one seed component for index n at animation tick.
function seed(n, tick) {
  const rot = tick * 0.025; // slow whole-pattern rotation (rad per tick)
  const radius = C * Math.sqrt(n);
  const angle = n * GOLDEN_ANGLE + rot;
  const x = CX + radius * Math.cos(angle);
  const y = CY + radius * Math.sin(angle);

  const t = n / (SEED_COUNT - 1);
  const base = 9 + 5 * t; // smaller at centre, slightly larger at rim
  const wave = Math.sin(tick * 0.45 - n * 0.22); // wave travels outward
  const size = base * (1 + 0.28 * wave);

  const hue = n * 4.5 - tick * 7; // colour bands ripple outward
  const glowBlur = 4 + 5 * (0.5 + 0.5 * wave);

  return {
    id: 's' + n,
    widget: 'box',
    x: r1(x - size / 2),
    y: r1(y - size / 2),
    w: r1(size),
    h: r1(size),
    radius: r1(size / 2),
    color: hslToHex(hue, 0.85, 0.62),
    opacity: 0.95,
    shadow: r1(glowBlur),
    duration: DURATION,
    curve: CURVE,
  };
}

export function init(state) {
  state.tick = 0;
  const comps = [background(), glow()];
  for (let n = 0; n < SEED_COUNT; n++) {
    comps.push(seed(n, 0));
  }
  return comps;
}

export function step(state, tick) {
  state.tick = tick;
  const comps = [];
  for (let n = 0; n < SEED_COUNT; n++) {
    comps.push(seed(n, tick));
  }
  return comps;
}
