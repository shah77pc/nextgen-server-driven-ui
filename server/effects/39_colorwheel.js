export const meta = { id: 'colorwheel', label: 'Spectrum Wheel' };

const CX = 500;
const CY = 340;
const WEDGES = 20;
const STEP_DEG = 360 / WEDGES;
const RADIAL = 56;
const DURATION = 700;
const CURVE = 'linear';

// Ring layout: radius, base offset (deg), physical spin (deg/tick), hue speed (deg/tick)
const RINGS = [
  { R: 80,  off: 0,    spin: 2,    hueSpeed: 3 },
  { R: 140, off: 4.5,  spin: -1.5, hueSpeed: 2.5 },
  { R: 200, off: 9,    spin: 2.5,  hueSpeed: 3.5 },
  { R: 260, off: 13.5, spin: -1,   hueSpeed: 2 },
];

const r2 = (v) => Math.round(v * 100) / 100;

export function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(1, s));
  l = Math.max(0, Math.min(1, l));
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = h / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r = 0, g = 0, b = 0;
  if (hp < 1) { r = c; g = x; }
  else if (hp < 2) { r = x; g = c; }
  else if (hp < 3) { g = c; b = x; }
  else if (hp < 4) { g = x; b = c; }
  else if (hp < 5) { r = x; b = c; }
  else { r = c; b = x; }
  const m = l - c / 2;
  const to = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return '#' + to(r) + to(g) + to(b);
}

function wedgeComponent(ring, k, i, tick) {
  const thetaDeg = i * STEP_DEG + ring.off + tick * ring.spin;
  const theta = (thetaDeg * Math.PI) / 180;
  const cx = CX + ring.R * Math.cos(theta);
  const cy = CY + ring.R * Math.sin(theta);
  // Tangential width ~ arc length per wedge, slightly oversized so neighbours nearly touch.
  const w = ((2 * Math.PI * ring.R) / WEDGES) * 1.08;
  const h = RADIAL;
  // Long side (h) points radially outward; angle in turns.
  const angle = (((thetaDeg / 360 - 0.25) % 1) + 1) % 1;
  const hue = i * STEP_DEG + ring.off + tick * ring.hueSpeed;
  return {
    id: `r${k}_w${i}`,
    widget: 'box',
    x: r2(cx - w / 2),
    y: r2(cy - h / 2),
    w: r2(w),
    h: r2(h),
    color: hslToHex(hue, 1, 0.55),
    radius: 6,
    angle: r2(angle),
    shadow: 6,
    opacity: 1,
    duration: DURATION,
    curve: CURVE,
  };
}

export function init(state) {
  state.rings = RINGS.map((r) => ({ ...r }));
  state.wedges = WEDGES;
  state.hubRadius = 45;

  const out = [
    {
      id: 'bg',
      widget: 'box',
      x: 0, y: 0, w: 1000, h: 680,
      color: '#0b0b14',
      radius: 0,
      opacity: 1,
      duration: DURATION,
      curve: CURVE,
    },
  ];

  state.rings.forEach((ring, k) => {
    for (let i = 0; i < state.wedges; i++) {
      out.push(wedgeComponent(ring, k, i, 0));
    }
  });

  out.push({
    id: 'rim',
    widget: 'box',
    x: 208, y: 48, w: 584, h: 584,
    color: '#00000000',
    radius: 292,
    borderWidth: 3,
    borderColor: '#ff000000',
    opacity: 1,
    duration: DURATION,
    curve: CURVE,
  });

  out.push({
    id: 'hub',
    widget: 'box',
    x: CX - state.hubRadius, y: CY - state.hubRadius,
    w: state.hubRadius * 2, h: state.hubRadius * 2,
    color: '#ffffff',
    radius: state.hubRadius,
    shadow: 20,
    opacity: 1,
    duration: DURATION,
    curve: CURVE,
  });

  return out;
}

export function step(state, tick) {
  const out = [];

  state.rings.forEach((ring, k) => {
    for (let i = 0; i < state.wedges; i++) {
      out.push(wedgeComponent(ring, k, i, tick));
    }
  });

  out.push({
    id: 'hub',
    widget: 'box',
    x: CX - state.hubRadius, y: CY - state.hubRadius,
    w: state.hubRadius * 2, h: state.hubRadius * 2,
    color: '#ffffff',
    radius: state.hubRadius,
    shadow: r2(20 + 10 * Math.sin(tick * 0.5)),
    opacity: 1,
    duration: DURATION,
    curve: CURVE,
  });

  return out;
}
