// Effect #50 - Grand Finale. Pure ESM, no imports, no deps.
// Layers: centerpiece hue-cycling title, counter-rotating orbit halo, fireworks pool.

export const meta = { id: 'finale', label: 'Grand Finale' };

const W = 1000;
const H = 680;
const CX = 500;
const CY = 300;
const R_OUT = 250;
const R_IN = 190;
const DOTS = 12;          // dots per ring
const BURSTS = 3;
const PARTS = 10;
const LIFE = 9;           // frames per burst lifecycle
const TWO_PI = Math.PI * 2;

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function r0(v) {
  return Math.round(v);
}

function r2(v) {
  return Math.round(v * 100) / 100;
}

// HSL -> "#rrggbb". h in degrees, s and l in 0..1.
function hsl(h, s, l) {
  const hh = ((h % 360) + 360) % 360;
  const sc = clamp01(s);
  const lc = clamp01(l);
  const c = (1 - Math.abs(2 * lc - 1)) * sc;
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
  const m = lc - c / 2;
  const to = (v) => {
    const n = Math.max(0, Math.min(255, Math.round((v + m) * 255)));
    return n.toString(16).padStart(2, '0');
  };
  return '#' + to(r) + to(g) + to(b);
}

// (Re)roll a firework burst. rand() supplies randomness; deterministic in init.
function rollBurst(b, state, cx, cy, hue, rand, snap) {
  const parts = [];
  for (let i = 0; i < PARTS; i++) {
    parts.push({
      a: (i / PARTS) * TWO_PI + rand() * 0.3,
      s: 22 + rand() * 22,
      dh: i * 12,
    });
  }
  state.bursts[b] = { cx, cy, hue, age: 0, life: LIFE, parts, snap };
}

function partComp(b, i, bu, dur, curve) {
  const p = bu.parts[i];
  const d = p.s * bu.age * 0.6;
  const x = bu.cx + Math.cos(p.a) * d;
  const y = bu.cy + Math.sin(p.a) * d + 1.2 * bu.age * bu.age; // gravity
  const t = bu.age / bu.life;
  const size = r0(18 - 10 * t);
  const op = bu.age === 0 ? 1 : clamp01(1 - t);
  return {
    id: 'fw' + b + '_p' + i,
    widget: 'box',
    x: r0(x - size / 2),
    y: r0(y - size / 2),
    w: size,
    h: size,
    radius: size / 2,
    color: hsl(bu.hue + p.dh, 1, 0.62),
    opacity: r2(op),
    shadow: 18,
    duration: dur,
    curve: curve,
  };
}

function ring(id, R, hue, dur, curve, opacity) {
  return {
    id: id,
    widget: 'box',
    x: CX - R,
    y: CY - R,
    w: R * 2,
    h: R * 2,
    radius: R,
    color: '#00000000',
    borderWidth: 3,
    borderColor: hsl(hue, 1, 0.6),
    shadow: 14,
    opacity: r2(opacity),
    duration: dur,
    curve: curve,
  };
}

// Build every animated component for this tick. Shared by init() and step().
function frame(state, tick, dur, curve) {
  const out = [];
  const th = (tick * 8) % 360;
  const pulse = Math.sin(tick * 0.45);
  const breathe = 0.5 + 0.5 * Math.sin(tick * 0.6);

  // 1) rings (back layer)
  out.push(ring('ring0', R_OUT, th + 120, dur, curve, 0.55 + 0.45 * breathe));
  out.push(ring('ring1', R_IN, th + 240, dur, curve, 0.55 + 0.45 * (1 - breathe)));

  // 2) fireworks
  for (let b = 0; b < BURSTS; b++) {
    const bu = state.bursts[b];
    const pdur = bu.snap ? 1 : dur;
    const pcurve = bu.snap ? 'linear' : curve;
    for (let i = 0; i < PARTS; i++) {
      out.push(partComp(b, i, bu, pdur, pcurve));
    }
  }

  // 3) title: glow layer behind, crisp layer on top
  out.push({
    id: 'titleGlow',
    widget: 'text',
    x: 0,
    y: 230,
    w: W,
    h: 140,
    text: 'NEXT GEN',
    fontSize: r0(124 + 12 * pulse),
    color: hsl(th + 60, 1, 0.6),
    opacity: 0.4,
    shadow: r0(60 + 25 * breathe),
    duration: dur,
    curve: curve,
  });
  out.push({
    id: 'title',
    widget: 'text',
    x: 0,
    y: 230,
    w: W,
    h: 140,
    text: 'NEXT GEN',
    fontSize: r0(118 + 10 * pulse),
    color: hsl(th, 1, 0.7),
    opacity: 1,
    shadow: r0(26 + 18 * breathe),
    duration: dur,
    curve: curve,
  });

  // subtitle fading in/out
  out.push({
    id: 'sub',
    widget: 'text',
    x: 0,
    y: 382,
    w: W,
    h: 40,
    text: 'server-driven  ·  50 scenes',
    fontSize: 26,
    color: hsl(th + 180, 0.9, 0.78),
    opacity: r2(0.15 + 0.85 * breathe),
    shadow: 10,
    duration: dur,
    curve: curve,
  });

  // tag line at top
  out.push({
    id: 'tag',
    widget: 'text',
    x: 0,
    y: 36,
    w: W,
    h: 30,
    text: 'GRAND FINALE',
    fontSize: 20,
    color: hsl(th + 300, 1, 0.8),
    opacity: r2(0.4 + 0.6 * (1 - breathe)),
    shadow: 12,
    duration: dur,
    curve: curve,
  });

  // 4) orbit halo (front layer). Phases live in state.orbit, set by advance().
  const orbit = state.orbit;
  for (let i = 0; i < DOTS * 2; i++) {
    const ringIdx = i < DOTS ? 0 : 1;
    const k = i % DOTS;
    const R = ringIdx === 0 ? R_OUT : R_IN;
    const ang = (ringIdx === 0 ? orbit.p0 : orbit.p1) + (k * TWO_PI) / DOTS;
    const x = CX + R * Math.cos(ang);
    const y = CY + R * Math.sin(ang);
    const hue = (i * 15 + tick * 10) % 360;
    out.push({
      id: 'halo' + i,
      widget: 'box',
      x: r0(x - 10),
      y: r0(y - 10),
      w: 20,
      h: 20,
      radius: 10,
      color: hsl(hue, 1, 0.62),
      opacity: 1,
      shadow: 18,
      duration: dur,
      curve: curve,
    });
  }

  return out;
}

// Orbit phases advance from tick; counter-rotating rings.
function advance(state, tick) {
  state.tick = tick;
  state.orbit = { p0: tick * 0.22, p1: -tick * 0.34 };
}

export function init(state) {
  state.tick = 0;
  state.orbit = { p0: 0, p1: 0 };
  state.bursts = [];
  const seeds = [
    [220, 170, 0.2],
    [790, 200, 0.7],
    [520, 520, 0.45],
  ];
  const fixed = () => 0.5; // deterministic opening
  for (let b = 0; b < BURSTS; b++) {
    rollBurst(b, state, seeds[b][0], seeds[b][1], seeds[b][2] * 360, fixed, false);
    state.bursts[b].age = b * 3; // stagger lifecycles
  }
  return [
    {
      id: 'bg',
      widget: 'box',
      x: 0,
      y: 0,
      w: W,
      h: H,
      radius: 0,
      color: '#0a0418',
      gradient: ['#2b0a4a', '#0a0418', '#031b2e'],
      opacity: 1,
    },
    ...frame(state, 0, 700, 'easeOut'),
  ];
}

export function step(state, tick) {
  advance(state, tick);
  const rand = Math.random;
  for (let b = 0; b < BURSTS; b++) {
    const bu = state.bursts[b];
    bu.snap = false;
    bu.age += 1;
    if (bu.age >= bu.life) {
      // recycle: new spot and colour, snap to centre (duration 1)
      rollBurst(
        b,
        state,
        120 + rand() * 760,
        90 + rand() * 380,
        rand() * 360,
        rand,
        true
      );
    }
  }
  return frame(state, tick, 700, 'easeOut');
}
