// Supernova effect: a star charges at center, detonates, fades, then loops with a new palette.
// Pure ESM, no imports. Canvas 1000x680. Ids are stable across init() and step().

export const meta = { id: 'starburst', label: 'Supernova' };

const W = 1000;
const H = 680;
const CX = 500;
const CY = 340;
const PERIOD = 8;        // frames per cycle (CHARGE 0-2, DETONATE 3, FADE 4-7)
const RAYS = 24;
const RINGS = 3;
const STARS = 12;
const DUR = 650;         // ms per tween
const RAY_INNER = 30;    // ray start distance from center (px)

// Core hue plus three ray/ring hues (orange, red, magenta families).
const PALETTES = [
  { core: 215, rays: [22, 2, 330] },
  { core: 195, rays: [38, 352, 300] },
  { core: 250, rays: [12, 320, 280] },
  { core: 205, rays: [8, 345, 292] },
];

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const r1 = (v) => Math.round(v * 10) / 10;

// HSL (h in degrees, s and l in 0-100) to "#rrggbb".
function hslToHex(h, s, l) {
  const hh = ((h % 360) + 360) % 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ln - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hh < 60) { r = c; g = x; }
  else if (hh < 120) { r = x; g = c; }
  else if (hh < 180) { g = c; b = x; }
  else if (hh < 240) { g = x; b = c; }
  else if (hh < 300) { r = x; b = c; }
  else { r = c; b = x; }
  const hex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return '#' + hex(r) + hex(g) + hex(b);
}

// Look up the visual targets for a frame index k (0..PERIOD-1).
function phase(k) {
  if (k < 3) {
    // CHARGE: core shrinks and brightens, rays retract inward.
    const c = (k + 1) / 3;
    return {
      curve: 'easeInOut',
      core: { s: lerp(150, 44, c), l: lerp(60, 98, c), sat: 60, op: 1, glow: lerp(30, 70, c) },
      rays: { len: lerp(260, 60, c), op: lerp(0.35, 0.7, c), thick: 4, glow: 8 },
      ringBase: 40, ringStep: 0, ringOp: 0, ringBorder: 2,
    };
  }
  if (k === 3) {
    // DETONATE: core flashes, rays shoot out, rings start expanding.
    return {
      curve: 'easeOut',
      core: { s: 360, l: 98, sat: 40, op: 1, glow: 140 },
      rays: { len: 580, op: 1, thick: 7, glow: 22 },
      ringBase: 80, ringStep: 40, ringOp: 0.9, ringBorder: 8,
    };
  }
  // FADE: rays and rings fade and shrink, core dims.
  const f = k - 4; // 0..3
  return {
    curve: 'easeOut',
    core: {
      s: [260, 160, 90, 50][f],
      l: [85, 70, 60, 50][f],
      sat: 50,
      op: [0.9, 0.6, 0.35, 0.1][f],
      glow: [90, 50, 25, 8][f],
    },
    rays: {
      len: [600, 600, 520, 360][f],
      op: [0.8, 0.5, 0.2, 0][f],
      thick: [6, 5, 3, 2][f],
      glow: [18, 12, 6, 2][f],
    },
    ringBase: [300, 440, 560, 620][f], ringStep: 50,
    ringOp: [0.6, 0.35, 0.15, 0][f],
    ringBorder: [6, 4, 3, 2][f],
  };
}

// Components that change each frame: core, rays, rings.
function dynamicScene(state, k) {
  const pal = PALETTES[state.palette % PALETTES.length];
  const p = phase(k);
  const out = [];

  const cs = p.core;
  out.push({
    id: 'core',
    widget: 'box',
    x: r1(CX - cs.s / 2),
    y: r1(CY - cs.s / 2),
    w: r1(cs.s),
    h: r1(cs.s),
    radius: r1(cs.s / 2),
    color: hslToHex(pal.core, cs.sat, cs.l),
    opacity: clamp(cs.op, 0, 1),
    shadow: cs.glow,
    duration: DUR,
    curve: p.curve,
  });

  for (let i = 0; i < RAYS; i++) {
    // Ray i points along its own angle; the whole bundle drifts by state.spin per cycle.
    const deg = i * (360 / RAYS) + state.spin;
    const th = (deg * Math.PI) / 180;
    const len = Math.max(2, p.rays.len);
    const thick = p.rays.thick;
    // Box center sits halfway along the ray, offset from the core.
    const d = RAY_INNER + len / 2;
    const mx = CX + Math.cos(th) * d;
    const my = CY + Math.sin(th) * d;
    const hue = pal.rays[i % pal.rays.length] + (i % 4) * 3;
    out.push({
      id: 'ray' + i,
      widget: 'box',
      x: r1(mx - len / 2),
      y: r1(my - thick / 2),
      w: r1(len),
      h: thick,
      radius: thick / 2,
      color: hslToHex(hue, 100, 62),
      opacity: clamp(p.rays.op, 0, 1),
      angle: deg / 360,
      shadow: p.rays.glow,
      duration: DUR,
      curve: p.curve,
    });
  }

  for (let i = 0; i < RINGS; i++) {
    const size = Math.min(640, p.ringBase + i * p.ringStep);
    out.push({
      id: 'ring' + i,
      widget: 'box',
      x: r1(CX - size / 2),
      y: r1(CY - size / 2),
      w: r1(size),
      h: r1(size),
      radius: r1(size / 2),
      color: '#00000000',
      borderWidth: p.ringBorder,
      borderColor: hslToHex(pal.rays[i % pal.rays.length], 100, 65),
      opacity: clamp(p.ringOp, 0, 1),
      shadow: 14,
      duration: DUR,
      curve: p.curve,
    });
  }

  return out;
}

// Static background and faint star dots, placed once in init().
function backgroundScene() {
  const out = [];
  out.push({
    id: 'bg',
    widget: 'box',
    x: 0,
    y: 0,
    w: W,
    h: H,
    radius: 0,
    color: '#ff05060f',
    duration: DUR,
    curve: 'linear',
  });

  // Small seeded LCG so star positions are the same every run.
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < STARS; i++) {
    const size = 2 + rnd() * 2;
    out.push({
      id: 's' + i,
      widget: 'box',
      x: r1(rnd() * W),
      y: r1(rnd() * H),
      w: r1(size),
      h: r1(size),
      radius: r1(size / 2),
      color: '#dfe8ff',
      opacity: r1(0.4 + rnd() * 0.5),
      duration: DUR,
      curve: 'linear',
    });
  }
  return out;
}

export function init(state) {
  state.lastCycle = 0;
  state.palette = 0;
  state.spin = 0;
  return [...backgroundScene(), ...dynamicScene(state, 0)];
}

export function step(state, tick) {
  const t = Math.max(0, Math.floor(tick) - 1);
  const cycle = Math.floor(t / PERIOD);
  const k = t % PERIOD;
  if (state.lastCycle !== cycle) {
    state.lastCycle = cycle;
    state.palette = cycle % PALETTES.length;
    state.spin = (state.spin + 7.5) % 360;
  }
  return dynamicScene(state, k);
}
