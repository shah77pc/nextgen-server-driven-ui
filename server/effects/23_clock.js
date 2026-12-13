// Radial Chronometer: concentric dot rings, neon sweeps, rotating hands, digital readout.
// Canvas 1000x680. Centre (500,340). Pure ESM, no imports.

export const meta = { id: 'clock', label: 'Radial Chronometer' };

const CX = 500;
const CY = 340;
const FRAME_MS = 700;
const CURVE = 'linear';

const SEC_N = 60;
const MIN_N = 60;
const HR_N = 12;
const SEC_R = 250;
const MIN_R = 190;
const HR_R = 130;
const SEC_TRAIL = 12;
const MIN_TRAIL = 10;

const COL = {
  bg: '#05070d',
  dim: '#14303f',
  dimHr: '#1d4d66',
  cyan: '#00e5ff',
  blue: '#2979ff',
  head: '#e6ffff',
  hub: '#00e5ff',
  handS: '#7df9ff',
  handM: '#2979ff',
  handH: '#00b8ff',
  text: '#7ff3ff',
};

function round2(v) {
  return Math.round(v * 100) / 100;
}

function ringPoints(n, r) {
  const pts = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * 2 * Math.PI - Math.PI / 2;
    pts.push({ x: CX + r * Math.cos(a), y: CY + r * Math.sin(a) });
  }
  return pts;
}

function seedLayout(state) {
  state.layout = {
    sec: ringPoints(SEC_N, SEC_R),
    min: ringPoints(MIN_N, MIN_R),
    hr: ringPoints(HR_N, HR_R),
  };
  state.sig = {};
}

function clockParts(t) {
  const sec = t % 60;
  const min = Math.floor(t / 60) % 60;
  const h24 = Math.floor(t / 3600) % 24;
  const hr = h24 % 12;
  return { sec, min, h24, hr };
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

// Style for a dot `d` steps behind the sweep head.
function trailStyle(d, trail, activeColor) {
  if (d === 0) return { color: COL.head, opacity: 1, shadow: 22 };
  if (d < trail) {
    const f = 1 - d / trail;
    return { color: activeColor, opacity: round2(0.3 + 0.7 * f), shadow: Math.round(16 * f) };
  }
  return { color: COL.dim, opacity: 0.25, shadow: 0 };
}

function dot(id, p, size, s) {
  return {
    id,
    widget: 'box',
    x: Math.round(p.x - size / 2),
    y: Math.round(p.y - size / 2),
    w: size,
    h: size,
    radius: size / 2,
    color: s.color,
    opacity: s.opacity,
    shadow: s.shadow,
    duration: FRAME_MS,
    curve: CURVE,
  };
}

// Long thin box whose centre sits halfway along the pivot-to-tip segment.
// `turns` is the unwrapped rotation; 0 points up, increasing clockwise.
function hand(id, turns, len, w, color) {
  const a = turns * 2 * Math.PI;
  const dx = Math.sin(a);
  const dy = -Math.cos(a);
  const bx = CX + (dx * len) / 2;
  const by = CY + (dy * len) / 2;
  return {
    id,
    widget: 'box',
    x: round2(bx - w / 2),
    y: round2(by - len / 2),
    w,
    h: len,
    radius: w / 2,
    color,
    angle: round2(turns),
    opacity: 1,
    shadow: 12,
    duration: FRAME_MS,
    curve: CURVE,
  };
}

function build(state, tick) {
  const L = state.layout;
  const c = clockParts(tick);
  const out = [];

  // Seconds ring: comet sweeping one dot per tick.
  for (let k = 0; k < SEC_N; k++) {
    const d = (c.sec - k + SEC_N) % SEC_N;
    out.push(dot('sec' + k, L.sec[k], 8, trailStyle(d, SEC_TRAIL, COL.cyan)));
  }

  // Minutes ring: slower sweep, driven by the minute value.
  for (let k = 0; k < MIN_N; k++) {
    const d = (c.min - k + MIN_N) % MIN_N;
    out.push(dot('min' + k, L.min[k], 6, trailStyle(d, MIN_TRAIL, COL.blue)));
  }

  // Hours ring: one highlighted dot advancing slowly.
  for (let k = 0; k < HR_N; k++) {
    const on = k === c.hr;
    const s = on
      ? { color: COL.cyan, opacity: 1, shadow: 22 }
      : { color: COL.dimHr, opacity: 0.35, shadow: 0 };
    out.push(dot('hr' + k, L.hr[k], 14, s));
  }

  // Hands: unwrapped turns so tweens never spin backwards.
  // Second hand: 1 turn per 60 ticks. Minute: 1 per 3600. Hour: 1 per 43200.
  out.push(hand('handS', tick / 60, 230, 3, COL.handS));
  out.push(hand('handM', tick / 3600, 180, 5, COL.handM));
  out.push(hand('handH', tick / 43200, 110, 7, COL.handH));

  // Glowing hub, gentle pulse.
  out.push({
    id: 'hub',
    widget: 'box',
    x: CX - 16,
    y: CY - 16,
    w: 32,
    h: 32,
    radius: 16,
    color: COL.hub,
    opacity: 1,
    shadow: 24 + (tick % 2) * 12,
    duration: FRAME_MS,
    curve: CURVE,
  });

  // Digital readout HH:MM:SS.
  out.push({
    id: 'readout',
    widget: 'text',
    x: 350,
    y: 306,
    w: 300,
    h: 60,
    text: pad2(c.h24) + ':' + pad2(c.min) + ':' + pad2(c.sec),
    fontSize: 40,
    textColor: COL.text,
    opacity: 1,
    shadow: 14,
    duration: FRAME_MS,
    curve: CURVE,
  });

  return out;
}

function sig(c) {
  return [c.x, c.y, c.w, c.h, c.color, c.opacity, c.shadow, c.angle, c.text, c.fontSize, c.textColor].join('|');
}

export function init(state) {
  seedLayout(state);
  const bg = {
    id: 'bg',
    widget: 'box',
    x: 0,
    y: 0,
    w: 1000,
    h: 680,
    radius: 0,
    color: COL.bg,
    opacity: 1,
    duration: FRAME_MS,
    curve: CURVE,
  };
  const scene = [bg, ...build(state, 0)];
  for (const comp of scene) state.sig[comp.id] = sig(comp);
  return scene;
}

export function step(state, tick) {
  if (!state.layout) seedLayout(state);
  const t = Number.isFinite(tick) ? Math.max(0, Math.floor(tick)) : 0;
  const out = [];
  for (const comp of build(state, t)) {
    const s = sig(comp);
    if (state.sig[comp.id] !== s) {
      state.sig[comp.id] = s;
      out.push(comp);
    }
  }
  return out;
}
