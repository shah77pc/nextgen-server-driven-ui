// Effect: Fireflies. Warm summer-night meadow with drifting, blinking fireflies.
// Pure ESM, no imports. Canvas 1000 x 680. Frames ~700 ms.

export const meta = { id: 'fireflies', label: 'Fireflies' };

const W = 1000;
const H = 680;
const N = 45;
const FRAME_MS = 700;
const TWO_PI = Math.PI * 2;
const FLY_COLORS = ['#eaff7a', '#b6ff5a', '#d4ff6b', '#f4ff9e', '#ffc857'];

function rnd(a, b) {
  return a + Math.random() * (b - a);
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function r1(v) {
  return Math.round(v * 10) / 10;
}

function r3(v) {
  return Math.round(v * 1000) / 1000;
}

function makeFly(i) {
  return {
    id: 'f' + i,
    // home position (top-left origin, canvas coords)
    bx: rnd(60, W - 60),
    by: rnd(60, H - 110),
    // slow wander amplitudes
    ax: rnd(40, 120),
    ay: rnd(30, 90),
    // low-frequency sine rates (rad/s), two per axis for meander
    fx1: rnd(0.02, 0.05),
    fx2: rnd(0.03, 0.07),
    fy1: rnd(0.02, 0.06),
    fy2: rnd(0.025, 0.065),
    // per-fly phases
    px1: rnd(0, TWO_PI),
    px2: rnd(0, TWO_PI),
    py1: rnd(0, TWO_PI),
    py2: rnd(0, TWO_PI),
    // Brownian-ish offset, random-walked and decayed in step()
    ox: 0,
    oy: 0,
    // blink cycle
    period: rnd(4, 9), // seconds per blink cycle
    bph: rnd(0, TWO_PI),
    // look
    size: rnd(6, 9),
    color: FLY_COLORS[Math.floor(Math.random() * FLY_COLORS.length)],
    big: Math.random() < 0.15, // occasionally flares bright at blink peak
  };
}

function place(f, t) {
  const dx =
    f.ax * Math.sin(t * f.fx1 + f.px1) +
    f.ax * 0.4 * Math.sin(t * f.fx2 + f.px2);
  const dy =
    f.ay * Math.sin(t * f.fy1 + f.py1) +
    f.ay * 0.4 * Math.sin(t * f.fy2 + f.py2);
  return {
    x: clamp(f.bx + dx + f.ox, 12, W - 12),
    y: clamp(f.by + dy + f.oy, 12, H - 12),
  };
}

// 0..1 blink brightness: sharp-peaked pulse, mostly dark between flashes.
function blink(f, t) {
  const s = 0.5 + 0.5 * Math.sin((TWO_PI * t) / f.period + f.bph);
  return s * s * s * s;
}

function fireflyComponent(f, t) {
  const v = blink(f, t);
  const pk = clamp((v - 0.85) / 0.15, 0, 1); // 0 normally, 1 at peak
  const scale = f.big ? 1 + 0.7 * pk : 1 + 0.15 * pk;
  const size = f.size * scale;
  const p = place(f, t);
  return {
    id: f.id,
    widget: 'box',
    x: r1(p.x - size / 2),
    y: r1(p.y - size / 2),
    w: r1(size),
    h: r1(size),
    radius: r1(size / 2),
    color: f.color,
    opacity: r3(0.04 + 0.96 * v),
    shadow: r1(2 + 18 * v + (f.big ? 26 * pk : 0)),
    duration: FRAME_MS,
    curve: 'easeInOut',
  };
}

export function init(state) {
  state.flies = [];
  for (let i = 0; i < N; i++) state.flies.push(makeFly(i));

  const bg = {
    id: 'bg',
    widget: 'box',
    x: 0,
    y: 0,
    w: W,
    h: H,
    radius: 0,
    color: '#04060e',
    gradient: ['#03050c', '#060a18', '#0a1322'],
    opacity: 1,
    duration: FRAME_MS,
    curve: 'easeInOut',
  };

  const grass = {
    id: 'grass',
    widget: 'box',
    x: 0,
    y: 470,
    w: W,
    h: H - 470,
    radius: 0,
    color: '#0c1d12',
    gradient: ['#0a1a10', '#16301a'],
    opacity: 0.92,
    duration: FRAME_MS,
    curve: 'easeInOut',
  };

  const out = [bg, grass];
  for (const f of state.flies) out.push(fireflyComponent(f, 0));
  return out;
}

export function step(state, tick) {
  if (!state || !Array.isArray(state.flies)) return [];
  const t = (tick * FRAME_MS) / 1000;
  const out = [];
  for (const f of state.flies) {
    // gentle Brownian-ish drift: small random kick, decayed toward home
    f.ox = clamp(f.ox * 0.98 + rnd(-3, 3), -35, 35);
    f.oy = clamp(f.oy * 0.98 + rnd(-3, 3), -35, 35);
    out.push(fireflyComponent(f, t));
  }
  return out;
}
