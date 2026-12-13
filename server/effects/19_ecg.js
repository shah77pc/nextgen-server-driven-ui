// Heartbeat Monitor: phosphor-green ECG trace drawn as 64 dots on black.
// Pure ESM, no imports. Canvas 1000 x 680. Tick ~700 ms.

export const meta = { id: 'ecg', label: 'Heartbeat Monitor' };

const W = 1000;
const H = 680;
const N = 64;                 // trace dots p0..p63
const X0 = 60;                // leftmost dot x
const X1 = 940;               // rightmost dot x (scanner / leading edge)
const BASE_Y = 340;           // trace baseline
const AMP = 150;              // px per unit of ecg()
const CYCLE_DOTS = 24;        // dots spanning one full heartbeat cycle
const STEP = 1 / CYCLE_DOTS;  // phase units between neighbouring dots
const ADV = 0.2;              // phase advanced per tick (~5 ticks per beat)
const DOT = 7;                // dot diameter px
const DUR = 700;              // ms, matches tick
const CURVE = 'linear';
const GREEN = '#39ff88';
const SCAN = '#d8ffe8';
const DIM_GREEN = '#1f7a46';
const GRID = '#0d3a20';

const XS = [];
for (let i = 0; i < N; i++) XS.push(X0 + (i * (X1 - X0)) / (N - 1));

function frac(x) {
  return x - Math.floor(x);
}

function gauss(p, c, s) {
  const d = p - c;
  return Math.exp(-(d * d) / (2 * s * s));
}

// Piecewise ECG waveform over one cycle. phase is wrapped to [0,1).
// P wave, Q dip, big R spike, S dip, T wave. Output roughly in [-0.3, 1].
function ecg(phase) {
  const p = frac(phase);
  let v = 0;
  v += 0.12 * gauss(p, 0.12, 0.025); // P
  v -= 0.14 * gauss(p, 0.37, 0.009); // Q
  v += 1.0 * gauss(p, 0.42, 0.011);  // R
  v -= 0.22 * gauss(p, 0.47, 0.009); // S
  v += 0.26 * gauss(p, 0.66, 0.045); // T
  return v;
}

function r2(v) {
  return Math.round(v * 100) / 100;
}

// Beat pulse for the label: bright right after each beat clock wrap, decays.
function beatOpacity(phase) {
  const b = frac(phase);
  return r2(0.4 + 0.6 * Math.pow(1 - b, 3));
}

function dotComp(i, phase) {
  const x = XS[i];
  const y = BASE_Y - AMP * ecg(phase + i * STEP);
  const f = i / (N - 1);
  // Fade with distance behind the scanner (rightmost dot is brightest).
  const fade = 0.08 + 0.92 * Math.pow(f, 2.2);
  const scanner = i === N - 1;
  return {
    id: 'p' + i,
    widget: 'box',
    x: r2(x - DOT / 2),
    y: r2(y - DOT / 2),
    w: DOT,
    h: DOT,
    radius: DOT / 2,
    color: scanner ? SCAN : GREEN,
    opacity: r2(fade),
    shadow: scanner ? 22 : r2(4 + fade * 12),
    duration: DUR,
    curve: CURVE,
  };
}

function labelComp(phase) {
  return {
    id: 'bpm',
    widget: 'text',
    x: 40,
    y: 30,
    w: 280,
    h: 50,
    text: '♥ 72 BPM',
    fontSize: 30,
    textColor: GREEN,
    opacity: beatOpacity(phase),
    shadow: 10,
    duration: DUR,
    curve: CURVE,
  };
}

export function init(state) {
  state.phase0 = 0;
  state.phase = 0;
  const phase = state.phase0;

  const out = [];

  // Full-canvas background.
  out.push({
    id: 'bg',
    widget: 'box',
    x: 0,
    y: 0,
    w: W,
    h: H,
    color: '#000000',
    radius: 0,
    opacity: 1,
    duration: DUR,
    curve: CURVE,
  });

  // Faint grid: horizontal lines.
  const hLines = [170, 255, 340, 425, 510];
  for (let k = 0; k < hLines.length; k++) {
    const isBase = hLines[k] === BASE_Y;
    out.push({
      id: 'gh' + k,
      widget: 'box',
      x: 60,
      y: hLines[k],
      w: 880,
      h: 1,
      color: isBase ? '#145a30' : GRID,
      radius: 0,
      opacity: 0.8,
      duration: DUR,
      curve: CURVE,
    });
  }

  // Faint grid: vertical lines.
  for (let k = 0; k < 9; k++) {
    out.push({
      id: 'gv' + k,
      widget: 'box',
      x: 100 + k * 100,
      y: 120,
      w: 1,
      h: 440,
      color: GRID,
      radius: 0,
      opacity: 0.8,
      duration: DUR,
      curve: CURVE,
    });
  }

  // Trace dots.
  for (let i = 0; i < N; i++) out.push(dotComp(i, phase));

  // Chrome: BPM label, corner icon, lead caption.
  out.push(labelComp(phase));
  out.push({
    id: 'icon',
    widget: 'icon',
    x: 910,
    y: 32,
    w: 44,
    h: 44,
    icon: 'monitor_heart',
    color: GREEN,
    opacity: 0.9,
    shadow: 12,
    duration: DUR,
    curve: CURVE,
  });
  out.push({
    id: 'lead',
    widget: 'text',
    x: 40,
    y: 620,
    w: 160,
    h: 30,
    text: 'LEAD II',
    fontSize: 16,
    textColor: DIM_GREEN,
    opacity: 0.9,
    duration: DUR,
    curve: CURVE,
  });

  return out;
}

export function step(state, tick) {
  const t = Number.isFinite(tick) ? tick : 0;
  const base = Number.isFinite(state.phase0) ? state.phase0 : 0;
  const phase = base + t * ADV;
  state.phase = phase;

  const out = [];
  for (let i = 0; i < N; i++) out.push(dotComp(i, phase));
  out.push(labelComp(phase));
  return out;
}
