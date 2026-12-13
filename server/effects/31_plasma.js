// Server-driven-UI effect: "Plasma Field".
// Classic demoscene plasma rendered as a 12 x 7 grid of colored tiles that covers a 1000 x 680 canvas.
// Pure ESM, no imports, no deps. Only fields allowed by the client contract are emitted.

export const meta = { id: 'plasma', label: 'Plasma Field' };

const CANVAS_W = 1000;
const CANVAS_H = 680;
const COLS = 12;
const ROWS = 7;
const TILE_W = 84;
const TILE_H = 98;
const RADIUS = 10;
const DURATION = 700;
const CURVE = 'easeInOut';
const BG_ID = 'bg';
const BG_COLOR = '#0b0b14';
const SATURATION = 0.9;
const LIGHTNESS = 0.55;

// Grid spacing so the first tile starts at x=0 / y=0 and the last ends at the canvas edge.
const STEP_X = (CANVAS_W - TILE_W) / (COLS - 1);
const STEP_Y = (CANVAS_H - TILE_H) / (ROWS - 1);

// HSL (h in degrees, s and l in 0..1) to "#rrggbb".
function hslToHex(h, s, l) {
  const hue = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = hue / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r = 0;
  let g = 0;
  let b = 0;
  if (hp < 1) {
    r = c; g = x; b = 0;
  } else if (hp < 2) {
    r = x; g = c; b = 0;
  } else if (hp < 3) {
    r = 0; g = c; b = x;
  } else if (hp < 4) {
    r = 0; g = x; b = c;
  } else if (hp < 5) {
    r = x; g = 0; b = c;
  } else {
    r = c; g = 0; b = x;
  }
  const m = l - c / 2;
  const toHex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return '#' + toHex(r) + toHex(g) + toHex(b);
}

// Classic plasma field value at point (cx, cy) and time t. Range roughly -4..4.
function plasmaValue(cx, cy, t) {
  return (
    Math.sin(cx * 0.02 + t) +
    Math.sin(cy * 0.03 + t) +
    Math.sin((cx + cy) * 0.02 + t) +
    Math.sin(Math.hypot(cx - 500, cy - 340) * 0.02 - t)
  );
}

function tileColor(cx, cy, t) {
  const v = plasmaValue(cx, cy, t);
  const hue = v * 45 + t * 20;
  return hslToHex(hue, SATURATION, LIGHTNESS);
}

function tileOpacity(c, r, t) {
  // Gentle pulse, kept within 0.8..1.0 so tiles stay vivid.
  return 0.9 + 0.1 * Math.sin(t * 1.5 + c * 0.6 + r * 0.9);
}

function glowColor(hex) {
  // Same hue, 50% alpha, for the tile shadow.
  return '#80' + hex.slice(1);
}

function buildCells() {
  const cells = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = c * STEP_X;
      const y = r * STEP_Y;
      cells.push({
        id: 't' + c + '_' + r,
        c,
        r,
        x,
        y,
        cx: x + TILE_W / 2,
        cy: y + TILE_H / 2,
      });
    }
  }
  return cells;
}

function buildTile(cell, t) {
  const color = tileColor(cell.cx, cell.cy, t);
  return {
    id: cell.id,
    widget: 'box',
    x: Math.round(cell.x),
    y: Math.round(cell.y),
    w: TILE_W,
    h: TILE_H,
    color,
    radius: RADIUS,
    opacity: Number(tileOpacity(cell.c, cell.r, t).toFixed(3)),
    shadow: 14,
    duration: DURATION,
    curve: CURVE,
  };
}

function ensureCells(state) {
  if (!Array.isArray(state.cells)) {
    state.cells = buildCells();
  }
  return state.cells;
}

export function init(state) {
  state.cells = buildCells();
  state.phase = 0;
  const t0 = 0;

  const scene = [
    {
      id: BG_ID,
      widget: 'box',
      x: 0,
      y: 0,
      w: CANVAS_W,
      h: CANVAS_H,
      color: BG_COLOR,
      radius: 0,
      opacity: 1,
      duration: DURATION,
      curve: CURVE,
    },
  ];

  for (const cell of state.cells) {
    scene.push(buildTile(cell, t0));
  }
  return scene;
}

export function step(state, tick) {
  const cells = ensureCells(state);
  const tk = Number.isFinite(tick) ? tick : 0;
  const t = tk * 0.3;
  state.phase = t;

  return cells.map((cell) => buildTile(cell, t));
}
