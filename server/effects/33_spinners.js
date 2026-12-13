export const meta = { id: 'spinners', label: 'Loader Gallery' };

const W = 1000;
const H = 680;
const DUR = 700;
const TAU = Math.PI * 2;
const BG = '#07080f';
const { cos, sin, max, min } = Math;

// 3x3 grid, ~300px apart. Each loader stays within +-45px of its centre.
const CELLS = [
  { n: 1, cx: 200, cy: 170, label: '01 CHASE RING', color: '#00e5ff' },
  { n: 2, cx: 500, cy: 170, label: '02 ROTATING ARC', color: '#ff2bd6' },
  { n: 3, cx: 800, cy: 170, label: '03 BOUNCE', color: '#ffe600' },
  { n: 4, cx: 200, cy: 340, label: '04 PULSE', color: '#39ff14' },
  { n: 5, cx: 500, cy: 340, label: '05 ORBIT', color: '#ff6a00' },
  { n: 6, cx: 800, cy: 340, label: '06 WAVE', color: '#9d7bff' },
  { n: 7, cx: 200, cy: 510, label: '07 EXPANDING RING', color: '#00ffa3' },
  { n: 8, cx: 500, cy: 510, label: '08 COLOR SQUARE', color: '#ff3b5c' },
  { n: 9, cx: 800, cy: 510, label: '09 IOS TICKS', color: '#f2f2f2' },
];

const r1 = (v) => Math.round(v * 10) / 10;
const clamp01 = (v) => min(1, max(0, v));

function seedPhases() {
  return {
    bounce: [0, 0.17, 0.34], // stagger for 3 bouncing dots (in cycles)
    pulse: 0,                // pulse phase (radians)
    arc: 0,                  // rotating arc start (radians)
  };
}

// Generic box part with shared defaults; `fields` override.
function part(id, fields) {
  return Object.assign({ id, widget: 'box', duration: DUR, curve: 'linear', opacity: 1 }, fields);
}

// Round box centred on (cx, cy).
function disc(id, cx, cy, d, color, extra) {
  return part(id, Object.assign({
    x: r1(cx - d / 2), y: r1(cy - d / 2), w: r1(d), h: r1(d), radius: r1(d / 2), color,
  }, extra));
}

// Transparent ring centred on (cx, cy).
function ring(id, cx, cy, d, color, bw, extra) {
  return part(id, Object.assign({
    x: r1(cx - d / 2), y: r1(cy - d / 2), w: r1(d), h: r1(d), radius: r1(d / 2),
    color: '#00000000', borderWidth: bw, borderColor: color,
  }, extra));
}

// Caption text under a cell.
function caption(c) {
  return {
    id: `caption${c.n}`, widget: 'text',
    x: c.cx - 130, y: c.cy + 74, w: 260, h: 26,
    text: c.label, textColor: c.color, fontSize: 15,
    color: '#00000000', opacity: 1, duration: DUR, curve: 'linear',
  };
}

// HSV hue (0..1, s=1, v=1) to "#rrggbb".
function hueHex(h) {
  const hh = ((h % 1) + 1) % 1;
  const ch = (n) => {
    const k = (n + hh * 6) % 6;
    const v = 1 - max(0, min(k, 4 - k, 1));
    return Math.round(v * 255);
  };
  return '#' + [ch(5), ch(3), ch(1)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

function build(state, tick, full) {
  const p = state.ph || (state.ph = seedPhases());
  const out = [];
  if (full) out.push(part('bg', { x: 0, y: 0, w: W, h: H, radius: 0, color: BG }));

  // 1) Chase ring: 8 dots on a circle, head lit, tail fading.
  {
    const c = CELLS[0];
    const head = tick % 8;
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8 - Math.PI / 2;
      const k = (head - i + 8) % 8; // 0 = head
      out.push(disc(`ld1_p${i}`, c.cx + 42 * cos(a), c.cy + 42 * sin(a), 12, c.color, {
        opacity: clamp01(0.12 + 0.88 * (1 - k / 8)),
        shadow: k === 0 ? 14 : k === 1 ? 6 : 0,
        curve: 'easeOut',
      }));
    }
  }

  // 2) Rotating arc: faint ring track plus one bright orbiting dot with trail.
  {
    const c = CELLS[1];
    const a = p.arc + (tick * TAU) / 6;
    out.push(ring('ld2_ring', c.cx, c.cy, 84, c.color, 4, { opacity: 0.25, curve: 'linear' }));
    out.push(disc('ld2_p0', c.cx + 42 * cos(a), c.cy + 42 * sin(a), 14, c.color, {
      shadow: 16, curve: 'linear',
    }));
    const b = a - 0.45;
    out.push(disc('ld2_p1', c.cx + 42 * cos(b), c.cy + 42 * sin(b), 9, c.color, {
      opacity: 0.45, shadow: 4, curve: 'linear',
    }));
  }

  // 3) Three bouncing dots with staggered phase.
  {
    const c = CELLS[2];
    for (let i = 0; i < 3; i++) {
      const ph = tick * 0.5 + p.bounce[i];
      const lift = max(0, sin(ph * TAU));
      const y = c.cy + 12 - 36 * lift;
      out.push(disc(`ld3_p${i}`, c.cx + (i - 1) * 40, y, 18, c.color, {
        shadow: 10, curve: 'bounceOut',
      }));
    }
  }

  // 4) Pulsing circle: core breathes in size, opacity and glow; halo opposes it.
  {
    const c = CELLS[3];
    const s = 0.5 + 0.5 * sin(tick * TAU / 6 + p.pulse);
    out.push(ring('ld4_halo', c.cx, c.cy, 46 + 30 * s, c.color, 3, {
      opacity: clamp01(0.15 + 0.6 * (1 - s)), curve: 'easeInOut',
    }));
    out.push(disc('ld4_core', c.cx, c.cy, 22 + 18 * s, c.color, {
      opacity: clamp01(0.55 + 0.45 * s), shadow: 6 + 16 * s, curve: 'easeInOut',
    }));
  }

  // 5) Orbiting dual dots, opposite each other, over a faint track.
  {
    const c = CELLS[4];
    const a = (tick * TAU) / 12;
    out.push(ring('ld5_track', c.cx, c.cy, 80, c.color, 1, { opacity: 0.25, curve: 'linear' }));
    out.push(disc('ld5_p0', c.cx + 40 * cos(a), c.cy + 40 * sin(a), 16, c.color, {
      shadow: 12, curve: 'linear',
    }));
    out.push(disc('ld5_p1', c.cx + 40 * cos(a + Math.PI), c.cy + 40 * sin(a + Math.PI), 16, c.color, {
      opacity: 0.6, shadow: 8, curve: 'linear',
    }));
  }

  // 6) Dot wave row: 5 dots, sinusoidal y.
  {
    const c = CELLS[5];
    for (let i = 0; i < 5; i++) {
      const s = sin(tick * 1.2 - i * 0.9);
      out.push(disc(`ld6_p${i}`, c.cx + (i - 2) * 24, c.cy + 24 * s, 12, c.color, {
        opacity: clamp01(0.55 + 0.45 * (0.5 + 0.5 * s)),
        shadow: 6, curve: 'easeInOut',
      }));
    }
  }

  // 7) Expanding ring: two rings grow and fade, offset by half a period.
  {
    const c = CELLS[6];
    for (let r = 0; r < 2; r++) {
      const f = ((tick % 4) / 4 + r * 0.5) % 1;
      out.push(ring(`ld7_r${r}`, c.cx, c.cy, 10 + 76 * f, c.color, 3, {
        opacity: clamp01(0.9 * (1 - f)), curve: 'linear',
      }));
    }
  }

  // 8) Color-cycle square: hue shifts each tick, rotates via angle (turns).
  {
    const c = CELLS[7];
    out.push(part('ld8_sq', {
      x: c.cx - 22, y: c.cy - 22, w: 44, h: 44, radius: 8,
      color: hueHex((tick * 0.04) % 1),
      angle: tick * 0.125,
      shadow: 18, curve: 'linear',
    }));
  }

  // 9) iOS spinner: 12 bars around a circle, a bright head dims behind it.
  {
    const c = CELLS[8];
    const head = tick % 12;
    for (let i = 0; i < 12; i++) {
      const th = (i * TAU) / 12;
      const k = (head - i + 12) % 12; // 0 = head
      const bx = c.cx + 38 * cos(th);
      const by = c.cy + 38 * sin(th);
      out.push(part(`ld9_p${i}`, {
        x: r1(bx - 4), y: r1(by - 10), w: 8, h: 20, radius: 4,
        color: c.color,
        angle: th / TAU + 0.25,
        opacity: clamp01(1 - (0.85 * k) / 12),
        shadow: k === 0 ? 8 : 0,
        curve: 'linear',
      }));
    }
  }

  if (full) {
    for (const c of CELLS) out.push(caption(c));
  }
  return out;
}

export function init(state) {
  state.ph = seedPhases();
  return build(state, 0, true);
}

export function step(state, tick) {
  return build(state, tick, false);
}
