// 04_dnahelix.js
// Server-driven-UI effect: rotating DNA double helix on a dark gradient canvas.
// Pure ESM, no imports. Canvas 1000 x 680. Component ids are stable across init() and step().

export const meta = { id: 'dnahelix', label: 'DNA Helix' };

const W = 1000;
const H = 680;
const N = 24;                       // nodes per strand
const TOP = 70;
const BOTTOM = 610;
const SPACING = (BOTTOM - TOP) / (N - 1);
const CX = W / 2;
const AMP = 230;                    // horizontal amplitude of the helix
const TWIST = 0.42;                 // phase offset between consecutive nodes (radians)
const SPEED = 0.11;                 // phase advance per tick (radians)
const PHASE_START = 0;
const RUNG_EVERY = 3;               // a rung every 3rd row
const DUR = 700;                    // ms, matches ~700 ms frame cadence
const CURVE = 'easeInOut';

const STRAND_A = ['#22d3ee', '#3b82f6'];   // cyan -> blue
const STRAND_B = ['#f472b6', '#a855f7'];   // pink -> purple
const RUNG_COLOR = '#99bae6fd';

const r2 = (v) => Math.round(v * 100) / 100;

// Projects one node. angle drives x (sin) and depth (cos): front nodes (cos > 0) are larger and brighter.
function project(row, angle) {
  const y = TOP + row * SPACING;
  const s = Math.sin(angle);
  const z = Math.cos(angle);
  const depth = (z + 1) / 2;        // 0 = back, 1 = front
  return {
    x: CX + AMP * s,
    y,
    size: 10 + 8 * depth,           // 10..18 px
    opacity: 0.4 + 0.6 * depth,     // 0.4..1.0
    depth,
  };
}

function nodeComponent(id, p, grad) {
  const r = p.size / 2;
  return {
    id,
    widget: 'box',
    x: r2(p.x - r),
    y: r2(p.y - r),
    w: r2(p.size),
    h: r2(p.size),
    radius: r2(r),                  // circle
    color: grad[0],
    gradient: grad,
    opacity: r2(p.opacity),
    shadow: r2(6 + 10 * p.depth),   // glow scales with depth
    duration: DUR,
    curve: CURVE,
  };
}

function frame(phase) {
  const a = [];
  const b = [];
  for (let n = 0; n < N; n++) {
    const angleA = phase + n * TWIST;
    const angleB = angleA + Math.PI;  // strand B phase-shifted by PI (strands cross)
    a.push(project(n, angleA));
    b.push(project(n, angleB));
  }

  const out = [];
  for (let n = 0; n < N; n++) out.push(nodeComponent('a' + n, a[n], STRAND_A));
  for (let n = 0; n < N; n++) out.push(nodeComponent('b' + n, b[n], STRAND_B));

  // Rungs: thin boxes joining the two strand nodes on the same row.
  let k = 0;
  for (let n = 0; n < N; n += RUNG_EVERY, k++) {
    const pa = a[n];
    const pb = b[n];
    const left = Math.min(pa.x, pb.x);
    const width = Math.max(1, Math.abs(pa.x - pb.x));
    out.push({
      id: 'rung' + k,
      widget: 'box',
      x: r2(left),
      y: r2(pa.y - 1.5),
      w: r2(width),
      h: 3,
      radius: 1.5,
      color: RUNG_COLOR,
      opacity: r2(0.5 + 0.3 * ((pa.depth + pb.depth) / 2)),
      shadow: 4,
      duration: DUR,
      curve: CURVE,
    });
  }
  return out;
}

export function init(state) {
  state.phase0 = PHASE_START;
  state.speed = SPEED;

  const bg = {
    id: 'bg',
    widget: 'box',
    x: 0,
    y: 0,
    w: W,
    h: H,
    color: '#05070f',
    gradient: ['#05070f', '#14082a'],
    radius: 0,
    opacity: 1,
    duration: DUR,
    curve: CURVE,
  };

  const title = {
    id: 'title',
    widget: 'text',
    x: 40,
    y: 22,
    w: 420,
    h: 40,
    text: 'DNA Helix',
    fontSize: 22,
    textColor: '#e0f2fe',
    opacity: 0.9,
    duration: DUR,
    curve: CURVE,
  };

  return [bg, title, ...frame(state.phase0)];
}

export function step(state, tick) {
  const base = typeof state.phase0 === 'number' ? state.phase0 : PHASE_START;
  const speed = typeof state.speed === 'number' ? state.speed : SPEED;
  const phase = base + tick * speed;
  return frame(phase);
}
