// Server-driven-UI effect: Infinite Tunnel.
// Canvas 1000 x 680. Rings centered on vanishing point (500, 340).
// Pure ESM, no imports, no deps.

export const meta = { id: 'tunnel', label: 'Infinite Tunnel' };

const W = 1000;
const H = 680;
const CX = 500;
const CY = 340;

const RING_COUNT = 22;
const ZMIN = 0.2;     // front limit: ring recycles when z drops below this
const ZMAX = 6;       // back depth: recycled rings reappear here
const BASE = 200;     // size = BASE / z
const SPEED = 0.12;   // z decrease per tick
const SPIN = 0.004;   // global rotation per tick, in turns
const HUE_SPEED = 2;  // degrees per tick

const FRAME_MS = 700;

function r2(v) {
  return Math.round(v * 100) / 100;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// h in degrees, s and l in percent. Returns '#rrggbb'.
function hslToHex(h, s, l) {
  const hh = ((h % 360) + 360) % 360;
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const hp = hh / 60;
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
  const m = ln - c / 2;
  const toHex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return '#' + toHex(r) + toHex(g) + toHex(b);
}

function bgComponent() {
  return {
    id: 'bg',
    widget: 'box',
    x: 0,
    y: 0,
    w: W,
    h: H,
    color: '#05050a',
    radius: 0,
    duration: FRAME_MS,
    curve: 'linear',
  };
}

function coreComponent(glow, duration) {
  return {
    id: 'core',
    widget: 'box',
    x: CX - 20,
    y: CY - 20,
    w: 40,
    h: 40,
    color: '#fff4ff',
    radius: 20,
    shadow: r2(glow),
    opacity: 1,
    duration,
    curve: 'linear',
  };
}

function ringComponent(ring, i, state, duration) {
  const size = BASE / ring.z;
  const half = size / 2;
  // nearness: 1 at the front, 0 at the back
  const near = clamp(1 - (ring.z - ZMIN) / (ZMAX - ZMIN), 0, 1);
  // quick fade as a ring reaches the viewer
  const fade = clamp((ring.z - ZMIN) / 0.1, 0, 1);
  // neon hue cycles over time and sweeps outward with depth
  const hue = state.hue + ring.z * 45;
  const color = hslToHex(hue, 100, 45 + 25 * near);
  // border thickness scales with size
  const borderWidth = clamp(size * 0.03, 2, 28);
  // strong glow, stronger on near rings
  const shadow = clamp(size * 0.04 + 4, 4, 40);

  return {
    id: 'ring' + i,
    widget: 'box',
    x: r2(CX - half),
    y: r2(CY - half),
    w: r2(size),
    h: r2(size),
    color: '#00000000',
    radius: r2(Math.min(size * 0.2, half)),
    angle: r2(state.angle),
    borderWidth: r2(borderWidth),
    borderColor: color,
    shadow: r2(shadow),
    opacity: r2((0.15 + 0.85 * near) * fade),
    duration,
    curve: 'linear',
  };
}

export function init(state) {
  state.angle = 0;
  state.hue = 0;
  state.rings = [];
  for (let i = 0; i < RING_COUNT; i++) {
    // spread evenly across the depth range
    const z = ZMIN + ((i + 0.5) / RING_COUNT) * (ZMAX - ZMIN);
    state.rings.push({ z });
  }

  const out = [bgComponent()];
  for (let i = 0; i < state.rings.length; i++) {
    out.push(ringComponent(state.rings[i], i, state, FRAME_MS));
  }
  out.push(coreComponent(40, FRAME_MS));
  return out;
}

export function step(state, tick) {
  if (!Array.isArray(state.rings)) {
    init(state);
  }

  state.angle = (state.angle + SPIN) % 1;
  state.hue = (state.hue + HUE_SPEED) % 360;

  const out = [];
  for (let i = 0; i < state.rings.length; i++) {
    const ring = state.rings[i];
    ring.z -= SPEED;
    let recycled = false;
    if (ring.z < ZMIN) {
      // recycle to the far back; snap so it does not visibly shrink across the screen
      ring.z = ZMAX;
      recycled = true;
    }
    out.push(ringComponent(ring, i, state, recycled ? 1 : FRAME_MS));
  }

  // pulsing vanishing point glow
  out.push(coreComponent(40 + 20 * Math.sin(tick * 0.6), FRAME_MS));
  return out;
}
