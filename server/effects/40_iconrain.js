// Icon Cascade: glowing Material icons fall, sway and spin; recycled above the top.
export const meta = { id: 'iconrain', label: 'Icon Cascade' };

const W = 1000;
const H = 680;
const COUNT = 44;
const RECYCLE_Y = 700;
const FRAME_MS = 700;

const ICONS = [
  0xe88a, 0xe838, 0xe87d, 0xe8b8, 0xe8b6, 0xe2bd, 0xea0b,
  0xe63e, 0xe3af, 0xe0be, 0xe0f0, 0xeba5, 0xe405, 0xe91d,
  0xe539, 0xe87e, 0xe8f4, 0xe868, 0xe869, 0xe86f, 0xef76,
];

const COLORS = [
  '#ff4d6d', '#ffd166', '#06d6a0', '#4cc9f0',
  '#b388ff', '#ff9f1c', '#f72585', '#7bed9f',
];

function rand(a, b) {
  return a + Math.random() * (b - a);
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

function wrap1(v) {
  return ((v % 1) + 1) % 1;
}

// Give an item a fresh icon look and a start position (y is top edge).
function spawn(it, startY) {
  const size = Math.round(rand(28, 56));
  const depth = (size - 28) / 28; // 0 = far, 1 = near
  it.size = size;
  it.box = size + 10;
  it.icon = pick(ICONS);
  it.color = pick(COLORS);
  it.baseX = rand(20, W - it.box - 20);
  it.y = startY;
  it.vy = 6 + depth * 8 + rand(0, 2); // bigger = faster
  it.amp = rand(12, 36);
  it.phase = rand(0, Math.PI * 2);
  it.swayRate = rand(0.25, 0.6);
  it.angle = rand(0, 1);
  it.spin = rand(0.01, 0.04) * (Math.random() < 0.5 ? -1 : 1);
  it.glow = Math.round(6 + depth * 14); // bigger = more glow
  it.opacity = 0.7 + depth * 0.3;
}

function iconComponent(i, it, tick, duration) {
  const x = clamp(
    it.baseX + Math.sin(tick * it.swayRate + it.phase) * it.amp,
    0,
    W - it.box,
  );
  return {
    id: 'ic' + i,
    widget: 'icon',
    x: Math.round(x),
    y: Math.round(it.y),
    w: it.box,
    h: it.box,
    icon: it.icon,
    color: it.color,
    fontSize: it.size,
    angle: it.angle,
    opacity: it.opacity,
    shadow: it.glow,
    duration: duration,
    curve: 'linear',
  };
}

export function init(state) {
  state.tick = 0;
  state.items = [];
  for (let i = 0; i < COUNT; i++) {
    const it = {};
    spawn(it, rand(-40, H));
    state.items.push(it);
  }

  const out = [
    {
      id: 'bg',
      widget: 'box',
      x: 0,
      y: 0,
      w: W,
      h: H,
      color: '#ff0b0f1f',
      gradient: ['#ff070a16', '#ff161033', '#ff0b0f1f'],
      radius: 0,
      opacity: 1,
      duration: 1,
      curve: 'linear',
    },
    {
      id: 'title',
      widget: 'text',
      x: 40,
      y: 28,
      w: 400,
      h: 48,
      text: 'Icon Cascade',
      fontSize: 30,
      textColor: '#fff5f7ff',
      opacity: 0.9,
      duration: 1,
      curve: 'linear',
    },
  ];

  for (let i = 0; i < COUNT; i++) {
    out.push(iconComponent(i, state.items[i], 0, 1));
  }
  return out;
}

export function step(state, tick) {
  state.tick = tick;
  const out = [];
  for (let i = 0; i < state.items.length; i++) {
    const it = state.items[i];
    it.y += it.vy;
    it.angle = wrap1(it.angle + it.spin);

    let duration = FRAME_MS;
    if (it.y > RECYCLE_Y) {
      // Snap back above the top with a new icon, colour and size.
      spawn(it, -(it.size + 10) - rand(0, 80));
      duration = 1;
    }
    out.push(iconComponent(i, it, tick, duration));
  }
  return out;
}
