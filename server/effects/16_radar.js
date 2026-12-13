// Radar Sweep: green-on-black military scope centred at (500,340).
// Canvas 1000 x 680. Pure ESM, no imports.

export const meta = { id: 'radar', label: 'Radar Sweep' };

const W = 1000;
const H = 680;
const CX = 500;
const CY = 340;

const TICKS_PER_TURN = 14;        // one full sweep every 14 frames
const ARM_LEN = 250;              // arm half-length (px)
const BLIP_COUNT = 10;
const BLIP_FADE = 0.88;           // per-frame glow decay (slow phosphor fade)
const PASS_WINDOW = 0.08;         // angular half-width (turns) of a sweep hit

const GREEN = '#39ff14';
const CLEAR = '#00000000';
const RING_BORDER = '#8022ff22';
const GRID = '#2222ff22';
const GLOW_OUTER = '#0800ff00';
const GLOW_INNER = '#0c00ff00';
const BG = '#020802';

const RINGS = [60, 120, 180, 240];

function box(id, x, y, w, h, extra) {
  return Object.assign({ id, widget: 'box', x, y, w, h, duration: 700, curve: 'easeInOut' }, extra);
}

function disc(id, cx, cy, r, extra) {
  return box(id, cx - r, cy - r, r * 2, r * 2, Object.assign({ radius: r }, extra));
}

function r2(v) {
  return Math.round(v * 100) / 100;
}

// Seed blip polar positions and glow buffer once per state object.
function ensureSeeded(state) {
  if (!Array.isArray(state.blips) || state.blips.length !== BLIP_COUNT) {
    state.blips = [];
    for (let i = 0; i < BLIP_COUNT; i++) {
      state.blips.push({
        theta: Math.random(),                    // angle in turns
        r: 50 + Math.random() * 180,             // radius in px
      });
    }
  }
  if (!Array.isArray(state.glow) || state.glow.length !== BLIP_COUNT) {
    state.glow = new Array(BLIP_COUNT).fill(0);
  }
}

// The arm is a diameter: it hits angle theta and theta + 0.5 each turn.
// Returns 0..1 brightness from angular distance to the current sweep angle.
function passBrightness(sweep, theta) {
  const dd = ((sweep - theta) % 0.5 + 0.5) % 0.5;
  const d = Math.min(dd, 0.5 - dd);
  return Math.max(0, 1 - d / PASS_WINDOW);
}

function arm(turns) {
  return box('arm', CX - 2, CY - ARM_LEN, 4, ARM_LEN * 2, {
    radius: 2,
    color: GREEN,
    opacity: 0.9,
    shadow: 12,
    angle: r2(turns),       // rotates about its own centre = (500,340)
    duration: 700,
    curve: 'linear',
  });
}

function blip(i, b, g) {
  const size = 8 + 6 * g;
  const rad = (b.theta % 1) * Math.PI * 2;
  const cx = CX + b.r * Math.cos(rad);
  const cy = CY + b.r * Math.sin(rad);
  return box(`blip${i}`, r2(cx - size / 2), r2(cy - size / 2), r2(size), r2(size), {
    radius: r2(size / 2),
    color: GREEN,
    opacity: r2(0.25 + 0.75 * g),
    shadow: r2(2 + 18 * g),
    duration: 700,
    curve: 'easeOut',
  });
}

export function init(state) {
  ensureSeeded(state);

  const out = [
    box('bg', 0, 0, W, H, { color: BG, duration: 700, curve: 'easeInOut' }),
    disc('glow0', CX, CY, 330, { color: GLOW_OUTER, duration: 700, curve: 'easeInOut' }),
    disc('glow1', CX, CY, 200, { color: GLOW_INNER, duration: 700, curve: 'easeInOut' }),
    box('gridH', 0, CY, W, 1, { color: GRID, duration: 700, curve: 'easeInOut' }),
    box('gridV', CX, 0, 1, H, { color: GRID, duration: 700, curve: 'easeInOut' }),
  ];

  RINGS.forEach((r, i) => {
    out.push(disc(`ring${i}`, CX, CY, r, {
      color: CLEAR,
      borderWidth: 2,
      borderColor: RING_BORDER,
      duration: 700,
      curve: 'easeInOut',
    }));
  });

  out.push(arm(0));
  out.push(disc('core', CX, CY, 6, { color: GREEN, shadow: 16, duration: 700, curve: 'easeOut' }));

  for (let i = 0; i < BLIP_COUNT; i++) {
    out.push(blip(i, state.blips[i], 0));
  }

  out.push({
    id: 'title',
    widget: 'text',
    x: 24,
    y: 20,
    w: 320,
    h: 30,
    text: 'RADAR SWEEP',
    fontSize: 18,
    textColor: '#ff39ff14',
    duration: 700,
    curve: 'easeInOut',
  });

  return out;
}

export function step(state, tick) {
  ensureSeeded(state);

  const turns = tick / TICKS_PER_TURN;     // unbounded: keeps tween direction stable
  const sweep = turns % 1;

  const out = [arm(turns)];

  for (let i = 0; i < BLIP_COUNT; i++) {
    const b = state.blips[i];
    const instant = passBrightness(sweep, b.theta);
    state.glow[i] = Math.max(instant, state.glow[i] * BLIP_FADE);
    out.push(blip(i, b, state.glow[i]));
  }

  return out;
}
