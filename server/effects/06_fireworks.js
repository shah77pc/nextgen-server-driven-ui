// Server-driven-UI effect: Fireworks.
// Pure ESM, no imports. Canvas 1000 x 680. Max 90 components (3 x 24 particles + bg).

export const meta = { id: 'fireworks', label: 'Fireworks' };

const BURSTS = 3;
const PARTICLES = 24;
const SIZE = 10;
const LIFESPAN_MIN = 7;
const LIFESPAN_RANGE = 3;
const CANVAS_W = 1000;
const CANVAS_H = 680;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// Deterministic 0..1 hash so each particle keeps its own jitter across frames.
function hash(seed, k) {
  const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// HSL (h deg, s %, l %) -> "#rrggbb".
function hslToHex(h, s, l) {
  const hh = ((h % 360) + 360) % 360;
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const hp = hh / 60;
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
  const m = ln - c / 2;
  const to = (v) => {
    const n = Math.round((v + m) * 255);
    return clamp(n, 0, 255).toString(16).padStart(2, '0');
  };
  return '#' + to(r) + to(g) + to(b);
}

// Set a burst's fields to a fresh launch at a new random center and palette.
function launch(state, b) {
  state.hue = ((state.hue || 0) + 70 + Math.random() * 80) % 360;
  b.cx = 150 + Math.random() * 700;
  b.cy = 120 + Math.random() * 240;
  b.hue = state.hue;
  b.seed = Math.random() * 1000;
  b.maxR = 90 + Math.random() * 60;
  b.lifespan = LIFESPAN_MIN + Math.floor(Math.random() * LIFESPAN_RANGE);
  b.age = 0;
}

// Seed bursts once; stagger ages so one explodes while another fades.
function ensure(state) {
  if (Array.isArray(state.bursts) && state.bursts.length === BURSTS) return;
  state.hue = Math.random() * 360;
  state.bursts = [];
  for (let i = 0; i < BURSTS; i++) {
    const b = {};
    launch(state, b);
    b.age = i * 3;
    state.bursts.push(b);
  }
}

// One particle box for burst i, particle j, at the burst's current age.
function particle(b, i, j) {
  const a = (j * 2 * Math.PI) / PARTICLES;
  const t = Math.min(b.age / 3, 1);
  const eased = 1 - Math.pow(1 - t, 3);
  const jitter = 0.8 + 0.2 * hash(b.seed, j);
  const drift = b.age > 3 ? (b.age - 3) * 3 : 0;
  const r = b.maxR * eased * jitter + drift;
  const fall = b.age > 3 ? (b.age - 3) * (b.age - 3) * 1.5 : 0;
  const px = b.cx + Math.cos(a) * r;
  const py = b.cy + Math.sin(a) * r + fall;
  const opacity = b.age <= 2
    ? 1
    : clamp(1 - (b.age - 2) / (b.lifespan - 2), 0, 1);
  const light = 55 + 15 * hash(b.seed, j + 50);
  const hue = b.hue + (hash(b.seed, j + 100) * 20 - 10);
  return {
    id: 'b' + i + 'p' + j,
    widget: 'box',
    x: Math.round((px - SIZE / 2) * 10) / 10,
    y: Math.round((py - SIZE / 2) * 10) / 10,
    w: SIZE,
    h: SIZE,
    radius: SIZE / 2,
    color: hslToHex(hue, 95, light),
    opacity: Math.round(opacity * 100) / 100,
    shadow: 14,
    duration: 700,
    curve: 'easeOut',
  };
}

export function init(state) {
  state.bursts = null;
  ensure(state);
  const out = [
    {
      id: 'bg',
      widget: 'box',
      x: 0,
      y: 0,
      w: CANVAS_W,
      h: CANVAS_H,
      radius: 0,
      color: '#070818',
      gradient: ['#040611', '#1a0f3d'],
      opacity: 1,
      duration: 700,
      curve: 'linear',
    },
  ];
  for (let i = 0; i < state.bursts.length; i++) {
    for (let j = 0; j < PARTICLES; j++) {
      out.push(particle(state.bursts[i], i, j));
    }
  }
  return out;
}

export function step(state, tick) {
  ensure(state);
  const out = [];
  for (let i = 0; i < state.bursts.length; i++) {
    const b = state.bursts[i];
    b.age += 1;
    if (b.age >= b.lifespan) launch(state, b);
    for (let j = 0; j < PARTICLES; j++) {
      out.push(particle(b, i, j));
    }
  }
  return out;
}
