// Audio Equalizer effect: 40 vertical spectrum bars with layered sine motion.
// Pure ESM, no imports. Canvas 1000 x 680. Bars are anchored at BASE_Y:
// y is the TOP edge, so y = BASE_Y - h keeps the bottom fixed while h pulses.

export const meta = { id: 'equalizer', label: 'Audio Equalizer' };

const CANVAS_W = 1000;
const CANVAS_H = 680;
const BAR_COUNT = 40;
const SLOT = 22;
const BAR_W = 14;
const GRID_W = (BAR_COUNT - 1) * SLOT + BAR_W;
const X0 = Math.round((CANVAS_W - GRID_W) / 2);
const BASE_Y = 560;
const MIN_H = 24;
const MAX_H = 340;
const DURATION = 700;
const CURVE = 'easeOut';
const BAR_GRADIENT = ['#00e5ff', '#7b2cff', '#ff4fd8'];
const BG_GRADIENT = ['#05010f', '#12082a', '#02171f'];

function ensureSeed(state) {
  if (!Array.isArray(state.phase) || state.phase.length !== BAR_COUNT) {
    state.phase = [];
    state.phase2 = [];
    for (let i = 0; i < BAR_COUNT; i++) {
      state.phase.push(Math.random() * Math.PI * 2);
      state.phase2.push(Math.random() * Math.PI * 2);
    }
  }
}

// Layered sine field: a travelling wave (left-to-right ripple) plus a
// faster per-bar wobble and a slow global swell. Sum is in [-1, 1].
function barHeight(i, tick, state) {
  const a = state.phase[i];
  const b = state.phase2[i];
  const wave =
    0.55 * Math.sin(i * 0.42 - tick * 0.9 + a) +
    0.30 * Math.sin(i * 0.17 + tick * 1.7 + b) +
    0.15 * Math.sin(tick * 0.5 + i * 0.05 + a * 0.5);
  const norm = Math.min(1, Math.max(0, (wave + 1) / 2));
  return Math.round(MIN_H + (MAX_H - MIN_H) * norm);
}

function background() {
  return {
    id: 'bg',
    widget: 'box',
    x: 0,
    y: 0,
    w: CANVAS_W,
    h: CANVAS_H,
    gradient: BG_GRADIENT,
    radius: 0,
    opacity: 1,
    duration: DURATION,
    curve: CURVE,
  };
}

function title() {
  return {
    id: 'title',
    widget: 'text',
    x: 0,
    y: 50,
    w: CANVAS_W,
    h: 60,
    text: 'AUDIO EQUALIZER',
    fontSize: 34,
    textColor: '#bdf6ff',
    opacity: 0.95,
    duration: DURATION,
    curve: CURVE,
  };
}

function barComp(i, h) {
  const norm = (h - MIN_H) / (MAX_H - MIN_H);
  return {
    id: 'bar' + i,
    widget: 'box',
    x: X0 + i * SLOT,
    y: BASE_Y - h,
    w: BAR_W,
    h: h,
    gradient: BAR_GRADIENT,
    radius: 7,
    shadow: Math.round(6 + 18 * norm),
    opacity: 1,
    duration: DURATION,
    curve: CURVE,
  };
}

// Faint mirrored reflection hanging below the baseline.
function reflectionComp(i, h) {
  return {
    id: 'refl' + i,
    widget: 'box',
    x: X0 + i * SLOT,
    y: BASE_Y + 8,
    w: BAR_W,
    h: Math.round(h * 0.3),
    gradient: BAR_GRADIENT,
    radius: 7,
    opacity: 0.16,
    duration: DURATION,
    curve: CURVE,
  };
}

export function init(state) {
  ensureSeed(state);
  const comps = [background(), title()];
  for (let i = 0; i < BAR_COUNT; i++) {
    const h = barHeight(i, 0, state);
    comps.push(reflectionComp(i, h));
    comps.push(barComp(i, h));
  }
  return comps;
}

export function step(state, tick) {
  ensureSeed(state);
  const out = [];
  for (let i = 0; i < BAR_COUNT; i++) {
    const h = barHeight(i, tick, state);
    out.push(reflectionComp(i, h));
    out.push(barComp(i, h));
  }
  return out;
}
