// Particle Fountain: server-driven UI effect module (ESM, no deps).
// Canvas 1000 x 680. Nozzle at (500, 600). Droplets are round boxes.

export const meta = { id: 'fountain', label: 'Particle Fountain' };

const W = 1000;
const H = 680;
const NX = 500;          // nozzle centre x
const NY = 600;          // nozzle centre y
const N = 70;            // droplet count
const G = 2.4;           // gravity per frame (px / frame^2)
const FLOOR = 620;       // respawn when y exceeds this
const DUR = 700;         // tween duration (ms), matches frame length

function rnd(a, b) {
  return a + Math.random() * (b - a);
}

function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

function hex2(n) {
  const s = Math.round(clamp(n, 0, 255)).toString(16);
  return s.length < 2 ? '0' + s : s;
}

// t = 0 -> deep blue, t = 1 -> bright cyan-white
function mixColor(t) {
  const deep = [31, 111, 255];
  const bright = [230, 252, 255];
  return '#' + [0, 1, 2]
    .map((i) => hex2(deep[i] + (bright[i] - deep[i]) * t))
    .join('');
}

// Launch a droplet from the nozzle with an upward cone velocity.
function spawn(d) {
  d.x = NX + rnd(-4, 4);
  d.y = NY;
  d.vx = rnd(-3.2, 3.2);          // small horizontal fan
  d.vy = -rnd(34, 44);            // strong upward kick
}

// One frame of physics. Returns true if the droplet respawned this frame.
function advance(d) {
  d.vy += G;
  d.x += d.vx;
  d.y += d.vy;
  if (d.y > FLOOR) {
    spawn(d);
    return true;
  }
  return false;
}

// Component for one droplet. Respawns snap (duration 1), otherwise tween.
function dropComponent(d, respawned) {
  // Rising droplets (negative vy) are bright; falling ones deepen to blue.
  const t = clamp((-d.vy + 4) / 40, 0, 1);
  const sz = d.size;
  return {
    id: d.id,
    widget: 'box',
    x: +(d.x - sz / 2).toFixed(2),
    y: +(d.y - sz / 2).toFixed(2),
    w: +sz.toFixed(2),
    h: +sz.toFixed(2),
    radius: +(sz / 2).toFixed(2),
    color: mixColor(t),
    opacity: +(0.55 + 0.45 * t).toFixed(2),
    shadow: +(6 + 10 * t).toFixed(1),
    duration: respawned ? 1 : DUR,
    curve: 'linear',
  };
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
    color: '#05070f',
    gradient: ['#0b1230', '#02030a'],
    opacity: 1,
    duration: DUR,
    curve: 'linear',
  };
}

function poolComponent(opacity) {
  return {
    id: 'pool',
    widget: 'box',
    x: 200,
    y: 615,
    w: 600,
    h: 50,
    radius: 25,
    color: '#2a7fff',
    opacity,
    shadow: 40,
    duration: DUR,
    curve: 'easeInOut',
  };
}

function nozzleComponent() {
  return {
    id: 'nozzle',
    widget: 'box',
    x: NX - 14,
    y: NY - 8,
    w: 28,
    h: 16,
    radius: 6,
    color: '#dff6ff',
    opacity: 1,
    shadow: 18,
    duration: DUR,
    curve: 'linear',
  };
}

export function init(state) {
  const drops = [];
  for (let i = 0; i < N; i++) {
    const d = { id: 'd' + i, size: rnd(3, 7.5), x: NX, y: NY, vx: 0, vy: 0 };
    spawn(d);
    // Stagger ages so the jet is full immediately.
    const age = Math.floor(rnd(0, 36));
    for (let k = 0; k < age; k++) advance(d);
    drops.push(d);
  }
  state.drops = drops;

  const out = [backgroundComponent(), poolComponent(0.6), nozzleComponent()];
  for (const d of drops) out.push(dropComponent(d, false));
  return out;
}

export function step(state, tick) {
  if (!Array.isArray(state.drops)) init(state);

  const out = [];
  for (const d of state.drops) {
    const respawned = advance(d);
    out.push(dropComponent(d, respawned));
  }
  // Shimmer on the basin.
  out.push(poolComponent(+(0.5 + 0.2 * Math.sin(tick * 0.8)).toFixed(2)));
  return out;
}
