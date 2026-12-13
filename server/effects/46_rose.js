export const meta = { id: 'rose', label: 'Maurer Rose' };

const W = 1000;
const H = 680;
const CX = 500;
const CY = 340;
const R = 300;
const SAMPLES = 80;
const DOT = 7;
const DURATION = 700;
const CURVE = 'easeInOut';

function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s /= 100;
  l /= 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  const to = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return '#' + to(r) + to(g) + to(b);
}

// Petal count n drifts 2..7, Maurer walk angle d drifts 29..121 degrees.
function params(tick) {
  const n = 2 + 2.5 * (1 + Math.sin(tick * 0.045));
  const d = 75 + 46 * Math.sin(tick * 0.031);
  return { n, d };
}

function dotsFor(tick) {
  const { n, d } = params(tick);
  const out = [];
  for (let k = 0; k < SAMPLES; k++) {
    const theta = (k * d * Math.PI) / 180;
    const r = R * Math.sin(n * theta);
    const x = CX + r * Math.cos(theta);
    const y = CY + r * Math.sin(theta);
    const hue = ((k / SAMPLES) * 360 + tick * 1.5) % 360;
    out.push({
      x: Math.round((x - DOT / 2) * 10) / 10,
      y: Math.round((y - DOT / 2) * 10) / 10,
      color: hslToHex(hue, 90, 62),
    });
  }
  return out;
}

export function init(state) {
  state.tick = 0;
  const comps = [
    {
      id: 'bg',
      widget: 'box',
      x: 0,
      y: 0,
      w: W,
      h: H,
      color: '#07060d',
      gradient: { type: 'radial', colors: ['#1d1030', '#07060d'] },
      radius: 0,
      opacity: 1,
    },
  ];
  const dots = dotsFor(0);
  for (let k = 0; k < SAMPLES; k++) {
    comps.push({
      id: 'p' + k,
      widget: 'box',
      x: dots[k].x,
      y: dots[k].y,
      w: DOT,
      h: DOT,
      color: dots[k].color,
      radius: DOT / 2,
      shadow: 10,
      opacity: 0.9,
      duration: DURATION,
      curve: CURVE,
    });
  }
  return comps;
}

export function step(state, tick) {
  state.tick = tick;
  const dots = dotsFor(tick);
  const comps = [];
  for (let k = 0; k < SAMPLES; k++) {
    comps.push({
      id: 'p' + k,
      x: dots[k].x,
      y: dots[k].y,
      color: dots[k].color,
      duration: DURATION,
      curve: CURVE,
    });
  }
  return comps;
}
