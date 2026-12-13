// Server-driven-UI effect: Nested Polygons.
// Pure ESM, no imports. Canvas 1000 x 680. Centre (500, 340).

export const meta = { id: 'polygons', label: 'Nested Polygons' };

const CX = 500;
const CY = 340;
const W = 1000;
const H = 680;
const DOT = 12;
const DOTS = 14;
const DURATION = 700;
const CURVE = 'linear';

// Outer to inner. speed is radians per tick; dir +1 is clockwise on screen.
const RINGS = [
  { sides: 3, radius: 300, dir: 1,  speed: 0.030, hue: 0,   phase: -Math.PI / 2 },
  { sides: 4, radius: 240, dir: -1, speed: 0.042, hue: 60,  phase: -Math.PI / 4 },
  { sides: 5, radius: 180, dir: 1,  speed: 0.055, hue: 150, phase: -Math.PI / 2 },
  { sides: 6, radius: 125, dir: -1, speed: 0.068, hue: 210, phase: 0 },
  { sides: 8, radius: 70,  dir: 1,  speed: 0.085, hue: 290, phase: -Math.PI / 8 },
];

function r2(v) {
  return Math.round(v * 100) / 100;
}

// HSL to hex. h in degrees, s and l in 0..1.
function hslToHex(h, s, l) {
  const hh = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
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
  const m = l - c / 2;
  const to = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

function hueOf(ring, tick, i) {
  return ring.hue + tick * 1.5 + i * 4;
}

// Dot centres for one ring at a given tick: sample DOTS points evenly by
// perimeter parameter on the rotated N-gon.
function ringDots(ring, tick) {
  const rot = ring.phase + ring.dir * ring.speed * tick;
  const verts = [];
  for (let k = 0; k < ring.sides; k++) {
    const a = rot + (k * 2 * Math.PI) / ring.sides;
    verts.push([CX + ring.radius * Math.cos(a), CY + ring.radius * Math.sin(a)]);
  }
  const pts = [];
  for (let i = 0; i < DOTS; i++) {
    const u = (i / DOTS) * ring.sides;
    const e = Math.floor(u);
    const f = u - e;
    const p0 = verts[e % ring.sides];
    const p1 = verts[(e + 1) % ring.sides];
    pts.push([p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f]);
  }
  return pts;
}

function bgComponent() {
  return {
    id: 'bg',
    widget: 'box',
    x: 0,
    y: 0,
    w: W,
    h: H,
    radius: 0,
    color: '#0a0614',
    gradient: ['#05030d', '#12082a', '#071a2a'],
    duration: DURATION,
    curve: CURVE,
  };
}

function frame(tick, withBg) {
  const out = [];
  if (withBg) out.push(bgComponent());
  RINGS.forEach((ring, r) => {
    const pts = ringDots(ring, tick);
    pts.forEach(([x, y], i) => {
      out.push({
        id: `ring${r}_dot${i}`,
        widget: 'box',
        x: r2(x - DOT / 2),
        y: r2(y - DOT / 2),
        w: DOT,
        h: DOT,
        radius: DOT / 2,
        color: hslToHex(hueOf(ring, tick, i), 0.9, 0.6),
        opacity: r2(0.75 + 0.25 * Math.sin(tick * 0.5 + i * 0.9 + r)),
        shadow: 16,
        duration: DURATION,
        curve: CURVE,
      });
    });
  });
  return out;
}

export function init(state) {
  state.seeded = true;
  state.rings = RINGS.map((ring) => ({ ...ring }));
  state.lastTick = 0;
  return frame(0, true);
}

export function step(state, tick) {
  state.lastTick = tick;
  return frame(tick, false);
}
