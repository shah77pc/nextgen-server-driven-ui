// Server-driven-UI effect: Vortex Tunnel.
// Canvas 1000 x 680. Particles spiral toward a glowing throat at (500, 340).
// Pure ESM, no imports, no deps.

export const meta = { id: 'vortex', label: 'Vortex Tunnel' };

const W = 1000;
const H = 680;
const CX = 500;
const CY = 340;
const N = 80;            // particle count
const MAX_R = 320;       // outer rim radius (fits inside 680 tall canvas)
const MIN_R = 4;         // below this a particle is recycled to the rim
const SWIRL = 0.06;      // base angular speed (radians per frame)
const K = 8;             // differential rotation factor: inner particles spin faster
const SHRINK = 0.93;     // radial shrink per frame
const TWO_PI = Math.PI * 2;
const DUR = 700;         // ms, matches ~700 ms tick
const CURVE = 'linear';

// Hue (degrees) + saturation/lightness (percent) -> "#rrggbb".
export function hslToHex(h, s, l) {
  const hue = ((h % 360) + 360) % 360;
  const sat = s / 100;
  const lig = l / 100;
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const hp = hue / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r = 0, g = 0, b = 0;
  if (hp < 1) { r = c; g = x; }
  else if (hp < 2) { r = x; g = c; }
  else if (hp < 3) { g = c; b = x; }
  else if (hp < 4) { g = x; b = c; }
  else if (hp < 5) { r = x; b = c; }
  else { r = c; b = x; }
  const m = lig - c / 2;
  const to = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return '#' + to(r) + to(g) + to(b);
}

const rround = (v) => Math.round(v * 10) / 10;

// Deterministic PRNG (LCG) so recycling is reproducible from state.seed.
function rnd(state) {
  state.seed = (state.seed * 1664525 + 1013904223) % 4294967296;
  return state.seed / 4294967296;
}

function particleComp(p, i, tick, hidden) {
  const t = Math.min(1, Math.max(0, p.r / MAX_R));   // 0 = throat, 1 = rim
  const size = 2 + 7 * t;                            // big at rim, tiny at throat
  const x = CX + p.r * Math.cos(p.th) - size / 2;
  const y = CY + p.r * Math.sin(p.th) - size / 2;
  const hue = 190 + 150 * (1 - t) + p.ph * 60 + tick * 0.8; // depth hue sweep
  return {
    id: 'p' + i,
    widget: 'box',
    x: rround(x),
    y: rround(y),
    w: rround(size),
    h: rround(size),
    radius: rround(size / 2),
    color: hslToHex(hue, 90, 55 + 30 * t),
    opacity: hidden ? 0 : rround(0.12 + 0.88 * t),  // faint near throat, bright at rim
    shadow: rround(3 + 12 * t),                       // glow
    duration: DUR,
    curve: CURVE,
  };
}

function throatComp(tick) {
  return {
    id: 'throat',
    widget: 'box',
    x: CX - 34,
    y: CY - 34,
    w: 68,
    h: 68,
    radius: 34,
    color: '#e6f7ff',
    opacity: rround(0.6 + 0.35 * Math.sin(tick * 0.7)),
    shadow: 70,
    duration: DUR,
    curve: CURVE,
  };
}

export function init(state) {
  state.seed = Math.floor(Math.random() * 4294967296);
  state.parts = [];
  for (let i = 0; i < N; i++) {
    state.parts.push({
      r: MIN_R + Math.random() * (MAX_R - MIN_R),
      th: Math.random() * TWO_PI,
      ph: Math.random(),
      fresh: false,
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
      radius: 0,
      color: '#03020a',
      opacity: 1,
      duration: DUR,
      curve: CURVE,
    },
    {
      id: 'core',
      widget: 'box',
      x: CX - 110,
      y: CY - 110,
      w: 220,
      h: 220,
      radius: 110,
      color: '#3b1d8f',
      opacity: 0.45,
      shadow: 120,
      duration: DUR,
      curve: CURVE,
    },
    throatComp(0),
  ];

  for (let i = 0; i < N; i++) {
    out.push(particleComp(state.parts[i], i, 0, false));
  }
  return out;
}

export function step(state, tick) {
  // Advance every particle: spiral inward and rotate, differential speed.
  for (const p of state.parts) {
    p.th += SWIRL * (1 + K / p.r);
    p.r *= SHRINK;
    if (p.r < MIN_R) {
      // Recycle to the outer edge so the tunnel is endless.
      p.r = MAX_R * (0.85 + 0.15 * rnd(state));
      p.th = rnd(state) * TWO_PI;
      p.ph = rnd(state);
      p.fresh = true;   // emitted hidden this frame so the fly-in is not visible
    }
    if (p.th > TWO_PI || p.th < -TWO_PI) p.th = p.th % TWO_PI;
  }

  const out = [throatComp(tick)];
  for (let i = 0; i < state.parts.length; i++) {
    const p = state.parts[i];
    const hidden = p.fresh;
    p.fresh = false;
    out.push(particleComp(p, i, tick, hidden));
  }
  return out;
}
