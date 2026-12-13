// Orbiting rings of glowing dots around a pulsing gradient core.
export const meta = { id: 'orbits', label: 'Orbiting Rings' };

const CX = 500, CY = 350;
const RINGS = [
  { r: 95, n: 8, speed: 0.22, size: 22 },
  { r: 170, n: 14, speed: -0.15, size: 18 },
  { r: 250, n: 20, speed: 0.10, size: 14 },
];

function hsl(h, s, l) {
  h = ((h % 360) + 360) % 360;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    const c = l - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)));
    return Math.round(255 * c).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function dots(tick) {
  const out = [];
  RINGS.forEach((ring, ri) => {
    for (let i = 0; i < ring.n; i++) {
      const a = ring.speed * tick * 0.25 + (i * 2 * Math.PI) / ring.n;
      const x = CX + ring.r * Math.cos(a) - ring.size / 2;
      const y = CY + ring.r * Math.sin(a) - ring.size / 2;
      out.push({
        id: `d${ri}_${i}`,
        widget: 'box',
        x, y, w: ring.size, h: ring.size, radius: ring.size / 2,
        color: hsl(tick * 4 + i * (360 / ring.n) + ri * 40, 0.7, 0.6),
        shadow: 18,
        duration: 700, curve: 'linear',
      });
    }
  });
  return out;
}

export function init(state) {
  return [
    { id: 'bg', widget: 'box', x: 0, y: 0, w: 1000, h: 680, gradient: ['#05070d', '#0d1117'] },
    { id: 'core', widget: 'box', x: CX - 40, y: CY - 40, w: 80, h: 80, radius: 40,
      gradient: ['#58a6ff', '#8957e5'], shadow: 50 },
    ...dots(0),
  ];
}

export function step(state, tick) {
  const core = {
    id: 'core',
    w: 70 + 20 * Math.abs(Math.sin(tick * 0.4)),
    h: 70 + 20 * Math.abs(Math.sin(tick * 0.4)),
    duration: 700, curve: 'easeInOut',
  };
  return [...dots(tick), core];
}
