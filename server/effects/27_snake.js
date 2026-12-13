export const meta = { id: 'snake', label: 'Snake Swarm' };

const W = 1000;
const H = 680;
const SNAKE_COUNT = 3;
const SEGMENTS = 18;
const SPACING = 4;            // history entries between consecutive segments
const SPEED = 5;              // px per frame
const HEAD_SIZE = 34;
const TAIL_SIZE = 10;
const HIST_MAX = SEGMENTS * SPACING + 2;
const MARGIN = 140;           // wall-steering zone
const DURATION = 700;         // ms, matches frame interval
const CURVE = 'easeOut';
const START_HUES = [300, 185, 40];

// HSL (h in degrees, s/l in 0..1) to "#rrggbb"
function hueToHex(hDeg, s = 0.95, l = 0.55) {
  const h = (((hDeg % 360) + 360) % 360) / 360;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const channel = (t) => {
    let u = t - Math.floor(t);
    if (u < 1 / 6) return p + (q - p) * 6 * u;
    if (u < 1 / 2) return q;
    if (u < 2 / 3) return p + (q - p) * (2 / 3 - u) * 6;
    return p;
  };
  const r = Math.round(channel(h + 1 / 3) * 255);
  const g = Math.round(channel(h) * 255);
  const b = Math.round(channel(h - 1 / 3) * 255);
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

function wrapAngle(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

function makeSnake(k) {
  const sn = {
    head: { x: W * (0.25 + 0.25 * k), y: H * (0.3 + 0.2 * k) },
    dir: Math.random() * Math.PI * 2,
    hist: [],
    hue: START_HUES[k],
  };
  sn.hist.push({ x: sn.head.x, y: sn.head.y });
  // Pre-simulate so every segment has a full trail on frame 1.
  for (let i = 0; i < HIST_MAX; i++) moveSnake(sn);
  return sn;
}

// Random-walk the heading, steer toward center near walls, advance head,
// push new head position into history (newest first).
function moveSnake(sn) {
  sn.dir += (Math.random() * 2 - 1) * 0.18;

  const { x, y } = sn.head;
  const nearWall = x < MARGIN || x > W - MARGIN || y < MARGIN || y > H - MARGIN;
  if (nearWall) {
    const toCenter = Math.atan2(H / 2 - y, W / 2 - x);
    sn.dir += wrapAngle(toCenter - sn.dir) * 0.25;
  }
  sn.dir = wrapAngle(sn.dir);

  sn.head.x = clamp(x + Math.cos(sn.dir) * SPEED, 12, W - 12);
  sn.head.y = clamp(y + Math.sin(sn.dir) * SPEED, 12, H - 12);

  sn.hist.unshift({ x: sn.head.x, y: sn.head.y });
  if (sn.hist.length > HIST_MAX) sn.hist.length = HIST_MAX;
}

// Build segment components for one snake, tail first so the head draws on top.
function segmentsFor(sn, k) {
  const out = [];
  for (let i = SEGMENTS - 1; i >= 0; i--) {
    const pos = sn.hist[Math.min(i * SPACING, sn.hist.length - 1)];
    const t = 1 - i / (SEGMENTS - 1); // 1 at head, 0 at tail
    const size = Math.round(TAIL_SIZE + (HEAD_SIZE - TAIL_SIZE) * t);
    out.push({
      id: `s${k}_seg${i}`,
      widget: 'box',
      x: Math.round(pos.x - size / 2),
      y: Math.round(pos.y - size / 2),
      w: size,
      h: size,
      radius: size / 2,
      color: hueToHex(sn.hue + i * 3, 0.95, 0.3 + 0.28 * t),
      opacity: Number((0.35 + 0.65 * t).toFixed(2)),
      shadow: Math.round(6 + 18 * t),
      duration: DURATION,
      curve: CURVE,
    });
  }
  return out;
}

function background() {
  return {
    id: 'bg',
    widget: 'box',
    x: 0,
    y: 0,
    w: W,
    h: H,
    radius: 0,
    color: '#070a14',
    gradient: ['#0b0720', '#070a14', '#02030a'],
    opacity: 1,
    duration: DURATION,
    curve: CURVE,
  };
}

export function init(state) {
  state.snakes = [];
  for (let k = 0; k < SNAKE_COUNT; k++) state.snakes.push(makeSnake(k));

  const comps = [background()];
  state.snakes.forEach((sn, k) => comps.push(...segmentsFor(sn, k)));
  return comps;
}

export function step(state, _tick) {
  if (!state.snakes) init(state);

  const out = [];
  state.snakes.forEach((sn, k) => {
    sn.hue = (sn.hue + 0.8) % 360;
    moveSnake(sn);
    out.push(...segmentsFor(sn, k));
  });
  return out;
}
