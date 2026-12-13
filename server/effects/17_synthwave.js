// 17_synthwave.js - "Synthwave Grid" server-driven UI effect.
// Canvas 1000 x 680. Horizon at y=300. Floor is a perspective grid that
// scrolls toward the viewer; horizontal lines recycle from bottom to horizon.

export const meta = { id: 'synthwave', label: 'Synthwave Grid' };

const W = 1000;
const H = 680;
const HORIZON = 300;
const SPAN = H - HORIZON; // 380
const CX = 500;

const N_H = 10;            // horizontal floor lines
const N_V = 14;            // vertical fan lines
const SCROLL = 0.05;       // depth units advanced per tick
const FRAME_MS = 700;      // one tick

const SKY_GRAD = ['#12002b', '#3d0b7a', '#ff2e88'];
const SUN_GRAD = ['#ffb300', '#ff2e88', '#ffe066'];
const SUN_BAND = '#2a0858';
const GROUND = '#12002b';
const H_COLOR = '#ff2bd6';  // magenta
const V_COLOR = '#00f0ff';  // cyan
const HORIZON_GLOW = '#ff6ec7';

// depth d in 0..1 -> screen y. Spacing compresses toward the horizon.
function depthToY(d) {
  return HORIZON + SPAN * d * d;
}

function hOpacity(d) {
  return Math.round((0.25 + 0.75 * d) * 1000) / 1000;
}

function round2(v) {
  return Math.round(v * 100) / 100;
}

function hLine(i, d, duration, curve) {
  const y = depthToY(d);
  return {
    id: `hLine${i}`,
    widget: 'box',
    x: 0,
    y: round2(y - 1),
    w: W,
    h: 2,
    color: H_COLOR,
    opacity: hOpacity(d),
    shadow: 12,
    duration,
    curve,
  };
}

// Vertical fan line from vanishing point (500,300) to bottom edge.
// Drawn as a thin box centred on the segment midpoint and rotated.
function vLine(j) {
  const k = j - (N_V - 1) / 2;          // -6.5 .. 6.5
  const bx = CX + k * 80;               // bottom x
  const dx = bx - CX;
  const len = Math.hypot(dx, SPAN);
  const mx = (CX + bx) / 2;
  const my = HORIZON + SPAN / 2;
  // Rotate a vertical box so its axis points from (CX,HORIZON) to (bx,H).
  const angle = Math.atan2(-dx, SPAN) / (2 * Math.PI); // turns
  return {
    id: `vLine${j}`,
    widget: 'box',
    x: round2(mx - 1),
    y: round2(my - len / 2),
    w: 2,
    h: round2(len),
    angle: Math.round(angle * 100000) / 100000,
    color: V_COLOR,
    opacity: 0.7,
    shadow: 10,
    duration: FRAME_MS,
    curve: 'easeOut',
  };
}

function sunComp(glow) {
  return {
    id: 'sun',
    widget: 'box',
    x: 390,
    y: 120,
    w: 220,
    h: 220,
    radius: 110,
    gradient: SUN_GRAD,
    shadow: glow,
    opacity: 1,
    duration: FRAME_MS,
    curve: 'easeInOut',
  };
}

function sunBand(i, y) {
  return {
    id: `sunBand${i}`,
    widget: 'box',
    x: 390,
    y,
    w: 220,
    h: 5,
    color: SUN_BAND,
    duration: FRAME_MS,
    curve: 'easeOut',
  };
}

export function init(state) {
  state.phase = 0.25;                   // scroll phase seed, 0..1
  state.prevD = [];                     // last depth per horizontal line
  for (let i = 0; i < N_H; i++) {
    state.prevD.push((i / N_H + state.phase) % 1);
  }

  const comps = [];

  // (1) Sky background, full canvas.
  comps.push({
    id: 'bg',
    widget: 'box',
    x: 0,
    y: 0,
    w: W,
    h: H,
    color: SKY_GRAD[0],
    gradient: SKY_GRAD,
    opacity: 1,
    duration: FRAME_MS,
    curve: 'easeOut',
  });

  // (2) Sun with retro banding, then floor covers its lower half.
  comps.push(sunComp(55));
  const bandYs = [200, 224, 248, 272];
  for (let i = 0; i < bandYs.length; i++) {
    comps.push(sunBand(i, bandYs[i]));
  }

  // Floor fill below horizon (hides sun bottom).
  comps.push({
    id: 'ground',
    widget: 'box',
    x: 0,
    y: HORIZON,
    w: W,
    h: H - HORIZON,
    color: GROUND,
    opacity: 1,
    duration: FRAME_MS,
    curve: 'easeOut',
  });

  // Horizon glow line.
  comps.push({
    id: 'horizon',
    widget: 'box',
    x: 0,
    y: HORIZON - 2,
    w: W,
    h: 4,
    color: HORIZON_GLOW,
    shadow: 20,
    opacity: 1,
    duration: FRAME_MS,
    curve: 'easeOut',
  });

  // (3) Perspective floor: horizontal lines.
  for (let i = 0; i < N_H; i++) {
    comps.push(hLine(i, state.prevD[i], FRAME_MS, 'linear'));
  }

  // (3) Perspective floor: vertical fan lines.
  for (let j = 0; j < N_V; j++) {
    comps.push(vLine(j));
  }

  return comps;
}

export function step(state, tick) {
  state.phase = (state.phase + SCROLL) % 1;

  const out = [];

  for (let i = 0; i < N_H; i++) {
    const d = (i / N_H + state.phase) % 1;
    // Depth wrapped from ~1 back to ~0: snap to horizon instead of
    // sweeping upward, so the line appears to recycle.
    const wrapped = d < state.prevD[i];
    state.prevD[i] = d;
    out.push(hLine(i, d, wrapped ? 1 : FRAME_MS, 'linear'));
  }

  // Subtle sun glow pulse.
  out.push(sunComp(50 + 15 * Math.sin(tick * 0.6)));

  return out;
}
