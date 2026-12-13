// Bar Chart Race effect. Server-driven UI: components keyed by competitor identity,
// each frame re-sorts competitors by value and tweens bar y (rank), width (value) and labels.

export const meta = { id: 'barrace', label: 'Bar Chart Race' };

const CANVAS_W = 1000;
const CANVAS_H = 680;
const TOP = 110;
const ROW_H = 64;
const BAR_H = 44;
const BAR_X = 180;
const BAR_MAX_W = 680;
const DURATION = 700;
const CURVE = 'easeInOut';

const COMPETITORS = [
  { name: 'Aurora', color: '#ff4d6d' },
  { name: 'Blaze', color: '#ff9f1c' },
  { name: 'Comet', color: '#ffd166' },
  { name: 'Dynamo', color: '#06d6a0' },
  { name: 'Ember', color: '#118ab2' },
  { name: 'Falcon', color: '#7b2cbf' },
  { name: 'Glacier', color: '#4cc9f0' },
  { name: 'Helix', color: '#f72585' },
];

function rnd(a, b) {
  return a + Math.random() * (b - a);
}

// Darken a '#rrggbb' color by factor f (0..1) for gradient start.
function dim(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * f);
  const g = Math.round(((n >> 8) & 255) * f);
  const b = Math.round((n & 255) * f);
  return '#' + [r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('');
}

function formatValue(v) {
  return Math.round(v).toLocaleString('en-US');
}

function staticBg() {
  return {
    id: 'bg',
    widget: 'box',
    x: 0,
    y: 0,
    w: CANVAS_W,
    h: CANVAS_H,
    color: '#ff0b1020',
    gradient: ['#ff0b1020', '#ff1e293b'],
    radius: 0,
    duration: DURATION,
    curve: CURVE,
  };
}

function titleComponent() {
  return {
    id: 'title',
    widget: 'text',
    x: 20,
    y: 24,
    w: 600,
    h: 50,
    text: 'Bar Chart Race',
    fontSize: 32,
    textColor: '#ffffffff',
    duration: DURATION,
    curve: CURVE,
  };
}

function roundComponent(tick) {
  return {
    id: 'round',
    widget: 'text',
    x: 700,
    y: 30,
    w: 280,
    h: 36,
    text: 'Round ' + tick,
    fontSize: 22,
    textColor: '#ff94a3b8',
    duration: DURATION,
    curve: CURVE,
  };
}

// Builds bar, name and value components for all competitors, placed by rank.
function barComponents(state) {
  const items = state.items;
  const maxV = Math.max(1, ...items.map((it) => it.value));
  const order = items
    .map((_, k) => k)
    .sort((a, b) => items[b].value - items[a].value);

  const out = [];
  order.forEach((k, rank) => {
    const it = items[k];
    const y = TOP + rank * ROW_H;
    const w = Math.max(4, Math.round((it.value / maxV) * BAR_MAX_W));

    out.push({
      id: 'bar' + k,
      widget: 'box',
      x: BAR_X,
      y,
      w,
      h: BAR_H,
      color: it.color,
      gradient: [dim(it.color, 0.65), it.color],
      radius: 12,
      shadow: { color: '#66000000', blur: 10, offsetX: 0, offsetY: 4 },
      duration: DURATION,
      curve: CURVE,
    });

    out.push({
      id: 'name' + k,
      widget: 'text',
      x: 20,
      y,
      w: 150,
      h: BAR_H,
      text: it.name,
      fontSize: 18,
      textColor: '#ffffffff',
      duration: DURATION,
      curve: CURVE,
    });

    out.push({
      id: 'val' + k,
      widget: 'text',
      x: BAR_X + w + 10,
      y,
      w: 130,
      h: BAR_H,
      text: formatValue(it.value),
      fontSize: 18,
      textColor: '#ffe2e8f0',
      duration: DURATION,
      curve: CURVE,
    });
  });
  return out;
}

// Multiplicative random walk with a per-competitor growth rate that itself drifts.
function advance(state) {
  for (const it of state.items) {
    it.rate += rnd(-0.012, 0.012);
    it.rate = Math.min(0.09, Math.max(-0.02, it.rate));
    const noise = rnd(-0.02, 0.02);
    it.value = Math.max(20, it.value * (1 + it.rate + noise));
  }
}

export function init(state) {
  state.tick = 0;
  state.items = COMPETITORS.map((c) => ({
    name: c.name,
    color: c.color,
    value: rnd(100, 300),
    rate: rnd(0.0, 0.08),
  }));

  return [
    staticBg(),
    titleComponent(),
    roundComponent(0),
    ...barComponents(state),
  ];
}

export function step(state, tick) {
  state.tick = tick;
  advance(state);
  return [roundComponent(tick), ...barComponents(state)];
}
