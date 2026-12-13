// Effect: Ripple Pond. Server-driven UI module. Canvas 1000 x 680.
// Each drop emits 3 concentric rings (bordered rounded boxes, no fill).
// Rings expand (easeOut), fade (opacity -> 0) and thin (borderWidth shrinks).
// Finished drops recycle to a new random point, tone and lifespan.

export const meta = { id: 'ripple', label: 'Ripple Pond' };

const W = 1000;
const H = 680;
const DROPS = 6;
const RINGS = 3;
const STAGGER = 2;          // ticks between ring starts inside one drop
const MIN_SIZE = 20;
const MAX_SIZE = 360;
const BORDER_MIN = 0.5;
const BORDER_MAX = 4;
const PEAK_OPACITY = 0.9;
const DURATION = 700;       // ms, matches ~700 ms frame
const CURVE = 'easeOut';

const HUES = [
  '#1fb5d6', // cyan
  '#29c5b8', // teal
  '#3fa9f5', // sky blue
  '#00d2ff', // bright cyan
  '#4fe0d0', // aqua
  '#2a7fd4', // water blue
  '#5fd3e6', // light cyan
];

function rnd(a, b) {
  return a + Math.random() * (b - a);
}

// Set a drop to a new random point, tone and lifespan.
// initial = true: start at random age so the pond is busy from frame one.
// initial = false: recycle; age -1 keeps rings hidden for one frame.
function seedDrop(d, initial) {
  d.cx = rnd(200, 800);
  d.cy = rnd(190, 490);
  d.hue = HUES[Math.floor(Math.random() * HUES.length)];
  d.lifespan = Math.round(rnd(7, 10));
  d.total = d.lifespan + (RINGS - 1) * STAGGER;
  d.age = initial ? Math.floor(rnd(0, d.total)) : -1;
  return d;
}

function ringComponent(d, r, id) {
  const local = d.age - r * STAGGER;
  let size = MIN_SIZE;
  let opacity = 0;
  let border = BORDER_MIN;

  if (local >= 0) {
    const p = Math.min(local / d.lifespan, 1);
    size = MIN_SIZE + p * (MAX_SIZE - MIN_SIZE);
    opacity = PEAK_OPACITY * (1 - p);
    border = BORDER_MIN + (BORDER_MAX - BORDER_MIN) * (1 - p);
  }

  return {
    id,
    widget: 'box',
    x: d.cx - size / 2,
    y: d.cy - size / 2,
    w: size,
    h: size,
    radius: size / 2,            // half width keeps it circular
    color: '#00000000',          // transparent fill: ring only
    borderWidth: border,
    borderColor: d.hue,
    opacity,
    duration: DURATION,
    curve: CURVE,
  };
}

function ringComponents(state) {
  const out = [];
  state.drops.forEach((d, i) => {
    for (let r = 0; r < RINGS; r++) {
      out.push(ringComponent(d, r, `d${i}r${r}`));
    }
  });
  return out;
}

function backgroundComponent() {
  return {
    id: 'bg',
    widget: 'box',
    x: 0,
    y: 0,
    w: W,
    h: H,
    radius: 0,
    color: '#0b1d3a',
    gradient: ['#050f24', '#0b2a4a', '#0a3d5c'],
    opacity: 1,
  };
}

export function init(state) {
  state.drops = [];
  for (let i = 0; i < DROPS; i++) {
    state.drops.push(seedDrop({}, true));
  }
  state.lastTick = 0;
  return [backgroundComponent(), ...ringComponents(state)];
}

export function step(state, tick) {
  if (!state.drops) init(state);

  // Advance once per elapsed tick (normally exactly one per frame).
  const last = typeof state.lastTick === 'number' ? state.lastTick : tick - 1;
  const steps = Math.max(1, tick - last);
  state.lastTick = tick;

  for (let s = 0; s < steps; s++) {
    for (const d of state.drops) {
      if (d.age >= d.total) {
        seedDrop(d, false);      // recycle; age is -1 so it stays hidden this frame
      } else {
        d.age += 1;
      }
    }
  }

  return ringComponents(state);
}
