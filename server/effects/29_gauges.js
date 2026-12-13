// Dashboard Gauges: 4 circular sci-fi gauges driven by per-gauge oscillation.
// Pure ESM, no imports. Canvas 1000 x 680.

export const meta = { id: 'gauges', label: 'Dashboard Gauges' };

const W = 1000;
const H = 680;

const CY = 330;
const CX = [130, 370, 630, 870];

const RING_R = 100;
const ARC_R = 76;
const TICK_R = 92;
const ARC_SIZE = 8;
const TICK_SIZE = 5;
const DOTS = 8;
const START_DEG = 135;
const SWEEP_DEG = 270;
const NEEDLE_L = 72;
const NEEDLE_H = 4;

const NEON = '#00e5ff';
const RING_COLOR = '#1f9fb5';
const TICK_COLOR = '#3b7c8a';
const DIM = '#1d2a33';
const GREEN = '#39ff14';
const YELLOW = '#ffe600';
const RED = '#ff2e63';
const LABEL_COLOR = '#6fa8b8';

const GAUGES = [
  { label: 'SPEED km/h', max: 240, mid: 0.5, amp: 0.38, speed: 0.09, phase: 0.0, jitter: 0.03 },
  { label: 'TEMP C', max: 120, mid: 0.5, amp: 0.34, speed: 0.07, phase: 1.2, jitter: 0.04 },
  { label: 'POWER kW', max: 300, mid: 0.55, amp: 0.33, speed: 0.11, phase: 2.5, jitter: 0.03 },
  { label: 'RPM x1000', max: 8, mid: 0.5, amp: 0.42, speed: 0.06, phase: 4.0, jitter: 0.04 },
];

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const r1 = (n) => Math.round(n * 10) / 10;
const rad = (deg) => (deg * Math.PI) / 180;

// Deterministic value in 0..1 for a gauge at a given tick.
function fractionAt(g, tick) {
  const t = Number(tick) || 0;
  const wave = g.mid + g.amp * Math.sin(t * g.speed + g.phase);
  const jit = g.jitter * (Math.sin(t * 1.91 + g.phase * 2.3) + 0.5 * Math.sin(t * 0.53 + g.phase));
  return clamp(wave + jit, 0.02, 0.98);
}

function zoneColor(f) {
  if (f < 0.6) return GREEN;
  if (f < 0.8) return YELLOW;
  return RED;
}

function readoutText(g, f) {
  const v = f * g.max;
  return g.max < 10 ? v.toFixed(1) : String(Math.round(v));
}

function at(cx, cy, r, deg) {
  const a = rad(deg);
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}

function dot(id, x, y, size, color, glow, dur, curve) {
  return {
    id,
    widget: 'box',
    x: r1(x - size / 2),
    y: r1(y - size / 2),
    w: size,
    h: size,
    radius: size / 2,
    color,
    shadow: glow,
    duration: dur,
    curve,
  };
}

function tickDot(k, i, cx, cy) {
  const fi = i / (DOTS - 1);
  const [x, y] = at(cx, cy, TICK_R, START_DEG + SWEEP_DEG * fi);
  return dot(`g${k}_tick${i}`, x, y, TICK_SIZE, TICK_COLOR, 0, 1, 'linear');
}

function arcDot(k, i, cx, cy, f, dur, curve) {
  const fi = i / (DOTS - 1);
  const [x, y] = at(cx, cy, ARC_R, START_DEG + SWEEP_DEG * fi);
  const on = fi <= f + 1e-9;
  return dot(
    `g${k}_arc${i}`,
    x,
    y,
    ARC_SIZE,
    on ? zoneColor(fi) : DIM,
    on ? 10 : 0,
    dur,
    curve
  );
}

// Needle is a thin box whose centre sits halfway between the pivot (cx, cy)
// and the tip, so rotating the box about its own centre pivots it at the hub.
function needle(k, cx, cy, f, dur, curve) {
  const deg = START_DEG + SWEEP_DEG * f;
  const a = rad(deg);
  const mx = cx + (NEEDLE_L / 2) * Math.cos(a);
  const my = cy + (NEEDLE_L / 2) * Math.sin(a);
  return {
    id: `g${k}_needle`,
    widget: 'box',
    x: r1(mx - NEEDLE_L / 2),
    y: r1(my - NEEDLE_H / 2),
    w: NEEDLE_L,
    h: NEEDLE_H,
    radius: NEEDLE_H / 2,
    color: NEON,
    angle: deg / 360,
    shadow: 8,
    duration: dur,
    curve,
  };
}

function readout(k, cx, g, f, dur) {
  return {
    id: `g${k}_val`,
    widget: 'text',
    x: cx - 70,
    y: CY + 26,
    w: 140,
    h: 36,
    text: readoutText(g, f),
    fontSize: 26,
    textColor: zoneColor(f),
    duration: dur,
    curve: 'linear',
  };
}

export function init(state) {
  state.gauges = GAUGES.map((g) => ({ ...g }));

  const out = [
    {
      id: 'bg',
      widget: 'box',
      x: 0,
      y: 0,
      w: W,
      h: H,
      color: '#0b0d11',
      radius: 0,
      duration: 1,
      curve: 'linear',
    },
    {
      id: 'title',
      widget: 'text',
      x: 40,
      y: 30,
      w: 600,
      h: 36,
      text: 'DASHBOARD GAUGES',
      fontSize: 22,
      textColor: '#7ff7ff',
      duration: 1,
      curve: 'linear',
    },
  ];

  state.gauges.forEach((g, k) => {
    const cx = CX[k];
    const f = fractionAt(g, 0);

    out.push({
      id: `g${k}_ring`,
      widget: 'box',
      x: cx - RING_R,
      y: CY - RING_R,
      w: RING_R * 2,
      h: RING_R * 2,
      radius: RING_R,
      color: '#00000000',
      borderWidth: 3,
      borderColor: RING_COLOR,
      shadow: 10,
      duration: 1,
      curve: 'linear',
    });

    for (let i = 0; i < DOTS; i++) out.push(tickDot(k, i, cx, CY));
    for (let i = 0; i < DOTS; i++) out.push(arcDot(k, i, cx, CY, f, 400, 'easeOut'));

    out.push(needle(k, cx, CY, f, 700, 'easeOut'));
    out.push(readout(k, cx, g, f, 400));

    out.push({
      id: `g${k}_label`,
      widget: 'text',
      x: cx - 90,
      y: CY + RING_R + 14,
      w: 180,
      h: 22,
      text: g.label,
      fontSize: 13,
      textColor: LABEL_COLOR,
      duration: 1,
      curve: 'linear',
    });
  });

  return out;
}

export function step(state, tick) {
  const gauges = state.gauges || (state.gauges = GAUGES.map((g) => ({ ...g })));
  const out = [];

  gauges.forEach((g, k) => {
    const cx = CX[k];
    const f = fractionAt(g, tick);

    out.push(needle(k, cx, CY, f, 700, 'easeOut'));
    for (let i = 0; i < DOTS; i++) out.push(arcDot(k, i, cx, CY, f, 400, 'easeOut'));
    out.push(readout(k, cx, g, f, 400));
  });

  return out;
}
