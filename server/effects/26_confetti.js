// Server-driven-UI effect: "Confetti Fall".
// Canvas 1000 x 680. Pure ESM, no imports, no deps.

export const meta = { id: 'confetti', label: 'Confetti Fall' };

const W = 1000;
const H = 680;
const N = 70;
const BOTTOM = 700;
const TOP_RESET = -20;
const FRAME_MS = 700;

const SHAPES = [
  [10, 16], // tall
  [6, 6],   // square
  [14, 4],  // long thin
];

function rnd(a, b) {
  return a + Math.random() * (b - a);
}

function wrapTurns(t) {
  return ((t % 1) + 1) % 1;
}

function hsvToHex(h, s, v) {
  const c = v * s;
  const hp = h / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r = 0, g = 0, b = 0;
  if (hp < 1) { r = c; g = x; }
  else if (hp < 2) { r = x; g = c; }
  else if (hp < 3) { g = c; b = x; }
  else if (hp < 4) { g = x; b = c; }
  else if (hp < 5) { r = x; b = c; }
  else { r = c; b = x; }
  const m = v - c;
  const hex = (n) => Math.round((n + m) * 255).toString(16).padStart(2, '0');
  return '#' + hex(r) + hex(g) + hex(b);
}

function randomColor() {
  // Full rainbow, bright and saturated.
  return hsvToHex(rnd(0, 360), rnd(0.85, 1), rnd(0.9, 1));
}

function randomSpin() {
  const mag = rnd(0.02, 0.09);
  return Math.random() < 0.5 ? -mag : mag;
}

function randomShape() {
  const s = SHAPES[Math.floor(Math.random() * SHAPES.length)];
  const j = () => rnd(0.85, 1.15);
  return { w: Math.round(s[0] * j()), h: Math.round(s[1] * j()) };
}

function makePiece(i, y) {
  const shape = randomShape();
  return {
    id: 'p' + i,
    w: shape.w,
    h: shape.h,
    baseX: rnd(0, W),
    amp: rnd(12, 40),          // sway width (px)
    phase: rnd(0, Math.PI * 2),
    sway: rnd(0.04, 0.1),      // sway speed (rad per tick)
    vy: rnd(5, 11),            // fall speed (px per tick)
    x: 0,
    y,
    angle: rnd(0, 1),          // turns
    spin: randomSpin(),        // turns per tick
    color: randomColor(),
    opacity: rnd(0.85, 1),
    flutter: 0,                // ticks remaining in flutter
  };
}

function boxComponent(p, extra) {
  return Object.assign(
    {
      id: p.id,
      widget: 'box',
      x: p.x,
      y: p.y,
      w: p.w,
      h: p.h,
      color: p.color,
      radius: 1,
      angle: p.angle,
      opacity: p.opacity,
      duration: FRAME_MS,
      curve: 'linear',
    },
    extra || {}
  );
}

export function init(state) {
  state.tick = 0;
  state.pieces = [];
  for (let i = 0; i < N; i++) {
    // Spread across the canvas so the shower is already running.
    const p = makePiece(i, rnd(TOP_RESET, H));
    p.x = p.baseX + Math.sin(p.phase) * p.amp;
    state.pieces.push(p);
  }

  const bg = {
    id: 'bg',
    widget: 'box',
    x: 0,
    y: 0,
    w: W,
    h: H,
    color: '#1a0b2e',
    radius: 0,
    opacity: 1,
    duration: FRAME_MS,
    curve: 'linear',
  };

  return [bg, ...state.pieces.map((p) => boxComponent(p))];
}

export function step(state, tick) {
  state.tick = tick;
  const out = [];

  for (const p of state.pieces) {
    let recycled = false;

    // Occasional flutter: slow the fall briefly and sway wider.
    if (p.flutter > 0) {
      p.flutter--;
    } else if (Math.random() < 0.012) {
      p.flutter = Math.round(rnd(12, 22));
    }
    const fluttering = p.flutter > 0;

    const vy = fluttering ? p.vy * 0.35 : p.vy;
    const swayMul = fluttering ? 1.8 : 1;

    p.y += vy;
    p.phase += p.sway * swayMul;
    p.angle = wrapTurns(p.angle + p.spin);

    if (p.y > BOTTOM) {
      // Recycle above the top with new x, color, spin, and shape.
      p.y = TOP_RESET;
      p.baseX = rnd(0, W);
      p.color = randomColor();
      p.spin = randomSpin();
      p.vy = rnd(5, 11);
      p.amp = rnd(12, 40);
      p.sway = rnd(0.04, 0.1);
      p.opacity = rnd(0.85, 1);
      const shape = randomShape();
      p.w = shape.w;
      p.h = shape.h;
      p.flutter = 0;
      recycled = true;
    }

    const amp = fluttering ? p.amp * 1.8 : p.amp;
    p.x = p.baseX + Math.sin(p.phase) * amp;

    if (recycled) {
      // Snap off-screen: a 1 ms tween so the piece does not streak across the canvas.
      out.push(
        boxComponent(p, {
          x: p.x,
          w: p.w,
          h: p.h,
          color: p.color,
          opacity: p.opacity,
          duration: 1,
        })
      );
    } else {
      out.push({
        id: p.id,
        x: p.x,
        y: p.y,
        angle: p.angle,
        opacity: p.opacity,
        duration: FRAME_MS,
        curve: 'linear',
      });
    }
  }

  return out;
}
