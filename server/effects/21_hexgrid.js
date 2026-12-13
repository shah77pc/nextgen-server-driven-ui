export const meta = { id: 'hexgrid', label: 'Honeycomb Pulse' };

const CANVAS_W = 1000;
const CANVAS_H = 680;
const COLS = 10;
const ROWS = 7;
const DX = 88;            // horizontal cell spacing
const DY = 76;            // row spacing (~0.86 * DX)
const CELL = 80;          // base box size
const RADIUS = 27;        // ~1/3 of size, reads as hex-ish
const TURN = 1 / 12;      // rotation in turns
const DURATION = 700;
const CURVE = 'easeInOut';

const GRID_W = (COLS - 1) * DX + DX / 2 + CELL;
const GRID_H = (ROWS - 1) * DY + CELL;
const ORIGIN_X = (CANVAS_W - GRID_W) / 2;
const ORIGIN_Y = (CANVAS_H - GRID_H) / 2;

function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = h / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r = 0, g = 0, b = 0;
  if (hp < 1) { r = c; g = x; }
  else if (hp < 2) { r = x; g = c; }
  else if (hp < 3) { g = c; b = x; }
  else if (hp < 4) { g = x; b = c; }
  else if (hp < 5) { r = x; b = c; }
  else { r = c; b = x; }
  const m = l - c / 2;
  const to = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return '#' + to(r) + to(g) + to(b);
}

function nextRandom(state) {
  state.seed = (state.seed * 1664525 + 1013904223) >>> 0;
  return state.seed / 4294967296;
}

// Source orbits the canvas centre deterministically from tick.
function sourceAt(tick) {
  const a = tick * 0.25;
  return { x: 500 + 300 * Math.cos(a), y: 340 + 180 * Math.sin(a) };
}

// Brightness 0..1 from distance to the moving source: outward ripple plus a near-source glow.
function intensity(cell, source, tick) {
  const dx = cell.cx - source.x;
  const dy = cell.cy - source.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  const phase = d / 210 - tick * 0.22 + cell.jitter;
  const wave = Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * phase), 5);
  const near = Math.exp(-(d * d) / (2 * 120 * 120)) * 0.35;
  return Math.min(1, wave * 0.85 + near);
}

function cellComponent(cell, tick, source) {
  const b = intensity(cell, source, tick);
  const size = Math.round(CELL + b * 6);
  const hue = 40 - b * 18 + 10 * Math.sin(tick * 0.05 + cell.jitter * 10);
  const light = 0.05 + 0.55 * Math.pow(b, 1.5);
  return {
    id: cell.id,
    widget: 'box',
    x: Math.round(cell.cx - size / 2),
    y: Math.round(cell.cy - size / 2),
    w: size,
    h: size,
    color: hslToHex(hue, 0.95, light),
    opacity: +(0.35 + 0.65 * b).toFixed(2),
    shadow: Math.round(b * 28),
    radius: Math.round(size / 3),
    angle: TURN,
    borderWidth: 2,
    borderColor: hslToHex(hue, 0.9, Math.min(0.9, light + 0.2)),
    duration: DURATION,
    curve: CURVE,
  };
}

function buildCells(state) {
  state.cells = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      state.cells.push({
        id: `cell${r}_${c}`,
        cx: ORIGIN_X + CELL / 2 + c * DX + (r % 2) * (DX / 2),
        cy: ORIGIN_Y + CELL / 2 + r * DY,
        jitter: nextRandom(state) * 0.4,
      });
    }
  }
}

export function init(state) {
  state.seed = 20260311;
  buildCells(state);
  const source = sourceAt(0);

  const bg = {
    id: 'bg',
    widget: 'box',
    x: 0,
    y: 0,
    w: CANVAS_W,
    h: CANVAS_H,
    color: '#0b0802',
    radius: 0,
    opacity: 1,
    duration: DURATION,
    curve: CURVE,
  };

  const title = {
    id: 'title',
    widget: 'text',
    x: 0,
    y: 18,
    w: CANVAS_W,
    h: 44,
    text: 'HONEYCOMB PULSE',
    fontSize: 26,
    textColor: '#ffd27a',
    opacity: 0.9,
    duration: DURATION,
    curve: CURVE,
  };

  const cells = state.cells.map((cell) => cellComponent(cell, 0, source));
  return [bg, title, ...cells];
}

export function step(state, tick) {
  if (!state.cells) init(state);
  const source = sourceAt(tick);
  return state.cells.map((cell) => cellComponent(cell, tick, source));
}
