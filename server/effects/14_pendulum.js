// 14_pendulum.js - "Pendulum Wave" server-driven-UI effect.
// Canvas 1000 x 680. Pure ESM, no imports, no deps.
//
// Physics: pendulum k completes (N0 + k) swings every CYCLE ticks, so all
// bobs start in phase, drift into a travelling wave, go chaotic, and realign
// at tick CYCLE. Lengths follow L ~ 1/f^2 (same g for every pendulum).
//
// Rotation convention for string boxes: `angle` is in turns, positive =
// clockwise on screen. A vertical box rotated by -theta points along
// (sin theta, cos theta), i.e. from the pivot toward the bob.

export const meta = { id: 'pendulum', label: 'Pendulum Wave' };

const W = 1000;
const H = 680;
const N = 24;                 // pendulum count
const PIVOT_Y = 100;          // pivot line (top bar centre)
const PIVOT_X0 = 80;          // first pivot x
const PIVOT_X1 = 920;         // last pivot x
const BOB_R = 13;             // bob radius (px)
const N0 = 40;                // swings per cycle for pendulum 0
const CYCLE = 240;            // ticks per full realignment (~168 s at ~700 ms/tick)
const MAX_SWING = 0.32;       // max swing amplitude (radians, ~18 deg)
const L_MAX = 520;            // length of pendulum 0 (px)
const DURATION = 700;         // ms, matches one tick
const CURVE = 'easeInOut';

function round(v) {
  return Math.round(v * 100) / 100;
}

// hue in degrees, s and l in 0..1 -> "#rrggbb"
function hslToHex(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r = 0;
  let g = 0;
  let b = 0;
  if (hp < 1) { r = c; g = x; }
  else if (hp < 2) { r = x; g = c; }
  else if (hp < 3) { g = c; b = x; }
  else if (hp < 4) { g = x; b = c; }
  else if (hp < 5) { r = x; b = c; }
  else { r = c; b = x; }
  const m = l - c / 2;
  const hex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return '#' + hex(r) + hex(g) + hex(b);
}

function seed() {
  const pendulums = [];
  for (let k = 0; k < N; k++) {
    const freq = (N0 + k) / CYCLE;                  // cycles per tick
    const len = L_MAX * Math.pow(N0 / (N0 + k), 2); // L ~ 1/f^2
    pendulums.push({
      k,
      freq,
      len,
      pivotX: PIVOT_X0 + (k * (PIVOT_X1 - PIVOT_X0)) / (N - 1),
      phase: 0,
      color: hslToHex((k * 300) / (N - 1), 0.85, 0.6),
    });
  }
  return pendulums;
}

function scene(state, tick) {
  const out = [];
  // Strings first so bobs draw on top.
  for (const p of state.pendulums) {
    const theta = MAX_SWING * Math.cos(2 * Math.PI * p.freq * tick + p.phase);
    const s = Math.sin(theta);
    const c = Math.cos(theta);
    const mx = p.pivotX + (p.len / 2) * s;
    const my = PIVOT_Y + (p.len / 2) * c;
    out.push({
      id: 'str' + p.k,
      widget: 'box',
      x: round(mx - 1),
      y: round(my - p.len / 2),
      w: 2,
      h: round(p.len),
      radius: 1,
      color: '#66ffffff',
      angle: round(-theta / (2 * Math.PI)),
      duration: DURATION,
      curve: CURVE,
    });
  }
  for (const p of state.pendulums) {
    const theta = MAX_SWING * Math.cos(2 * Math.PI * p.freq * tick + p.phase);
    const bx = p.pivotX + p.len * Math.sin(theta);
    const by = PIVOT_Y + p.len * Math.cos(theta);
    out.push({
      id: 'bob' + p.k,
      widget: 'box',
      x: round(bx - BOB_R),
      y: round(by - BOB_R),
      w: BOB_R * 2,
      h: BOB_R * 2,
      radius: BOB_R,
      color: p.color,
      shadow: 14,
      opacity: 1,
      duration: DURATION,
      curve: CURVE,
    });
  }
  return out;
}

export function init(state) {
  state.pendulums = seed();
  return [
    { id: 'bg', widget: 'box', x: 0, y: 0, w: W, h: H, radius: 0, color: '#ff070a14' },
    { id: 'bar', widget: 'box', x: 60, y: PIVOT_Y - 6, w: 880, h: 12, radius: 6, color: '#ff8a94a6' },
    { id: 'title', widget: 'text', x: 0, y: 24, w: W, h: 40, text: 'Pendulum Wave', fontSize: 28, textColor: '#ffe6ebf5' },
    ...scene(state, 0),
  ];
}

export function step(state, tick) {
  if (!state.pendulums) state.pendulums = seed();
  return scene(state, tick);
}
