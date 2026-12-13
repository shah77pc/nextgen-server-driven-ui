// Starfield Warp: hyperspace star streaks radiating from canvas centre (500,340).
export const meta = { id: 'starfield', label: 'Starfield Warp' };

const CANVAS_W = 1000;
const CANVAS_H = 680;
const CX = 500;
const CY = 340;
const MAX_R = 620;        // centre-to-corner distance; stars wrap at this radius
const STAR_COUNT = 70;
const FRAME_MS = 700;     // ~ one tick
const TWO_PI = Math.PI * 2;
const STAR_COLORS = ['#ffffff', '#cfe8ff', '#9fd4ff', '#ffe9c4'];

const round = (v) => Math.round(v * 1000) / 1000;

function seedStars(state) {
  const stars = [];
  for (let i = 0; i < STAR_COUNT; i++) {
    stars.push({
      angle: Math.random() * TWO_PI,                 // radial direction
      phase: Math.random() * MAX_R,                  // offset along the ray
      speed: 45 + Math.random() * 50,                // px travelled per tick
      size: 0.6 + Math.random() * 0.8,               // streak scale
      color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
    });
  }
  state.stars = stars;
  return state;
}

function ensure(state) {
  if (!Array.isArray(state.stars) || state.stars.length !== STAR_COUNT) {
    seedStars(state);
  }
  return state;
}

function starComponent(star, index, tick) {
  const travelled = star.phase + tick * star.speed;
  const r = travelled % MAX_R;                       // distance from centre
  const t = r / MAX_R;                               // 0 at centre, ~1 at edge

  const cx = CX + Math.cos(star.angle) * r;
  const cy = CY + Math.sin(star.angle) * r;

  // Streaks lengthen and thicken as they approach the edge.
  const len = 2 + t * t * 48 * star.size;
  const thick = 1 + t * 2.2 * star.size;

  // Wrapped this tick: snap back near centre instead of sweeping across the canvas.
  const wrapped =
    Math.floor(travelled / MAX_R) !== Math.floor((travelled - star.speed) / MAX_R);

  return {
    id: 'st' + index,
    widget: 'box',
    x: round(cx - len / 2),
    y: round(cy - thick / 2),
    w: round(len),
    h: round(thick),
    radius: round(thick / 2),
    angle: round(star.angle / TWO_PI),               // turns; box long axis points radially
    color: star.color,
    opacity: round(Math.min(1, 0.15 + 0.85 * t)),
    shadow: round(2 + 10 * t),
    duration: wrapped ? 1 : FRAME_MS,
    curve: 'linear',
  };
}

export function init(state) {
  seedStars(state);

  const scene = [
    {
      id: 'bg',
      widget: 'box',
      x: 0,
      y: 0,
      w: CANVAS_W,
      h: CANVAS_H,
      radius: 0,
      gradient: ['#000205', '#050a1f', '#0a1433'],
      opacity: 1,
      duration: FRAME_MS,
      curve: 'linear',
    },
    {
      id: 'core',
      widget: 'box',
      x: CX - 60,
      y: CY - 60,
      w: 120,
      h: 120,
      radius: 60,
      color: '#2a4bff',
      opacity: 0.18,
      shadow: 60,
      duration: FRAME_MS,
      curve: 'easeInOut',
    },
  ];

  for (let i = 0; i < STAR_COUNT; i++) {
    scene.push(starComponent(state.stars[i], i, 0));
  }
  return scene;
}

export function step(state, tick) {
  ensure(state);
  const changed = [];
  for (let i = 0; i < STAR_COUNT; i++) {
    changed.push(starComponent(state.stars[i], i, tick));
  }
  return changed;
}
