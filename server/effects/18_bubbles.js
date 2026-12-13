// Rising Bubbles: underwater bubbles drift up from the bottom and wobble sideways.
// Pure ESM, no imports. Canvas 1000 x 680.

export const meta = { id: 'bubbles', label: 'Rising Bubbles' };

const W = 1000;
const H = 680;
const COUNT = 36;

// Colors use #aarrggbb (alpha first). Translucent fill, bright rim.
const PALETTE = [
  { fill: '#2e00e5ff', rim: '#d900e5ff' }, // cyan
  { fill: '#2e00c9b1', rim: '#cc7fffd4' }, // teal
  { fill: '#2e3a86ff', rim: '#cc8ec5ff' }, // blue
  { fill: '#2e5ee6ff', rim: '#ccb3e6ff' }, // light blue
];

function rand(a, b) {
  return a + Math.random() * (b - a);
}

function round(v) {
  return Math.round(v * 10) / 10;
}

function bgComponent() {
  return {
    id: 'bg',
    widget: 'box',
    x: 0,
    y: 0,
    w: W,
    h: H,
    radius: 0,
    color: '#03161d',
    gradient: {
      colors: ['#000406', '#03161d', '#06323a'],
      stops: [0, 0.55, 1],
      begin: 'top',
      end: 'bottom',
    },
  };
}

// Random bubble state. startAnywhere spreads bubbles over the canvas at init.
function spawn(b, startAnywhere) {
  b.r = rand(7, 26); // radius; diameter 14..52
  b.baseX = rand(b.r, W - b.r);
  b.amp = rand(6, 26); // sideways wobble amplitude
  b.wob = rand(0.35, 0.9); // wobble angular speed per tick
  b.phase = rand(0, Math.PI * 2);
  b.speed = 2 + (b.r / 26) * 6 + rand(0, 1.5); // px per tick, bigger = faster
  b.shimmerPhase = rand(0, Math.PI * 2);
  b.shimmerAmt = rand(0.02, 0.045);
  b.pal = PALETTE[Math.floor(Math.random() * PALETTE.length)];
  b.cy = startAnywhere ? rand(-b.r, H + b.r) : H + b.r + rand(0, 80);
  return b;
}

function seed() {
  const list = [];
  for (let i = 0; i < COUNT; i++) {
    list.push(spawn({ id: 'b' + i }, true));
  }
  return list;
}

function bubbleComponent(b, tick) {
  const shimmer = 1 + b.shimmerAmt * Math.sin(tick * 0.8 + b.shimmerPhase);
  const r = b.r * shimmer;
  const cx = b.baseX + b.amp * Math.sin(tick * b.wob + b.phase);
  return {
    id: b.id,
    widget: 'box',
    x: round(cx - r),
    y: round(b.cy - r),
    w: round(r * 2),
    h: round(r * 2),
    radius: round(r),
    color: b.pal.fill,
    borderColor: b.pal.rim,
    borderWidth: round(1.5 + b.r * 0.04),
    shadow: round(8 + b.r * 0.6),
    duration: 700,
    curve: 'linear',
  };
}

export function init(state) {
  state.bubbles = seed();
  return [bgComponent(), ...state.bubbles.map((b) => bubbleComponent(b, 0))];
}

export function step(state, tick) {
  if (!state.bubbles) state.bubbles = seed();

  for (const b of state.bubbles) {
    b.cy -= b.speed;
    // Fully above the top edge: recycle to the bottom with new random traits.
    if (b.cy + b.r < 0) {
      spawn(b, false);
    }
  }

  return [...state.bubbles.map((b) => bubbleComponent(b, tick))];
}
