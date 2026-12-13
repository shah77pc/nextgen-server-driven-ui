// Thunderstorm: slanted rain, occasional full-canvas lightning flash with a bolt, static clouds.
// Pure ESM, no imports. Canvas 1000 x 680.

export const meta = { id: 'rainstorm', label: 'Thunderstorm' };

const W = 1000;
const H = 680;
const DROP_COUNT = 50;
const BOLT_SEGS = 5;
const CLOUD_COUNT = 3;
const FRAME_MS = 700;
const BG_DARK = '#1b1d2e';
const BG_FLASH = '#e6ecff';
const DROP_COLOR = '#cfe0ff';
const BOLT_COLOR = '#f4f7ff';
const CLOUD_COLOR = '#0c0d16';
const WIND_TURNS = 0.03;
const SLANT = Math.tan(WIND_TURNS * 2 * Math.PI); // dx per unit dy

function rnd(a, b) {
  return a + Math.random() * (b - a);
}

function respawnDropAtTop(d) {
  d.y = rnd(-160, -20);
  d.x = rnd(-40, W + 40);
  d.speed = rnd(45, 85);
}

function dropComp(i, d, duration) {
  return {
    id: 'drop' + i,
    widget: 'box',
    x: Math.round(d.x),
    y: Math.round(d.y),
    w: 2,
    h: 22,
    color: DROP_COLOR,
    opacity: 0.4,
    angle: WIND_TURNS,
    radius: 1,
    duration,
    curve: 'linear',
  };
}

function bgComp(color) {
  return { id: 'bg', widget: 'box', x: 0, y: 0, w: W, h: H, color, duration: 1, curve: 'linear' };
}

// Builds a jagged bolt from top to mid-canvas as BOLT_SEGS tilted thin boxes.
function makeBolt(state) {
  const pts = [];
  let x = rnd(250, 750);
  let y = 20;
  pts.push({ x, y });
  for (let k = 0; k < BOLT_SEGS; k++) {
    x += rnd(-70, 70);
    y += 65;
    pts.push({ x, y });
  }
  state.bolt = [];
  for (let k = 0; k < BOLT_SEGS; k++) {
    const a = pts[k];
    const b = pts[k + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    const cx = (a.x + b.x) / 2;
    const cy = (a.y + b.y) / 2;
    state.bolt.push({
      x: Math.round(cx - 2),
      y: Math.round(cy - len / 2),
      w: 4,
      h: Math.round(len),
      angle: Math.atan2(dx, dy) / (2 * Math.PI),
    });
  }
}

function boltComps(state, opacity) {
  return state.bolt.map((s, k) => ({
    id: 'bolt' + k,
    widget: 'box',
    x: s.x,
    y: s.y,
    w: s.w,
    h: s.h,
    angle: s.angle,
    color: BOLT_COLOR,
    radius: 2,
    shadow: 14,
    opacity,
    duration: 1,
    curve: 'linear',
  }));
}

export function init(state) {
  state.drops = [];
  for (let i = 0; i < DROP_COUNT; i++) {
    state.drops.push({ x: rnd(0, W), y: rnd(0, H), speed: rnd(45, 85) });
  }
  state.storm = { nextFlash: Math.floor(rnd(3, 8)) };
  state.flashOn = false;
  makeBolt(state);

  const out = [bgComp(BG_DARK)];
  for (let c = 0; c < CLOUD_COUNT; c++) {
    out.push({
      id: 'cloud' + c,
      widget: 'box',
      x: Math.round(c * 340 - 80 + rnd(-30, 30)),
      y: -60,
      w: 360,
      h: 140,
      radius: 70,
      color: CLOUD_COLOR,
      opacity: 0.75,
      shadow: 30,
      duration: 1,
      curve: 'linear',
    });
  }
  for (let i = 0; i < state.drops.length; i++) {
    out.push(dropComp(i, state.drops[i], 1));
  }
  out.push(...boltComps(state, 0));
  return out;
}

export function step(state, tick) {
  const out = [];

  // Rain: steady fall, snap back to top on wrap.
  const drops = state.drops;
  for (let i = 0; i < drops.length; i++) {
    const d = drops[i];
    d.y += d.speed;
    d.x += d.speed * SLANT;
    if (d.y > H || d.x > W + 40) {
      respawnDropAtTop(d);
      out.push(dropComp(i, d, 1));
    } else {
      out.push(dropComp(i, d, FRAME_MS));
    }
  }

  // Lightning: flash lasts exactly one frame, then resets.
  if (state.flashOn) {
    state.flashOn = false;
    out.push(bgComp(BG_DARK));
    out.push(...boltComps(state, 0));
  } else if (tick >= state.storm.nextFlash) {
    state.flashOn = true;
    state.storm.nextFlash = tick + Math.floor(rnd(6, 16));
    makeBolt(state);
    out.push(bgComp(BG_FLASH));
    out.push(...boltComps(state, 1));
  }

  return out;
}
