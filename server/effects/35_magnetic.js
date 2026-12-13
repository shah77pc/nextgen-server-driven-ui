// Magnetic Field effect: iron filings align to a two-pole dipole field whose poles drift over time.
export const meta = { id: 'magnetic', label: 'Magnetic Field' };

const W = 1000;
const H = 680;
const COLS = 11;
const ROWS = 7;
const FIL_W = 26;
const FIL_H = 6;
const POLE_D = 22;
const DUR = 700;
const CURVE = 'easeInOut';
const STRENGTH_K = 3e4; // maps raw field magnitude to 0..1 strength
const MIN_R2 = 400;     // softens the 1/r^2 singularity (min effective r = 20 px)

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const r1 = (v) => Math.round(v * 10) / 10;
const r4 = (v) => Math.round(v * 10000) / 10000;

// hue (degrees), saturation 0..1, value 0..1 -> "#rrggbb"
function hsvToHex(h, s, v) {
  const hh = ((((h % 360) + 360) % 360) / 60);
  const c = v * s;
  const x = c * (1 - Math.abs((hh % 2) - 1));
  const m = v - c;
  let r = 0, g = 0, b = 0;
  if (hh < 1) { r = c; g = x; }
  else if (hh < 2) { r = x; g = c; }
  else if (hh < 3) { g = c; b = x; }
  else if (hh < 4) { g = x; b = c; }
  else if (hh < 5) { r = x; b = c; }
  else { r = c; b = x; }
  const hex = (n) => Math.round(clamp((n + m) * 255, 0, 255)).toString(16).padStart(2, '0');
  return '#' + hex(r) + hex(g) + hex(b);
}

function rgbHex(r, g, b) {
  const hex = (n) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0');
  return '#' + hex(r) + hex(g) + hex(b);
}

// strength 0..1 -> cool dim slate, through hot orange, to bright white-hot
function heatColor(s) {
  const cool = [40, 56, 96];
  const mid = [255, 96, 40];
  const hot = [255, 236, 170];
  const from = s < 0.5 ? cool : mid;
  const to = s < 0.5 ? mid : hot;
  const t = s < 0.5 ? s / 0.5 : (s - 0.5) / 0.5;
  return rgbHex(
    from[0] + (to[0] - from[0]) * t,
    from[1] + (to[1] - from[1]) * t,
    from[2] + (to[2] - from[2]) * t,
  );
}

// Poles orbit slowly; positions depend only on tick, so the motion is deterministic.
function polePos(tick) {
  const t = tick * 0.06;
  return {
    P: { x: 330 + 200 * Math.cos(t), y: 340 + 150 * Math.sin(t) },
    N: { x: 670 + 200 * Math.cos(t * 0.8 + 1.3), y: 340 + 150 * Math.sin(t * 0.8 + 1.3) },
  };
}

// Dipole field at (px, py): unit vector away from + pole (1/r^2) plus unit vector toward - pole (1/r^2).
function fieldAt(px, py, P, N) {
  const dx = px - P.x;
  const dy = py - P.y;
  const rp = Math.sqrt(dx * dx + dy * dy) || 1e-6;
  const rp2 = Math.max(rp * rp, MIN_R2);
  const ax = (dx / rp) / rp2;
  const ay = (dy / rp) / rp2;

  const ex = N.x - px;
  const ey = N.y - py;
  const rn = Math.sqrt(ex * ex + ey * ey) || 1e-6;
  const rn2 = Math.max(rn * rn, MIN_R2);
  const bx = (ex / rn) / rn2;
  const by = (ey / rn) / rn2;

  const fx = ax + bx;
  const fy = ay + by;
  const mag = Math.sqrt(fx * fx + fy * fy);
  return {
    angle: Math.atan2(fy, fx) / (2 * Math.PI), // turns
    s: 1 - Math.exp(-mag * STRENGTH_K),        // 0 weak .. 1 strong
  };
}

function bgComp() {
  return {
    id: 'bg', widget: 'box', x: 0, y: 0, w: W, h: H,
    color: '#05060a', radius: 0, opacity: 1,
    duration: DUR, curve: CURVE,
  };
}

function filingComp(cell, f) {
  const s = f.s;
  return {
    id: cell.id, widget: 'box',
    x: r1(cell.x - FIL_W / 2), y: r1(cell.y - FIL_H / 2),
    w: FIL_W, h: FIL_H, radius: 3,
    angle: r4(f.angle),
    color: heatColor(s),
    opacity: r1(0.25 + 0.75 * s),
    shadow: Math.round(2 + s * 14),
    duration: DUR, curve: CURVE,
  };
}

function poleComp(id, p, color) {
  return {
    id, widget: 'box',
    x: r1(p.x - POLE_D / 2), y: r1(p.y - POLE_D / 2),
    w: POLE_D, h: POLE_D, radius: POLE_D / 2,
    color, opacity: 1, shadow: 28,
    duration: DUR, curve: CURVE,
  };
}

const POS_COLOR = hsvToHex(0, 1, 1);      // red +
const NEG_COLOR = hsvToHex(220, 0.85, 1); // blue -

function frame(cells, tick) {
  const { P, N } = polePos(tick);
  const out = [];
  for (const cell of cells) {
    out.push(filingComp(cell, fieldAt(cell.x, cell.y, P, N)));
  }
  out.push(poleComp('poleP', P, POS_COLOR));
  out.push(poleComp('poleN', N, NEG_COLOR));
  return out;
}

export function init(state) {
  state.cells = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      state.cells.push({
        id: `f${c}_${r}`,
        c,
        r,
        x: 60 + c * 88,
        y: 50 + r * 100,
      });
    }
  }
  return [bgComp(), ...frame(state.cells, 0)];
}

export function step(state, tick) {
  if (!Array.isArray(state.cells)) init(state);
  return frame(state.cells, Number(tick) || 0);
}
