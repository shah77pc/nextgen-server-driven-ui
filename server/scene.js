// Scene authority. ALL layout, positioning and animation decisions live here.
// The Flutter client never computes a position; it only renders what this sends.
//
// Component fields (all optional except id + widget):
//   id, widget: box | text | button | icon
//   x, y, w, h                 absolute rect on the design canvas (logical px)
//   color, textColor, text, fontSize, radius, opacity
//   angle                      rotation in turns (1.0 = 360 deg)
//   gradient: ["#..","#.."]    linear fill (overrides color); null clears it
//   shadow                     drop-shadow blur radius
//   borderWidth, borderColor
//   icon                       Material icon codepoint (widget "icon")
//   duration                   ms the client animates INTO this state
//   curve                      easeInOut | easeOut | linear | bounceOut | elastic

export const CANVAS = { w: 1000, h: 680 };

const EASE = ['easeInOut', 'easeOut', 'bounceOut', 'elastic'];
const COLORS = ['#1f6feb', '#238636', '#8957e5', '#db6d28', '#1b9e9e', '#f85149', '#3fb950', '#58a6ff', '#e3b341', '#ff7b72'];
const ICONS = [0xe88a, 0xe8b8, 0xe8b6, 0xe87d, 0xe838, 0xe2bd, 0xe1a7, 0xe63e];
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const ri = (n) => Math.floor(Math.random() * n);

// Layout constants for the generated structures.
const GRID = { cols: 8, rows: 4, x: 60, y: 300, cell: 96, gap: 14, size: 82 };
const ORBIT = { cx: 500, cy: 470, r: 150, n: 12 };

function gridTiles() {
  const out = [];
  for (let r = 0; r < GRID.rows; r++) {
    for (let c = 0; c < GRID.cols; c++) {
      const i = r * GRID.cols + c;
      out.push({
        id: `g${i}`,
        widget: 'box',
        x: GRID.x + c * (GRID.cell + GRID.gap),
        y: GRID.y + r * (GRID.cell + GRID.gap),
        w: GRID.size,
        h: GRID.size,
        color: rnd(COLORS),
        radius: 14,
        shadow: 10,
      });
    }
  }
  return out;
}

function satellites(theta) {
  const out = [];
  for (let i = 0; i < ORBIT.n; i++) {
    const a = theta + (i * 2 * Math.PI) / ORBIT.n;
    out.push({
      id: `s${i}`,
      widget: 'box',
      x: ORBIT.cx + ORBIT.r * Math.cos(a) - 12,
      y: ORBIT.cy + ORBIT.r * Math.sin(a) - 12,
      w: 24,
      h: 24,
      color: COLORS[i % COLORS.length],
      radius: 12,
      shadow: 16,
    });
  }
  return out;
}

function iconRow() {
  return ICONS.map((code, i) => ({
    id: `ic${i}`,
    widget: 'icon',
    x: 60 + i * 60,
    y: 170,
    w: 48,
    h: 48,
    icon: code,
    color: COLORS[i % COLORS.length],
    fontSize: 36,
  }));
}

// Initial scene. Clients get this on connect.
export function initialScene() {
  return {
    t: 'scene',
    canvas: CANVAS,
    components: [
      { id: 'bg', widget: 'box', x: 0, y: 0, w: 1000, h: 680, gradient: ['#010409', '#0d1117', '#161b22'], radius: 0 },
      { id: 'hero', widget: 'box', x: 40, y: 32, w: 920, h: 110, gradient: ['#1f6feb', '#8957e5'], radius: 20, shadow: 40 },
      { id: 'title', widget: 'text', x: 64, y: 50, w: 880, h: 48, text: 'Backend-driven UI', color: '#ffffff', fontSize: 38 },
      { id: 'sub', widget: 'text', x: 64, y: 100, w: 880, h: 28, text: 'grid, orbit, icons and rotation — all choreographed server-side', color: '#cdd9e5', fontSize: 16 },
      ...iconRow(),
      { id: 'ring', widget: 'icon', x: 880, y: 150, w: 80, h: 80, icon: 0xe8b8, color: '#58a6ff', fontSize: 72, angle: 0 },
      ...gridTiles(),
      ...satellites(0),
      { id: 'core', widget: 'box', x: ORBIT.cx - 34, y: ORBIT.cy - 34, w: 68, h: 68, gradient: ['#f85149', '#db6d28'], radius: 34, shadow: 30 },
      { id: 'btn', widget: 'button', x: 400, y: 620, w: 200, h: 48, text: 'Shuffle', color: '#30363d', textColor: '#e6edf3', radius: 12, borderWidth: 1, borderColor: '#8b949e' },
    ],
  };
}

export function patch(components) {
  return { t: 'patch', components };
}

// The "director": the next animation step. Pure backend logic.
// Pulses the grid, advances the orbit, spins the ring.
export function directorStep(state) {
  state.theta = (state.theta ?? 0) + 0.5;
  state.spin = (state.spin ?? 0) + 0.25;

  const tiles = [];
  const n = GRID.cols * GRID.rows;
  for (let i = 0; i < n; i++) {
    const pop = Math.random() < 0.3;
    tiles.push({
      id: `g${i}`,
      color: rnd(COLORS),
      w: pop ? 90 : GRID.size,
      h: pop ? 90 : GRID.size,
      duration: 600,
      curve: rnd(EASE),
    });
  }

  const sats = satellites(state.theta).map((s) => ({ ...s, duration: 900, curve: 'easeInOut' }));

  const ring = { id: 'ring', angle: state.spin, duration: 900, curve: 'linear' };
  const core = { id: 'core', color: rnd(COLORS), gradient: [rnd(COLORS), rnd(COLORS)], duration: 700, curve: 'easeOut' };

  return patch([...tiles, ...sats, ring, core]);
}

// Reaction to a client tap. Backend decides the response.
export function onTap(state, id) {
  if (id === 'btn') return directorStep(state);
  if (id.startsWith('ic')) return patch([{ id, angle: Math.random() * 2, color: rnd(COLORS), duration: 500, curve: 'elastic' }]);
  return patch([{ id, w: 110, h: 110, color: rnd(COLORS), shadow: 40, duration: 260, curve: 'bounceOut' }]);
}
