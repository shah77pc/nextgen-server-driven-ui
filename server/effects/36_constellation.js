// Constellation Net: drifting particle network. Nodes bounce inside a 1000x680 canvas;
// the closest node pairs under THRESHOLD are drawn as thin rotated edge boxes.

export const meta = { id: 'constellation', label: 'Constellation Net' };

const W = 1000;
const H = 680;
const NODE_COUNT = 26;
const EDGE_COUNT = 40;
const THRESHOLD = 190;      // max distance (px) for an edge
const NODE_SIZE = 6;
const NODE_SHADOW = 12;     // glow blur px
const EDGE_H = 2;
const EDGE_COLOR = '#4cc9f0';
const EDGE_MAX_OPACITY = 0.6;
const BG_COLOR = '#05070d';
const PALETTE = ['#7fdbff', '#4cc9f0', '#a8e6ff', '#ffffff', '#3a86ff'];
const TICK_MS = 700;
const SPEED = 1.0;          // max px per frame per axis

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function seedNodes() {
  const nodes = [];
  for (let i = 0; i < NODE_COUNT; i++) {
    nodes.push({
      x: rand(20, W - 20),
      y: rand(20, H - 20),
      vx: rand(-SPEED, SPEED),
      vy: rand(-SPEED, SPEED),
      color: PALETTE[i % PALETTE.length],
    });
  }
  return nodes;
}

function advance(nodes) {
  for (const n of nodes) {
    n.x += n.vx;
    n.y += n.vy;
    if (n.x < 0) { n.x = -n.x; n.vx = -n.vx; }
    else if (n.x > W) { n.x = 2 * W - n.x; n.vx = -n.vx; }
    if (n.y < 0) { n.y = -n.y; n.vy = -n.vy; }
    else if (n.y > H) { n.y = 2 * H - n.y; n.vy = -n.vy; }
  }
}

function computePairs(nodes) {
  const pairs = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
      if (d < THRESHOLD) pairs.push({ i, j, d });
    }
  }
  pairs.sort((p, q) => p.d - q.d);
  return pairs.slice(0, EDGE_COUNT);
}

function bgComp() {
  return {
    id: 'bg',
    widget: 'box',
    x: 0,
    y: 0,
    w: W,
    h: H,
    color: BG_COLOR,
    radius: 0,
    opacity: 1,
    duration: TICK_MS,
    curve: 'linear',
  };
}

function nodeComp(n, i) {
  return {
    id: 'node' + i,
    widget: 'box',
    x: n.x - NODE_SIZE / 2,
    y: n.y - NODE_SIZE / 2,
    w: NODE_SIZE,
    h: NODE_SIZE,
    color: n.color,
    radius: NODE_SIZE / 2,
    opacity: 0.95,
    shadow: NODE_SHADOW,
    duration: TICK_MS,
    curve: 'linear',
  };
}

// Edge = thin box centered at the midpoint, width = node distance, rotated toward the other node.
function edgeComps(nodes, pairs) {
  const out = [];
  for (let k = 0; k < EDGE_COUNT; k++) {
    const id = 'edge' + k;
    const p = pairs[k];
    if (p) {
      const a = nodes[p.i];
      const b = nodes[p.j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const opacity = Math.max(0, Math.min(1, 1 - p.d / THRESHOLD)) * EDGE_MAX_OPACITY;
      out.push({
        id,
        widget: 'box',
        x: mx - len / 2,
        y: my - EDGE_H / 2,
        w: len,
        h: EDGE_H,
        angle: Math.atan2(dy, dx) / (2 * Math.PI),
        color: EDGE_COLOR,
        radius: EDGE_H / 2,
        opacity,
        duration: TICK_MS,
        curve: 'linear',
      });
    } else {
      out.push({
        id,
        widget: 'box',
        x: 0,
        y: 0,
        w: 1,
        h: EDGE_H,
        angle: 0,
        color: EDGE_COLOR,
        radius: EDGE_H / 2,
        opacity: 0,
        duration: TICK_MS,
        curve: 'linear',
      });
    }
  }
  return out;
}

export function init(state) {
  state.tick = 0;
  state.nodes = seedNodes();
  const pairs = computePairs(state.nodes);
  return [
    bgComp(),
    ...state.nodes.map(nodeComp),
    ...edgeComps(state.nodes, pairs),
  ];
}

export function step(state, tick) {
  state.tick = tick;
  if (!state.nodes) state.nodes = seedNodes();
  advance(state.nodes);
  const pairs = computePairs(state.nodes);
  return [
    ...state.nodes.map(nodeComp),
    ...edgeComps(state.nodes, pairs),
  ];
}
