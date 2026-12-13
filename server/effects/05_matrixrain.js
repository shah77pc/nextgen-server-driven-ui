// Matrix Rain: server-driven UI effect. Pure ESM, no imports, no deps.
// Canvas 1000 x 680. Components are absolutely positioned; the client tweens by id.

export const meta = { id: 'matrixrain', label: 'Matrix Rain' };

const W = 1000;
const H = 680;
const COLS = 14;
const GLYPHS = 6;
const FONT = 22;
const ROW = 26;
const ROWS = Math.floor(H / ROW); // 26 rows fit on canvas
const GLYPH_W = 24;
const DUR = 700;
const CURVE = 'linear';
const POOL = '0123456789ABCDEFﾊﾐﾋｰｳｼﾅﾓﾆｻﾜﾂｵﾘｱﾎﾃﾏｹﾒｴｶｷﾑﾕﾗｾﾈｽﾀﾇﾍ';
const TRAIL_OPACITY = [1, 0.8, 0.6, 0.45, 0.3, 0.18];

// Deterministic pseudo-random in [0,1) from a numeric key.
function rnd(n) {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function colX(i) {
  return Math.round(30 + i * ((W - 60 - GLYPH_W) / (COLS - 1)));
}

// Rows per frame: some columns fall faster than others.
function speedOf(i) {
  return i % 3 === 0 ? 2 : 1;
}

// Row index of the column head at tick t (0..ROWS-1).
function headRow(state, i, t) {
  const c = state.cols[i];
  return (c.offset + t * c.speed) % ROWS;
}

// Row index of glyph k (0 = leading) in column i at tick t.
function rowOf(state, i, k, t) {
  const h = headRow(state, i, t);
  return ((h - k) % ROWS + ROWS) % ROWS;
}

function glyph(state, i, k, t, wrapped) {
  const row = rowOf(state, i, k, t);
  const ch = POOL[Math.floor(rnd(state.seed + t * 97 + i * 31 + k * 7) * POOL.length)];
  const lead = k === 0;
  const comp = {
    id: `c${i}g${k}`,
    widget: 'text',
    x: colX(i),
    y: row * ROW,
    w: GLYPH_W,
    h: ROW,
    text: ch,
    fontSize: FONT,
    color: lead ? '#eaffea' : '#00ff41',
    opacity: TRAIL_OPACITY[k],
    // Wrapping back to the top: near-instant jump so it does not sweep the whole canvas.
    duration: wrapped ? 1 : DUR,
    curve: CURVE,
  };
  if (lead) comp.shadow = '#00ff41';
  return comp;
}

export function init(state) {
  state.seed = Math.floor(Math.random() * 1000000) + 1;
  state.cols = [];
  for (let i = 0; i < COLS; i++) {
    state.cols.push({
      offset: Math.floor(rnd(state.seed + i * 13) * ROWS),
      speed: speedOf(i),
    });
  }

  const out = [
    { id: 'bg', widget: 'box', x: 0, y: 0, w: W, h: H, color: '#030603', duration: DUR, curve: CURVE },
  ];
  for (let i = 0; i < COLS; i++) {
    for (let k = 0; k < GLYPHS; k++) {
      out.push(glyph(state, i, k, 1, false));
    }
  }
  return out;
}

export function step(state, tick) {
  const t = tick;
  const out = [];
  for (let i = 0; i < COLS; i++) {
    for (let k = 0; k < GLYPHS; k++) {
      const row = rowOf(state, i, k, t);
      const prev = rowOf(state, i, k, t - 1);
      out.push(glyph(state, i, k, t, row < prev));
    }
  }
  return out;
}
