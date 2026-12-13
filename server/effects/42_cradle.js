// Newton's Cradle: server-driven-UI effect module (pure ESM, no deps).
// Canvas 1000x680. Angles are radians internally. The `angle` field is in turns.
// Gradient object shape assumed: { type, colors, stops }.

export const meta = { id: 'cradle', label: "Newton's Cradle" };

const W = 1000;
const H = 680;
const N = 5;
const PIVOT_Y = 140;
const STRING_LEN = 300;
const BALL_D = 60;
const BALL_R = BALL_D / 2;
const PIVOT_SPACING = 100;
const CENTER_X = W / 2;
const SWING_AMP = 0.6;     // max swing in radians (about 34 degrees)
const PHASE_STEP = 0.9;    // radians of phase per tick
const DURATION = 700;      // ms, one frame
const CURVE = 'easeInOut';
const TWO_PI = Math.PI * 2;

const METAL = {
  type: 'linear',
  colors: ['#f7f9fc', '#a7b0bb', '#eef2f7', '#5f6873'],
  stops: [0, 0.35, 0.7, 1],
};
const BG_GRAD = { type: 'linear', colors: ['#1f242b', '#0c0e11'], stops: [0, 1] };
const VIG_GRAD = { type: 'radial', colors: ['#00000000', '#000000d9'], stops: [0.45, 1] };
const BAR_GRAD = { type: 'linear', colors: ['#5a616b', '#2c3038'], stops: [0, 1] };

const r = (v) => Math.round(v * 100) / 100;
const r4 = (v) => Math.round(v * 10000) / 10000;

function pivotXs() {
  const xs = [];
  for (let k = 0; k < N; k++) xs.push(CENTER_X + (k - (N - 1) / 2) * PIVOT_SPACING);
  return xs;
}

// Driving function. Left ball swings out on the positive half-cycle, right ball on the
// negative half. Middle balls stay near 0 and only jiggle near impact (sin ~ 0).
function anglesFor(phase) {
  const s = Math.sin(phase);
  const a = new Array(N).fill(0);
  a[0] = -SWING_AMP * Math.max(0, s);
  a[N - 1] = SWING_AMP * Math.max(0, -s);
  const impact = Math.exp(-12 * s * s);
  for (let k = 1; k < N - 1; k++) {
    a[k] = 0.03 * impact * Math.sin(phase * 4) * (k % 2 ? 1 : -1);
  }
  return a;
}

// String: thin vertical box centred on the midpoint of pivot -> ball.
// Vertical box rotated by phi (clockwise positive) maps (0,1) to (-sin phi, cos phi).
// Setting phi = -theta gives direction (sin theta, cos theta), matching the ball offset.
function stringComp(id, px, theta) {
  const mx = px + (STRING_LEN / 2) * Math.sin(theta);
  const my = PIVOT_Y + (STRING_LEN / 2) * Math.cos(theta);
  return {
    id,
    widget: 'box',
    x: r(mx - 1.5),
    y: r(my - STRING_LEN / 2),
    w: 3,
    h: STRING_LEN,
    color: '#c9ced6',
    radius: 1.5,
    angle: r4(-theta / TWO_PI),
    duration: DURATION,
    curve: CURVE,
  };
}

// Ball: round metallic box, radius = half size, glow shadow.
function ballComp(id, px, theta) {
  const cx = px + STRING_LEN * Math.sin(theta);
  const cy = PIVOT_Y + STRING_LEN * Math.cos(theta);
  return {
    id,
    widget: 'box',
    x: r(cx - BALL_R),
    y: r(cy - BALL_R),
    w: BALL_D,
    h: BALL_D,
    radius: BALL_R,
    color: '#c0c7d0',
    gradient: METAL,
    shadow: 14,
    borderWidth: 1,
    borderColor: '#3d434c',
    duration: DURATION,
    curve: CURVE,
  };
}

function frame(state, phase) {
  const xs = state.pivots;
  const th = anglesFor(phase);
  const out = [];
  for (let k = 0; k < N; k++) out.push(stringComp(`str${k}`, xs[k], th[k]));
  for (let k = 0; k < N; k++) out.push(ballComp(`ball${k}`, xs[k], th[k]));
  return out;
}

export function init(state) {
  state.pivots = pivotXs();
  const out = [
    { id: 'bg', widget: 'box', x: 0, y: 0, w: W, h: H, color: '#0c0e11', gradient: BG_GRAD },
    { id: 'vig', widget: 'box', x: 0, y: 0, w: W, h: H, color: '#00000000', gradient: VIG_GRAD },
    {
      id: 'bar',
      widget: 'box',
      x: 200,
      y: PIVOT_Y - 28,
      w: 600,
      h: 28,
      radius: 8,
      color: '#3a3f47',
      gradient: BAR_GRAD,
      shadow: 6,
    },
  ];
  for (let k = 0; k < N; k++) {
    out.push({
      id: `pivot${k}`,
      widget: 'box',
      x: r(state.pivots[k] - 7),
      y: PIVOT_Y - 7,
      w: 14,
      h: 14,
      radius: 7,
      color: '#2a2e35',
      borderWidth: 1,
      borderColor: '#8d96a1',
    });
  }
  return out.concat(frame(state, 0));
}

export function step(state, tick) {
  if (!state.pivots) state.pivots = pivotXs();
  return frame(state, tick * PHASE_STEP);
}
