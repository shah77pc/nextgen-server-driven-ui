// 47_dashboard.js - "Live Dashboard" server-driven-UI effect.
// Pure ESM, no imports, no deps. Canvas 1000 x 680. Tick ~700 ms.

export const meta = { id: 'dashboard', label: 'Live Dashboard' };

const W = 1000;
const H = 680;
const ANIM = { duration: 600, curve: 'easeOut' };

const GREEN = '#00e676';
const RED = '#ff3d5a';
const TEXT_MAIN = '#e6edf7';
const TEXT_DIM = '#7d8aa0';

// KPI cards: 4 across the top
const CARD_X0 = 40;
const CARD_Y = 90;
const CARD_W = 220;
const CARD_H = 190;
const CARD_GAP = 20;

// Sparkline: row of small dots, y encodes history
const SPARK_N = 14;
const SPARK_STEP = 13;
const SPARK_DOT = 6;
const SPARK_TOP = 140;
const SPARK_H = 30;

// Bar chart: hourly traffic
const BAR_N = 10;
const BAR_X0 = 40;
const BAR_SLOT = 92;
const BAR_W = 56;
const BAR_BASE = 620;
const BAR_MIN = 40;
const BAR_MAX = 260;

const KPI_DEFS = [
  { label: 'REVENUE', base: 48200, min: 30000, max: 70000, step: 900, goodUp: true, accent: '#00f5d4',
    fmt: (v) => '$' + groupInt(Math.round(v)) },
  { label: 'ACTIVE USERS', base: 12840, min: 8000, max: 18000, step: 260, goodUp: true, accent: '#b388ff',
    fmt: (v) => groupInt(Math.round(v)) },
  { label: 'LATENCY MS', base: 84, min: 40, max: 180, step: 6, goodUp: false, accent: '#ffd60a',
    fmt: (v) => Math.round(v) + ' ms' },
  { label: 'ERRORS / MIN', base: 17, min: 0, max: 60, step: 3, goodUp: false, accent: '#ff3d7f',
    fmt: (v) => String(Math.round(v)) },
];

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

function groupInt(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// Random walk with mild mean reversion toward the KPI base.
function stepValue(v, def) {
  const next = v + (Math.random() - 0.5) * def.step * 2 + (def.base - v) * 0.03;
  return clamp(next, def.min, def.max);
}

function seedState(state) {
  state.kpis = KPI_DEFS.map((def) => {
    let v = def.base;
    const hist = [];
    for (let i = 0; i < SPARK_N; i++) {
      v = stepValue(v, def);
      hist.push(v);
    }
    return { value: v, hist };
  });
  state.bars = Array.from({ length: BAR_N }, () => 0.3 + Math.random() * 0.6);
}

function advance(state, tick) {
  state.kpis.forEach((s, k) => {
    s.value = stepValue(s.value, KPI_DEFS[k]);
    s.hist.push(s.value);
    while (s.hist.length > SPARK_N) s.hist.shift();
  });
  for (let j = 0; j < BAR_N; j++) {
    const target = 0.5 + 0.38 * Math.sin(tick * 0.25 + j * 0.6);
    const b = state.bars[j];
    state.bars[j] = clamp(b + (target - b) * 0.35 + (Math.random() - 0.5) * 0.08, 0.08, 1);
  }
}

function staticComps() {
  return [
    { id: 'bg', widget: 'box', x: 0, y: 0, w: W, h: H, radius: 0, color: '#0a0d12',
      gradient: ['#0a0d12', '#06080c'], opacity: 1 },
    { id: 'title', widget: 'text', x: 40, y: 26, w: 500, h: 36, text: 'LIVE METRICS',
      fontSize: 26, textColor: TEXT_MAIN },
    { id: 'chart_title', widget: 'text', x: 40, y: 292, w: 400, h: 22, text: 'TRAFFIC / HOUR',
      fontSize: 13, textColor: TEXT_DIM },
  ];
}

function liveComps(state, tick) {
  const out = [];

  out.push({
    id: 'rec', widget: 'text', x: 840, y: 30, w: 130, h: 30,
    text: '● REC', fontSize: 16, textColor: GREEN,
    opacity: tick % 2 === 0 ? 1 : 0.2, ...ANIM,
  });

  state.kpis.forEach((s, k) => {
    const def = KPI_DEFS[k];
    const x = CARD_X0 + k * (CARD_W + CARD_GAP);
    const y = CARD_Y;

    const ref = s.hist[0];
    const pct = ref ? ((s.value - ref) / ref) * 100 : 0;
    const up = pct >= 0;
    const good = up === def.goodUp;

    out.push({
      id: `card${k}_bg`, widget: 'box', x, y, w: CARD_W, h: CARD_H, radius: 16,
      gradient: ['#1a2332', '#0b1017'], color: '#121922', shadow: 18,
      borderWidth: 1, borderColor: '#38' + def.accent.slice(1), opacity: 1, ...ANIM,
    });
    out.push({
      id: `card${k}_label`, widget: 'text', x: x + 20, y: y + 18, w: 185, h: 22,
      text: def.label, fontSize: 13, textColor: TEXT_DIM, ...ANIM,
    });
    out.push({
      id: `card${k}_value`, widget: 'text', x: x + 20, y: y + 48, w: 185, h: 56,
      text: def.fmt(s.value), fontSize: 36, textColor: def.accent, ...ANIM,
    });
    out.push({
      id: `card${k}_delta`, widget: 'text', x: x + 20, y: y + 114, w: 185, h: 22,
      text: (up ? '▲ ' : '▼ ') + Math.abs(pct).toFixed(1) + '% / 14 ticks',
      fontSize: 14, textColor: good ? GREEN : RED, ...ANIM,
    });

    const lo = Math.min(...s.hist);
    const hi = Math.max(...s.hist);
    const range = hi - lo || 1;
    for (let i = 0; i < SPARK_N; i++) {
      const norm = (s.hist[i] - lo) / range;
      out.push({
        id: `spark${k}_d${i}`, widget: 'box',
        x: x + 20 + i * SPARK_STEP,
        y: y + SPARK_TOP + (1 - norm) * (SPARK_H - SPARK_DOT),
        w: SPARK_DOT, h: SPARK_DOT, radius: 3, color: def.accent,
        opacity: 0.3 + 0.7 * (i + 1) / SPARK_N, ...ANIM,
      });
    }
  });

  state.bars.forEach((b, j) => {
    const h = BAR_MIN + b * BAR_MAX;
    out.push({
      id: `bar${j}`, widget: 'box',
      x: BAR_X0 + j * BAR_SLOT + (BAR_SLOT - BAR_W) / 2,
      y: BAR_BASE - h, w: BAR_W, h, radius: 8,
      gradient: ['#00f5d4', '#1b3a5a'], color: '#00f5d4', shadow: 14, opacity: 1, ...ANIM,
    });
  });

  return out;
}

export function init(state) {
  seedState(state);
  return [...staticComps(), ...liveComps(state, 0)];
}

export function step(state, tick) {
  if (!state.kpis || !state.bars) seedState(state);
  advance(state, tick);
  return liveComps(state, tick);
}
