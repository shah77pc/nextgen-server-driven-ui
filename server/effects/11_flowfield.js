// Flow Field effect: particles drift along a layered-sine vector field.
// Pure ESM, no imports. Canvas 1000 x 680.

export const meta = { id: 'flowfield', label: 'Flow Field' };

const W = 1000;
const H = 680;
const COUNT = 80;
const TWO_PI = Math.PI * 2;
const SPEED = 5;
const DURATION = 650;
const CURVE = 'linear';
const PW = 12;
const PH = 3;
const EDGE_FADE = 60;

function round(v, digits = 1) {
  const f = Math.pow(10, digits);
  return Math.round(v * f) / f;
}

// Field angle in radians at (x, y) for the given tick.
function field(x, y, tick) {
  return TWO_PI * (Math.sin(x * 0.004 + tick * 0.03) + Math.cos(y * 0.004 - tick * 0.02));
}

// Unwrapped field angle -> hue 0..360. Modulo only for color, so box angle stays continuous.
function angleToHue(ang) {
  const a = ((ang % TWO_PI) + TWO_PI) % TWO_PI;
  return (a / TWO_PI) * 360;
}

// HSL (h in degrees, s and l in 0..1) -> "#rrggbb".
function hueToHex(hue, s, l) {
  const h = (((hue % 360) + 360) % 360) / 60;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs((h % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 1) { r = c; g = x; }
  else if (h < 2) { r = x; g = c; }
  else if (h < 3) { g = c; b = x; }
  else if (h < 4) { g = x; b = c; }
  else if (h < 5) { r = x; b = c; }
  else { r = c; b = x; }
  const to = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return '#' + to(r) + to(g) + to(b);
}

// Build one particle component. ang is the field angle (radians) at the particle's position.
function particleComp(i, p, ang) {
  // Fade near canvas edges so wrap-around is invisible.
  const edgeDist = Math.min(p.x, W - p.x, p.y, H - p.y);
  const opacity = Math.max(0, Math.min(1, edgeDist / EDGE_FADE));
  return {
    id: 'p' + i,
    widget: 'box',
    x: round(p.x - PW / 2, 1),
    y: round(p.y - PH / 2, 1),
    w: PW,
    h: PH,
    radius: 2,
    color: hueToHex(angleToHue(ang), 0.9, 0.62),
    angle: round(ang / TWO_PI, 4),
    shadow: 6,
    opacity: round(opacity, 3),
    duration: DURATION,
    curve: CURVE,
  };
}

export function init(state) {
  state.parts = [];
  for (let i = 0; i < COUNT; i++) {
    state.parts.push({ x: Math.random() * W, y: Math.random() * H });
  }
  state.tick = 0;

  const out = [
    {
      id: 'bg',
      widget: 'box',
      x: 0,
      y: 0,
      w: W,
      h: H,
      color: '#0b0f1a',
      radius: 0,
      opacity: 1,
      duration: DURATION,
      curve: CURVE,
    },
  ];
  state.parts.forEach((p, i) => {
    out.push(particleComp(i, p, field(p.x, p.y, 0)));
  });
  return out;
}

export function step(state, tick) {
  if (!state.parts) init(state);
  const out = [];
  state.parts.forEach((p, i) => {
    const ang = field(p.x, p.y, tick);
    p.x += Math.cos(ang) * SPEED;
    p.y += Math.sin(ang) * SPEED;
    // Wrap to opposite edge.
    if (p.x < 0) p.x += W;
    else if (p.x >= W) p.x -= W;
    if (p.y < 0) p.y += H;
    else if (p.y >= H) p.y -= H;
    out.push(particleComp(i, p, ang));
  });
  state.tick = tick;
  return out;
}
