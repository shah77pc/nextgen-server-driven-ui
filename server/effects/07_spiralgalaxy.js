// Spiral Galaxy effect: barred-look spiral galaxy, top-down, rotating with differential speed.
// Pure ESM, no imports, no deps.

export const meta = { id: 'spiralgalaxy', label: 'Spiral Galaxy' };

const CX = 500;
const CY = 340;
const SQUASH = 0.62;
const FRAME_MS = 700;
const CURVE = 'linear';

const ARMS = 2;
const ARM_STARS = 36;
const BAR_STARS = 8;
const STAR_COUNT = ARMS * ARM_STARS + BAR_STARS; // 80

const R0 = 55;          // inner radius of arms
const B = 0.12;         // log-spiral pitch: r = R0 * exp(B * phi)
const D_THETA = 0.4;    // angular spacing between successive arm stars
const R_MAX = 300;      // clamp radius so stars stay on canvas
const SEED = 0x5b1a7e;

// Seeded deterministic PRNG (mulberry32). Used only in init().
function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const r1 = (v) => Math.round(v * 10) / 10;
const r2 = (v) => Math.round(v * 100) / 100;
const hex = (c) =>
  '#' + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');

// Temperature ramp. f = 0 hot white-gold (inner), 0.5 blue-white, 1 blue-violet (outer).
function tempColor(f) {
  const hot = [255, 244, 214];
  const mid = [190, 215, 255];
  const cool = [150, 118, 255];
  const from = f < 0.5 ? hot : mid;
  const to = f < 0.5 ? mid : cool;
  const u = f < 0.5 ? f * 2 : (f - 0.5) * 2;
  return hex(from.map((v, i) => v + (to[i] - v) * u));
}

// Differential rotation: angular step per frame, inner stars turn faster.
function omega(r) {
  return 0.02 * Math.sqrt(120 / Math.max(r, 60));
}

// Builds one star's static data. Positions are derived each frame from th0 + tick.
function makeStar(i, rand) {
  let th0;
  let r;
  if (i < ARMS * ARM_STARS) {
    const arm = i % ARMS;
    const k = Math.floor(i / ARMS);
    const phi = k * D_THETA + (rand() - 0.5) * 0.12;
    r = Math.min(R_MAX, R0 * Math.exp(B * phi) * (1 + (rand() - 0.5) * 0.1));
    th0 = arm * Math.PI + phi + (rand() - 0.5) * 0.1;
  } else {
    // Short bar through the core, on both sides of the centre.
    const j = i - ARMS * ARM_STARS;
    r = 12 + (j % 4) * 11 + rand() * 4;
    th0 = (j < 4 ? 0 : Math.PI) + (rand() - 0.5) * 0.08;
  }
  const f = clamp((r - R0) / (R_MAX - R0), 0, 1); // 0 inner .. 1 outer
  return {
    th0,
    r,
    f,
    size: (9 * (1 - f) + 2.5 * f) * (0.85 + 0.3 * rand()),
    glow: 20 * (1 - f) + 3 * f,
    phase: rand() * Math.PI * 2,
  };
}

function starComponent(s, i, tick) {
  const ang = s.th0 + tick * omega(s.r);
  const x = CX + s.r * Math.cos(ang);
  const y = CY + s.r * Math.sin(ang) * SQUASH;
  const twinkle = 0.85 + 0.15 * Math.sin(tick * 0.9 + s.phase);
  return {
    id: 's' + i,
    widget: 'box',
    x: r1(x - s.size / 2),
    y: r1(y - s.size / 2),
    w: r1(s.size),
    h: r1(s.size),
    radius: r1(s.size / 2),
    color: tempColor(s.f),
    opacity: r2(clamp((1 - 0.7 * s.f) * twinkle, 0, 1)),
    shadow: r1(s.glow),
    duration: FRAME_MS,
    curve: CURVE,
  };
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
    color: '#05010f',
    gradient: ['#02010a', '#0a0722', '#170b33'],
    opacity: 1,
    duration: FRAME_MS,
    curve: CURVE,
  };
}

function coreGlowComponent(tick) {
  return {
    id: 'coreGlow',
    widget: 'box',
    x: CX - 130,
    y: CY - 130,
    w: 260,
    h: 260,
    radius: 130,
    color: '#ffb86b',
    gradient: ['#ffd9a0', '#ff9a4d'],
    opacity: r2(0.2 + 0.05 * Math.sin(tick * 0.5)),
    shadow: 120,
    duration: FRAME_MS,
    curve: CURVE,
  };
}

function coreComponent(tick) {
  return {
    id: 'core',
    widget: 'box',
    x: CX - 48,
    y: CY - 48,
    w: 96,
    h: 96,
    radius: 48,
    color: '#fffaf0',
    gradient: ['#ffffff', '#ffe2a8'],
    opacity: 0.95,
    shadow: r1(60 + 12 * Math.sin(tick * 0.5)),
    duration: FRAME_MS,
    curve: CURVE,
  };
}

export function init(state) {
  const rand = rng(SEED);
  state.stars = [];
  for (let i = 0; i < STAR_COUNT; i++) {
    state.stars.push(makeStar(i, rand));
  }
  const tick = 0;
  return [
    bgComponent(),
    coreGlowComponent(tick),
    coreComponent(tick),
    ...state.stars.map((s, i) => starComponent(s, i, tick)),
  ];
}

export function step(state, tick) {
  if (!state.stars) init(state);
  const out = [coreGlowComponent(tick), coreComponent(tick)];
  for (let i = 0; i < state.stars.length; i++) {
    out.push(starComponent(state.stars[i], i, tick));
  }
  return out;
}
