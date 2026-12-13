// Comet Trails: server-driven UI effect. Pure ESM, no deps.
// Canvas 1000 x 680. Ids are stable across init() and step() so the client tweens them.

export const meta = { id: 'comets', label: 'Comet Trails' };

const W = 1000;
const H = 680;
const COMET_COUNT = 6;
const TAIL_LEN = 8;
const STAR_COUNT = 18;
const MOVE_MS = 700;
const SNAP_MS = 1;
const MARGIN = 80;
const HUES = [200, 45, 330]; // icy blue, gold, pink
const HEAD_SIZE = 16;
const TAIL_SIZE = 11;

function rnd(a, b) {
  return a + Math.random() * (b - a);
}

// hue (degrees), saturation (0-100), lightness (0-100) -> "#rrggbb"
function hueToHex(hue, sat, light) {
  const s = sat / 100;
  const l = light / 100;
  const h = ((hue % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = h / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r = 0;
  let g = 0;
  let b = 0;
  if (hp < 1) { r = c; g = x; }
  else if (hp < 2) { r = x; g = c; }
  else if (hp < 3) { g = c; b = x; }
  else if (hp < 4) { g = x; b = c; }
  else if (hp < 5) { r = x; b = c; }
  else { r = c; b = x; }
  const m = l - c / 2;
  const to = (v) => Math.max(0, Math.min(255, Math.round((v + m) * 255)))
    .toString(16)
    .padStart(2, '0');
  return '#' + to(r) + to(g) + to(b);
}

// Seed or respawn a comet. anywhere=true scatters it over the canvas (init only).
function spawn(c, anywhere) {
  c.hue = HUES[Math.floor(Math.random() * HUES.length)] + rnd(-12, 12);
  c.speed = rnd(14, 24);
  if (anywhere) {
    c.x = rnd(0, W);
    c.y = rnd(0, H);
    c.angle = rnd(0, Math.PI * 2);
  } else {
    const edge = Math.floor(Math.random() * 4);
    if (edge === 0) {
      c.x = rnd(0, W); c.y = -40; c.angle = Math.PI / 2 + rnd(-0.6, 0.6);
    } else if (edge === 1) {
      c.x = rnd(0, W); c.y = H + 40; c.angle = -Math.PI / 2 + rnd(-0.6, 0.6);
    } else if (edge === 2) {
      c.x = -40; c.y = rnd(0, H); c.angle = rnd(-0.6, 0.6);
    } else {
      c.x = W + 40; c.y = rnd(0, H); c.angle = Math.PI + rnd(-0.6, 0.6);
    }
  }
  c.turn = rnd(-0.01, 0.01);
  // history[0] = head, history[1..TAIL_LEN] = recent path (tail source)
  c.hist = [];
  for (let i = 0; i <= TAIL_LEN; i++) c.hist.push({ x: c.x, y: c.y });
}

// Advance one frame. Returns true when the comet respawned (caller snaps it).
function advance(c) {
  c.turn = Math.max(-0.02, Math.min(0.02, c.turn + rnd(-0.002, 0.002)));
  c.angle += c.turn;
  c.x += Math.cos(c.angle) * c.speed;
  c.y += Math.sin(c.angle) * c.speed;
  if (c.x < -MARGIN || c.x > W + MARGIN || c.y < -MARGIN || c.y > H + MARGIN) {
    spawn(c, false);
    return true;
  }
  c.hist.unshift({ x: c.x, y: c.y });
  c.hist.length = TAIL_LEN + 1;
  return false;
}

function headComp(i, c, dur) {
  const s = HEAD_SIZE;
  return {
    id: `c${i}_head`,
    widget: 'box',
    x: c.x - s / 2,
    y: c.y - s / 2,
    w: s,
    h: s,
    radius: s / 2,
    color: hueToHex(c.hue, 90, 85),
    opacity: 1,
    shadow: 28,
    duration: dur,
    curve: 'linear',
  };
}

function tailComp(i, k, c, dur) {
  const p = c.hist[k + 1];
  const s = TAIL_SIZE - k * 0.9;
  return {
    id: `c${i}_t${k}`,
    widget: 'box',
    x: p.x - s / 2,
    y: p.y - s / 2,
    w: s,
    h: s,
    radius: s / 2,
    color: hueToHex(c.hue, 85, 70),
    opacity: +(0.85 * (1 - k / TAIL_LEN)).toFixed(3),
    duration: dur,
    curve: 'linear',
  };
}

function starComp(j, st, tick, dur) {
  const o = 0.35 + 0.6 * (0.5 + 0.5 * Math.sin(tick * st.speed + st.phase));
  return {
    id: `star${j}`,
    widget: 'box',
    x: st.x,
    y: st.y,
    w: st.size,
    h: st.size,
    radius: st.size / 2,
    color: st.color,
    opacity: +o.toFixed(3),
    duration: dur,
    curve: 'easeInOut',
  };
}

export function init(state) {
  state.tick = 0;

  state.stars = [];
  for (let j = 0; j < STAR_COUNT; j++) {
    state.stars.push({
      x: rnd(0, W),
      y: rnd(0, H),
      size: rnd(2, 4),
      speed: rnd(0.15, 0.5),
      phase: rnd(0, Math.PI * 2),
      color: Math.random() < 0.5 ? '#ffffff' : '#cfe2ff',
    });
  }

  state.comets = [];
  for (let i = 0; i < COMET_COUNT; i++) {
    const c = {};
    spawn(c, true);
    state.comets.push(c);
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
      color: '#070816',
      gradient: ['#0b1030', '#070816', '#1a0b2e'],
      opacity: 1,
      duration: MOVE_MS,
      curve: 'linear',
    },
  ];

  state.stars.forEach((st, j) => out.push(starComp(j, st, 0, MOVE_MS)));

  state.comets.forEach((c, i) => {
    out.push(headComp(i, c, MOVE_MS));
    for (let k = 0; k < TAIL_LEN; k++) out.push(tailComp(i, k, c, MOVE_MS));
  });

  return out;
}

export function step(state, tick) {
  if (!state.comets || !state.stars) return [];
  state.tick = tick;

  const out = [];
  state.comets.forEach((c, i) => {
    const snapped = advance(c);
    const dur = snapped ? SNAP_MS : MOVE_MS;
    out.push(headComp(i, c, dur));
    for (let k = 0; k < TAIL_LEN; k++) out.push(tailComp(i, k, c, dur));
  });

  state.stars.forEach((st, j) => out.push(starComp(j, st, tick, MOVE_MS)));

  return out;
}
