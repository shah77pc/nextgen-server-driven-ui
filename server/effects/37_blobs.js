// Lava Lamp: 16 translucent gooey blobs with slow drift, sway, size pulse and hue shift.
// Pure ESM, no imports. Canvas 1000 x 680.

export const meta = { id: 'blobs', label: 'Lava Lamp' };

const CANVAS_W = 1000;
const CANVAS_H = 680;
const BLOB_COUNT = 16;
const DURATION = 700;
const CURVE = 'easeInOut';
const TWO_PI = Math.PI * 2;
const GLOW = 70;
const BLOB_ALPHA = 0.5;

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

// Hue in degrees -> '#rrggbb' at fixed saturation and lightness.
function hueToHex(hue) {
  const h = ((hue % 360) + 360) % 360;
  const s = 0.85;
  const l = 0.6;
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
  const toHex = (v) =>
    Math.round(clamp((v + m) * 255, 0, 255)).toString(16).padStart(2, '0');
  return '#' + toHex(r) + toHex(g) + toHex(b);
}

// '#rrggbb' plus alpha 0..1 -> '#aarrggbb'.
function withAlpha(hex, alpha) {
  const a = Math.round(clamp(alpha, 0, 1) * 255).toString(16).padStart(2, '0');
  return '#' + a + hex.slice(1);
}

function seedBlobs() {
  const blobs = [];
  for (let i = 0; i < BLOB_COUNT; i++) {
    const lane = i % 4;
    const row = Math.floor(i / 4);
    // Even blobs warm (orange -> pink), odd blobs cool (cyan -> purple).
    const warm = i % 2 === 0;
    blobs.push({
      id: 'blob' + i,
      x: 130 + lane * 230 + (Math.random() - 0.5) * 80,
      baseY: 110 + row * 140 + Math.random() * 60,
      ampl: 40 + Math.random() * 50,
      period: 32 + Math.random() * 28,
      phase: Math.random() * TWO_PI,
      swayAmp: 25 + Math.random() * 35,
      swayPeriod: 45 + Math.random() * 40,
      swayPhase: Math.random() * TWO_PI,
      size: 150 + Math.random() * 110,
      pulseAmp: 0.08 + Math.random() * 0.08,
      pulsePeriod: 24 + Math.random() * 24,
      pulsePhase: Math.random() * TWO_PI,
      hue: warm ? 15 + Math.random() * 40 : 180 + Math.random() * 90,
      hueSpeed: 0.4 + Math.random() * 0.5,
    });
  }
  return blobs;
}

function blobComponent(b, tick) {
  const cx = b.x + Math.sin((TWO_PI * tick) / b.swayPeriod + b.swayPhase) * b.swayAmp;
  const cy = b.baseY + Math.sin((TWO_PI * tick) / b.period + b.phase) * b.ampl;
  const d = b.size * (1 + b.pulseAmp * Math.sin((TWO_PI * tick) / b.pulsePeriod + b.pulsePhase));
  const hue = b.hue + tick * b.hueSpeed;
  const a = hueToHex(hue);
  const c = hueToHex(hue + 45);
  return {
    id: b.id,
    widget: 'box',
    x: Math.round(cx - d / 2),
    y: Math.round(cy - d / 2),
    w: Math.round(d),
    h: Math.round(d),
    radius: Math.round(d / 2),
    gradient: [withAlpha(a, BLOB_ALPHA), withAlpha(c, BLOB_ALPHA)],
    color: withAlpha(a, BLOB_ALPHA),
    opacity: 0.85,
    shadow: GLOW,
    duration: DURATION,
    curve: CURVE,
  };
}

function backgroundComponent() {
  return {
    id: 'bg',
    widget: 'box',
    x: 0,
    y: 0,
    w: CANVAS_W,
    h: CANVAS_H,
    radius: 0,
    gradient: ['#1c0816', '#2e0f0b'],
    color: '#1c0816',
    duration: DURATION,
    curve: CURVE,
  };
}

export function init(state) {
  state.blobs = seedBlobs();
  state.lastTick = 0;
  return [backgroundComponent(), ...state.blobs.map((b) => blobComponent(b, 0))];
}

export function step(state, tick) {
  if (!Array.isArray(state.blobs)) state.blobs = seedBlobs();
  state.lastTick = tick;
  return state.blobs.map((b) => blobComponent(b, tick));
}
