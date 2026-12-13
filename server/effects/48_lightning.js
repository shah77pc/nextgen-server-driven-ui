// Tesla Arcs: crackling electric bolts between two electrodes.
// Pure ESM, no imports. Canvas 1000 x 680.
// Segment = thin rotated box: centre at segment midpoint, w = length, h ~ 3-4,
// angle = atan2(dy, dx) / (2 * PI) turns. Box x/y is the top-left of the unrotated box.

export const meta = { id: 'lightning', label: 'Tesla Arcs' };

const W = 1000;
const H = 680;
const BG = '#05060d';
const POOL = 60;            // segment boxes seg0..seg59
const REGEN_EVERY = 2;      // regenerate bolt paths every N ticks (snap frames)
const FLICKER_MS = 200;     // tween for non-regen frames
const ORB_R = 26;
const TWO_PI = Math.PI * 2;
const ORB_A = { x: 390, y: 300 };
const ORB_B = { x: 610, y: 300 };
const MAIN_COLORS = ['#ffffff', '#e6f5ff', '#bfe6ff'];
const BRANCH_COLORS = ['#9bd8ff', '#4fb3ff'];

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const r2 = (v) => Math.round(v * 100) / 100;
const r4 = (v) => Math.round(v * 10000) / 10000;

// Jagged polyline from a toward b in n points total.
// Each step moves toward b with a random perpendicular jitter; last point lands on b.
function jaggedPath(a, b, n, jitter) {
  const pts = [{ x: a.x, y: a.y }];
  let cx = a.x;
  let cy = a.y;
  for (let i = 1; i < n; i++) {
    const dx = b.x - cx;
    const dy = b.y - cy;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;
    const px = -uy;
    const py = ux;
    const stepLen = dist / (n - i);
    let nx;
    let ny;
    if (i === n - 1) {
      nx = b.x;
      ny = b.y;
    } else {
      const j = rnd(-jitter, jitter);
      nx = cx + ux * stepLen + px * j;
      ny = cy + uy * stepLen + py * j;
    }
    pts.push({ x: nx, y: ny });
    cx = nx;
    cy = ny;
  }
  return pts;
}

// One bolt: main jagged path plus an optional forked branch from a midpoint.
function makeBolt(from, to, n, branchChance) {
  const len = Math.hypot(to.x - from.x, to.y - from.y);
  const main = jaggedPath(from, to, n, Math.min(55, len * 0.12));
  let branch = null;
  if (Math.random() < branchChance) {
    const m = 2 + Math.floor(Math.random() * (main.length - 4)); // index 2..n-3
    const start = main[m];
    const base = Math.atan2(to.y - from.y, to.x - from.x);
    const ang = base + rnd(-1.0, 1.0);
    const L = rnd(90, 170);
    const end = {
      x: clamp(start.x + Math.cos(ang) * L, 0, W),
      y: clamp(start.y + Math.sin(ang) * L, 0, H),
    };
    branch = jaggedPath(start, end, 4 + Math.floor(Math.random() * 2), 20);
  }
  return { main, branch };
}

function addSegs(pool, pts, gain, isBranch) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    pool.push({
      cx: (a.x + b.x) / 2,
      cy: (a.y + b.y) / 2,
      len: Math.max(1, Math.hypot(dx, dy)),
      angle: Math.atan2(dy, dx) / TWO_PI,
      thick: isBranch ? 2.5 : 3.5,
      color: isBranch ? pick(BRANCH_COLORS) : pick(MAIN_COLORS),
      gain,
      glow: isBranch ? 16 : 24,
    });
  }
}

function buildPool(bolts) {
  const pool = [];
  for (const bolt of bolts) {
    addSegs(pool, bolt.main, 1, false);
    if (bolt.branch) addSegs(pool, bolt.branch, 0.7, true);
  }
  return pool.slice(0, POOL);
}

// Rebuild all bolt paths and targets. Stored in state.
function regenerate(state) {
  const targets = [
    { x: rnd(60, W - 60), y: rnd(60, H - 60) },
    { x: rnd(60, W - 60), y: rnd(60, H - 60) },
    { x: ORB_B.x + rnd(-60, 60), y: ORB_B.y + rnd(-180, 180) },
  ];
  const bolts = [
    makeBolt(ORB_A, targets[0], 12 + Math.floor(Math.random() * 5), 0.6),
    makeBolt(ORB_B, targets[1], 12 + Math.floor(Math.random() * 5), 0.6),
    makeBolt(ORB_A, targets[2], 12 + Math.floor(Math.random() * 5), 0.4),
  ];
  state.targets = targets;
  state.bolts = bolts;
  state.pool = buildPool(bolts);
}

function orbComponents(tick) {
  const pulse = 0.5 + 0.5 * Math.sin(tick * 0.9);
  const r = ORB_R + pulse * 7;
  return [ORB_A, ORB_B].map((o, i) => ({
    id: 'orb' + (i + 1),
    widget: 'box',
    x: r2(o.x - r),
    y: r2(o.y - r),
    w: r2(r * 2),
    h: r2(r * 2),
    radius: r2(r),
    color: '#e8f7ff',
    opacity: r2(0.75 + 0.25 * pulse),
    shadow: r2(28 + 30 * pulse),
    duration: 300,
    curve: 'easeInOut',
  }));
}

// Segment components for the pool. On regen frames durations are 1 (snap).
function segComponents(state, regen) {
  const out = [];
  const dur = regen ? 1 : FLICKER_MS;
  for (let i = 0; i < POOL; i++) {
    const s = state.pool[i];
    const id = 'seg' + i;
    if (!s) {
      out.push({ id, widget: 'box', x: -40, y: -40, w: 2, h: 2, opacity: 0, duration: dur, curve: 'linear' });
      continue;
    }
    const flick = Math.random() < 0.12 ? 0 : rnd(0.5, 1); // random dropouts
    out.push({
      id,
      widget: 'box',
      x: r2(s.cx - s.len / 2),
      y: r2(s.cy - s.thick / 2),
      w: r2(s.len),
      h: s.thick,
      angle: r4(s.angle),
      radius: s.thick / 2,
      color: s.color,
      opacity: r2(flick * s.gain),
      shadow: r2(s.glow * rnd(0.7, 1.2)),
      duration: dur,
      curve: 'linear',
    });
  }
  return out;
}

export function init(state) {
  regenerate(state);
  const bg = {
    id: 'bg',
    widget: 'box',
    x: 0,
    y: 0,
    w: W,
    h: H,
    color: BG,
    radius: 0,
    opacity: 1,
    duration: 1,
    curve: 'linear',
  };
  return [bg, ...orbComponents(0), ...segComponents(state, true)];
}

export function step(state, tick) {
  if (!state.pool) regenerate(state);
  const regen = tick % REGEN_EVERY === 0;
  if (regen) regenerate(state);
  return [...orbComponents(tick), ...segComponents(state, regen)];
}
