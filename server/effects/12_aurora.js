// Aurora Borealis effect: shimmering northern-lights curtains and twinkling stars.
// Canvas 1000 x 680. Pure ESM, no imports, no dependencies.

export const meta = { id: 'aurora', label: 'Aurora Borealis' };

const W = 1000;
const H = 680;

const CURTAINS = 3;
const RIBBONS = 18;
const STARS = 12;

const DURATION = 700;
const CURVE = 'easeInOut';

// Horizontal layout of the ribbons in each curtain.
const X_LEFT = 60;
const X_SPAN = 880;
const RIB_STEP = X_SPAN / (RIBBONS - 1);
const RIB_W = 72;

// Spatial frequencies (radians per px) for the two wave layers.
const K1 = 0.0121;
const K2 = 0.031;

const TAU = Math.PI * 2;

// Per-curtain depth settings: top-centre baseY, wave amplitude,
// speed (radians per tick, drives left-to-right travel), phase, colour palette
// (top to bottom: green -> teal -> purple, or pink -> purple -> indigo).
const CURTAIN_CFG = [
  { baseY: 120, amp: 38, speed: 0.22, phase: 0.0, palette: ['#4DFFA6', '#1FD6C4', '#7A4DFF'] },
  { baseY: 190, amp: 52, speed: 0.16, phase: 2.1, palette: ['#6BFF9E', '#2EC4D8', '#A24DFF'] },
  { baseY: 265, amp: 40, speed: 0.27, phase: 4.2, palette: ['#FF7AD9', '#B05CFF', '#5A3DFF'] },
];

function r1(v) {
  return Math.round(v * 10) / 10;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// Deterministic PRNG so init() seeds the same stars every run.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Ribbon ids are numbered globally (cAr0..cAr53) so every ribbon has a unique stable id.
function ribbonId(c, i) {
  return 'cAr' + (c * RIBBONS + i);
}

function starId(s) {
  return 'star' + s;
}

function ribbonGeom(c, i, tick) {
  const cfg = CURTAIN_CFG[c];
  const cx = X_LEFT + i * RIB_STEP;

  // Travelling wave: sin(kx - wt) moves toward larger x over time (left-to-right).
  const wave =
    Math.sin(cx * K1 - tick * cfg.speed + cfg.phase) +
    0.35 * Math.sin(cx * K2 + tick * cfg.speed * 1.3 + cfg.phase * 1.7);
  const shimmer = 6 * Math.sin(i * 0.9 + tick * 0.31 + c * 1.7);
  const y = cfg.baseY + cfg.amp * wave + shimmer;

  // Ribbon length breathes with its own layered sine.
  const h =
    210 +
    60 * Math.sin(tick * cfg.speed * 0.9 + cx * 0.008 + cfg.phase) +
    10 * Math.sin(i * 1.3 - tick * 0.5);

  const opacity = clamp(0.46 + 0.12 * Math.sin(tick * 0.4 + i * 0.55 + c * 1.3), 0.32, 0.6);

  return {
    x: r1(cx - RIB_W / 2),
    y: r1(y),
    w: RIB_W,
    h: r1(h),
    opacity: r1(opacity),
  };
}

function ribbonFull(c, i, tick) {
  const g = ribbonGeom(c, i, tick);
  const pal = CURTAIN_CFG[c].palette;
  return {
    id: ribbonId(c, i),
    widget: 'box',
    x: g.x,
    y: g.y,
    w: g.w,
    h: g.h,
    color: pal[1],
    gradient: pal,
    radius: 20,
    opacity: g.opacity,
    shadow: 18,
    duration: DURATION,
    curve: CURVE,
  };
}

function ribbonUpdate(c, i, tick) {
  const g = ribbonGeom(c, i, tick);
  return {
    id: ribbonId(c, i),
    widget: 'box',
    x: g.x,
    y: g.y,
    w: g.w,
    h: g.h,
    opacity: g.opacity,
    duration: DURATION,
    curve: CURVE,
  };
}

function starOpacity(st, tick) {
  const wave = 0.5 + 0.5 * Math.sin(tick * 0.5 * st.sp + st.ph);
  return r1(0.2 + 0.8 * wave);
}

function starFull(st, s, tick) {
  return {
    id: starId(s),
    widget: 'box',
    x: st.x,
    y: st.y,
    w: 3,
    h: 3,
    radius: 2,
    color: '#FFFFFF',
    opacity: starOpacity(st, tick),
    shadow: 6,
    duration: DURATION,
    curve: CURVE,
  };
}

export function init(state) {
  if (state.seed === undefined) state.seed = 20261113;

  const rng = mulberry32(state.seed);
  state.stars = [];
  for (let s = 0; s < STARS; s++) {
    state.stars.push({
      x: r1(30 + rng() * 940),
      y: r1(20 + rng() * 170),
      ph: rng() * TAU,
      sp: 0.6 + rng() * 0.8,
    });
  }

  const out = [
    {
      id: 'bg',
      widget: 'box',
      x: 0,
      y: 0,
      w: W,
      h: H,
      color: '#050B1F',
      gradient: ['#02040F', '#0A1A3A', '#0D2B4E'],
      radius: 0,
      opacity: 1,
    },
  ];

  for (let c = 0; c < CURTAINS; c++) {
    for (let i = 0; i < RIBBONS; i++) {
      out.push(ribbonFull(c, i, 0));
    }
  }

  for (let s = 0; s < STARS; s++) {
    out.push(starFull(state.stars[s], s, 0));
  }

  return out;
}

export function step(state, tick) {
  if (!Array.isArray(state.stars)) init(state);

  const out = [];

  for (let c = 0; c < CURTAINS; c++) {
    for (let i = 0; i < RIBBONS; i++) {
      out.push(ribbonUpdate(c, i, tick));
    }
  }

  for (let s = 0; s < STARS; s++) {
    const st = state.stars[s];
    out.push({
      id: starId(s),
      widget: 'box',
      x: st.x,
      y: st.y,
      w: 3,
      h: 3,
      opacity: starOpacity(st, tick),
      duration: DURATION,
      curve: CURVE,
    });
  }

  return out;
}
