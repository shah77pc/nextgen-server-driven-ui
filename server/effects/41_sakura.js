// Cherry Blossoms: ~50 sakura petals drifting down over a dusk gradient.
// Pure ESM, no imports. Canvas 1000 x 680.
// Petals are rounded boxes (radius = half the smaller side), rotated via `angle` (turns).
// `gradient` is an array of "#rrggbb" stops, top to bottom.

export const meta = { id: 'sakura', label: 'Cherry Blossoms' };

const CANVAS_W = 1000;
const CANVAS_H = 680;
const PETAL_COUNT = 50;
const FALL_MS = 700;
const RECYCLE_Y = 700;
const SHADES = ['#ffd1dc', '#ff9eaa', '#fff0f4', '#ffc2d1', '#f7b2c4'];

function rand(a, b) {
  return a + Math.random() * (b - a);
}

function round(n, digits) {
  const f = Math.pow(10, digits);
  return Math.round(n * f) / f;
}

// Seed (or re-seed) one petal. spawnAnywhere: true places it across the canvas,
// false places it just above the top edge (used on recycle).
function seedPetal(p, spawnAnywhere) {
  const size = rand(10, 24);
  p.w = Math.round(size);
  p.h = Math.max(6, Math.round(size * rand(0.55, 0.75)));
  p.radius = Math.round(Math.min(p.w, p.h) / 2);
  p.color = SHADES[Math.floor(rand(0, SHADES.length)) % SHADES.length];
  p.opacity = rand(0.7, 0.95);

  p.baseX = rand(-20, CANVAS_W);
  p.y = spawnAnywhere ? rand(-20, CANVAS_H) : rand(-80, -20);
  p.vy = rand(4, 10); // falling speed, px per tick; varies per petal

  p.amp = rand(30, 70); // sway half-width px, wider than rain
  p.freq = rand(0.15, 0.35); // sway speed, rad per tick (slow)
  p.phase = rand(0, Math.PI * 2);

  p.tumbleAmp = rand(0.08, 0.25); // tumble half-swing, turns
  p.tumbleFreq = rand(0.3, 0.6);
  p.tumblePhase = rand(0, Math.PI * 2);

  p.x = p.baseX;
  p.angle = 0;
}

// Move one petal for this tick. Returns true when it wrapped to the top.
function advance(p, tick) {
  p.y += p.vy;
  if (p.y > RECYCLE_Y) {
    seedPetal(p, false);
    return true;
  }
  p.x = p.baseX + p.amp * Math.sin(tick * p.freq + p.phase);
  p.angle = p.tumbleAmp * Math.sin(tick * p.tumbleFreq + p.tumblePhase);
  return false;
}

function petalComponent(p, duration, curve) {
  return {
    id: p.id,
    widget: 'box',
    x: round(p.x, 1),
    y: round(p.y, 1),
    w: p.w,
    h: p.h,
    color: p.color,
    radius: p.radius,
    angle: round(p.angle, 3),
    opacity: round(p.opacity, 2),
    shadow: 6, // subtle glow
    duration,
    curve,
  };
}

function backgroundComponent() {
  return {
    id: 'bg',
    widget: 'box',
    x: 0,
    y: 0,
    w: CANVAS_W,
    h: CANVAS_H,
    color: '#e6dcf7',
    gradient: ['#e6dcf7', '#ffd9c4', '#6f8fcf'], // pale lavender -> peach -> deeper blue
    radius: 0,
    opacity: 1,
    duration: 1,
    curve: 'linear',
  };
}

// Faint branch silhouette in the top-left corner (static, init only).
function branchComponents() {
  const color = '#3b2a3f';
  return [
    { id: 'br0', widget: 'box', x: -30, y: -10, w: 300, h: 26, radius: 13, color, angle: 0.06, opacity: 0.45, duration: 1, curve: 'linear' },
    { id: 'br1', widget: 'box', x: 150, y: 20, w: 190, h: 16, radius: 8, color, angle: -0.08, opacity: 0.4, duration: 1, curve: 'linear' },
    { id: 'br2', widget: 'box', x: 60, y: 24, w: 130, h: 12, radius: 6, color, angle: 0.2, opacity: 0.4, duration: 1, curve: 'linear' },
  ];
}

function seed(state) {
  state.petals = [];
  for (let i = 0; i < PETAL_COUNT; i++) {
    const p = { id: 'p' + i };
    seedPetal(p, true);
    state.petals.push(p);
  }
}

export function init(state) {
  seed(state);
  const out = [backgroundComponent(), ...branchComponents()];
  for (const p of state.petals) {
    out.push(petalComponent(p, 1, 'linear'));
  }
  return out;
}

export function step(state, tick) {
  if (!state.petals) seed(state);
  const t = Number.isFinite(tick) ? tick : 0;
  const out = [];
  for (const p of state.petals) {
    const recycled = advance(p, t);
    out.push(recycled
      ? petalComponent(p, 1, 'linear') // snap from bottom back to top
      : petalComponent(p, FALL_MS, 'easeInOut'));
  }
  return out;
}
