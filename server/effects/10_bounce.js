// Effect: Bouncing Physics
// Server-driven UI effect module. Canvas 1000 x 680. Pure ESM, no imports.

export const meta = { id: 'bounce', label: 'Bouncing Physics' };

const W = 1000;
const H = 680;
const FLOOR_H = 8;
const N = 18;
const G = 0.6;          // gravity, px per frame^2
const REST = 0.84;      // restitution on bounce
const FRICTION = 0.985; // horizontal damping while on floor
const MAX_V = 45;       // velocity clamp, avoids tunnelling through walls
const DT_MS = 690;      // tween duration, matches ~700 ms frame interval
const KICK_EVERY = 60;  // periodic energy injection, in ticks

// HSL (hue in degrees, s/l in 0..1) -> "#rrggbb"
function hueToHex(hue, s, l) {
  const h = ((hue % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  const to = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return '#' + to(r) + to(g) + to(b);
}

// Launch a ball upward so it reaches roughly height h (px).
function kick(b, h) {
  b.vy = -Math.sqrt(2 * G * h);
}

function ballComponent(b) {
  const d = b.r * 2;
  return {
    id: b.id,
    widget: 'box',
    x: Math.round(b.x - b.r),
    y: Math.round(b.y - b.r),
    w: Math.round(d),
    h: Math.round(d),
    radius: Math.round(b.r),
    color: hueToHex(b.hue, 0.95, 0.6),
    shadow: Math.round(b.r * 0.9) + 6,
    duration: DT_MS,
    curve: 'linear',
  };
}

export function init(state) {
  state.balls = [];
  for (let i = 0; i < N; i++) {
    const r = 14 + Math.random() * 34;
    const x = r + Math.random() * (W - 2 * r);
    const y = r + Math.random() * (H - FLOOR_H - 2 * r) * 0.6;
    state.balls.push({
      id: 'ball' + i,
      x,
      y,
      vx: (Math.random() - 0.5) * 12,
      vy: Math.random() * 4,
      r,
      hue: (i * (360 / N) + Math.random() * 15) % 360,
    });
  }

  const out = [
    {
      id: 'bg',
      widget: 'box',
      x: 0,
      y: 0,
      w: W,
      h: H,
      radius: 0,
      color: '#0b0f1e',
      duration: DT_MS,
      curve: 'linear',
    },
    {
      id: 'floor',
      widget: 'box',
      x: 0,
      y: H - FLOOR_H,
      w: W,
      h: FLOOR_H,
      radius: 4,
      color: '#334155',
      duration: DT_MS,
      curve: 'linear',
    },
  ];
  for (const b of state.balls) out.push(ballComponent(b));
  return out;
}

export function step(state, tick) {
  if (!Array.isArray(state.balls)) init(state);
  const balls = state.balls;
  const floorY = H - FLOOR_H;

  // Periodic energy injection so the scene never settles.
  if (tick % KICK_EVERY === 0) {
    for (let k = 0; k < 6; k++) {
      const b = balls[Math.floor(Math.random() * balls.length)];
      kick(b, 150 + Math.random() * 300);
    }
  }

  for (const b of balls) {
    // Gravity, clamp, move.
    b.vy += G;
    if (b.vy > MAX_V) b.vy = MAX_V;
    if (b.vy < -MAX_V) b.vy = -MAX_V;
    if (b.vx > MAX_V) b.vx = MAX_V;
    if (b.vx < -MAX_V) b.vx = -MAX_V;
    b.x += b.vx;
    b.y += b.vy;

    // Left / right walls.
    if (b.x - b.r < 0) {
      b.x = b.r;
      b.vx = -b.vx * REST;
    } else if (b.x + b.r > W) {
      b.x = W - b.r;
      b.vx = -b.vx * REST;
    }

    // Ceiling.
    if (b.y - b.r < 0) {
      b.y = b.r;
      b.vy = Math.abs(b.vy) * REST;
    }

    // Floor (top edge of floor strip).
    if (b.y + b.r > floorY) {
      b.y = floorY - b.r;
      b.vy = -Math.abs(b.vy) * REST;
      b.vx *= FRICTION;
      // Ball nearly stopped on the floor: re-inject energy.
      if (Math.abs(b.vy) < 1.5) kick(b, 120 + Math.random() * 200);
    }

    b.hue = (b.hue + 0.6) % 360;
  }

  return balls.map(ballComponent);
}
