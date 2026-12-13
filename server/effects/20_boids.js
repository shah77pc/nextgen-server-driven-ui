// Flocking Swarm: Reynolds boids over a dusk-sky canvas (1000 x 680).
// Pure ESM, no imports. state.boids holds {x, y, vx, vy, wa, dens} per boid.

export const meta = { id: 'boids', label: 'Flocking Swarm' };

const W = 1000;
const H = 680;
const N = 50;
const PERCEPTION = 80;
const SEP_DIST = 26;
const MAX_SPEED = 7;
const MIN_SPEED = 3.2;
const MAX_FORCE = 0.35;
const WALL_MARGIN = 70;
const WALL_FORCE = 1.0;
const DURATION = 700;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function r1(v) {
  return Math.round(v * 10) / 10;
}

// Limit a 2D vector to max magnitude. Returns [x, y].
function limit(x, y, max) {
  const m = Math.hypot(x, y);
  if (m > max && m > 0) {
    const k = max / m;
    return [x * k, y * k];
  }
  return [x, y];
}

// HSL (h in degrees, s and l in 0..100) to "#rrggbb".
function hueToHex(h, s = 85, l = 60) {
  const hh = ((h % 360) + 360) % 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ln - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hh < 60) { r = c; g = x; }
  else if (hh < 120) { r = x; g = c; }
  else if (hh < 180) { g = c; b = x; }
  else if (hh < 240) { g = x; b = c; }
  else if (hh < 300) { r = x; b = c; }
  else { r = c; b = x; }
  const hex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return '#' + hex(r) + hex(g) + hex(b);
}

function seedBoids() {
  const boids = [];
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = MIN_SPEED + Math.random() * 2;
    boids.push({
      x: 150 + Math.random() * 700,
      y: 120 + Math.random() * 440,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      wa: Math.random() * Math.PI * 2,
      dens: 0,
    });
  }
  return boids;
}

function ensure(state) {
  if (!Array.isArray(state.boids) || state.boids.length !== N) {
    state.boids = seedBoids();
  }
  return state.boids;
}

function background() {
  return {
    id: 'bg',
    widget: 'box',
    x: 0,
    y: 0,
    w: W,
    h: H,
    radius: 0,
    color: '#0b0d24',
    gradient: ['#0b0d24', '#1b1140', '#3d1d4f', '#5a2a4a'],
    opacity: 1,
  };
}

function title() {
  return {
    id: 'title',
    widget: 'text',
    x: 32,
    y: 24,
    w: 600,
    h: 44,
    text: 'Flocking Swarm',
    fontSize: 26,
    textColor: '#e9ecff',
    opacity: 0.9,
  };
}

function boidComponent(b, i) {
  const rad = Math.atan2(b.vy, b.vx);
  const deg = (rad * 180) / Math.PI;
  const k = clamp((b.dens || 0) / 9, 0, 1);
  return {
    id: 'boid' + i,
    widget: 'box',
    x: r1(b.x - 7),
    y: r1(b.y - 4),
    w: 14,
    h: 8,
    radius: 4,
    angle: rad / (2 * Math.PI),
    color: hueToHex(deg, 88, 50 + k * 20),
    opacity: r1(0.55 + 0.45 * k),
    shadow: r1(6 + k * 6),
    duration: DURATION,
    curve: 'linear',
  };
}

function seedFull(state) {
  state.boids = seedBoids();
  state.wallTick = 0;
  return state.boids;
}

function simulate(state, tick) {
  const boids = ensure(state);
  const n = boids.length;

  // Rule weights drift over time so the flock splits, swirls and regroups.
  const t = tick * 0.035;
  const wSep = 1.3 + 0.9 * Math.sin(t * 1.3);
  const wAli = 1.0 + 0.7 * Math.cos(t * 0.8);
  const wCoh = 0.9 + 0.9 * Math.sin(t * 0.55 + 1.2);

  // Pass 1: compute steering forces from a snapshot of positions and velocities.
  const forces = new Array(n);
  for (let i = 0; i < n; i++) {
    const b = boids[i];
    let cnt = 0;
    let cx = 0;
    let cy = 0;
    let avx = 0;
    let avy = 0;
    let sx = 0;
    let sy = 0;
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const o = boids[j];
      const dx = o.x - b.x;
      const dy = o.y - b.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > PERCEPTION * PERCEPTION) continue;
      cnt++;
      cx += o.x;
      cy += o.y;
      avx += o.vx;
      avy += o.vy;
      const d = Math.sqrt(d2) || 0.0001;
      if (d < SEP_DIST) {
        const k = (SEP_DIST - d) / SEP_DIST;
        sx -= (dx / d) * k;
        sy -= (dy / d) * k;
      }
    }
    b.dens = cnt;

    let fx = 0;
    let fy = 0;
    if (cnt > 0) {
      // Alignment: steer toward average neighbor velocity.
      const [alx, aly] = limit(avx / cnt - b.vx, avy / cnt - b.vy, MAX_FORCE);
      // Cohesion: steer toward neighbor center of mass.
      const [cox, coy] = limit((cx / cnt - b.x) * 0.02, (cy / cnt - b.y) * 0.02, MAX_FORCE);
      // Separation: steer away from very close boids.
      const [sepx, sepy] = limit(sx, sy, MAX_FORCE * 2);
      fx += alx * wAli + cox * wCoh + sepx * wSep;
      fy += aly * wAli + coy * wCoh + sepy * wSep;
    }

    // Gentle wander.
    b.wa += (Math.random() - 0.5) * 0.5;
    fx += Math.cos(b.wa) * 0.12;
    fy += Math.sin(b.wa) * 0.12;

    // Soft wall avoidance.
    let wx = 0;
    let wy = 0;
    if (b.x < WALL_MARGIN) wx += (WALL_MARGIN - b.x) / WALL_MARGIN;
    else if (b.x > W - WALL_MARGIN) wx -= (b.x - (W - WALL_MARGIN)) / WALL_MARGIN;
    if (b.y < WALL_MARGIN) wy += (WALL_MARGIN - b.y) / WALL_MARGIN;
    else if (b.y > H - WALL_MARGIN) wy -= (b.y - (H - WALL_MARGIN)) / WALL_MARGIN;
    fx += wx * WALL_FORCE;
    fy += wy * WALL_FORCE;

    forces[i] = [fx, fy];
  }

  // Pass 2: apply forces, clamp speed, move, hard-bound as a safety net.
  for (let i = 0; i < n; i++) {
    const b = boids[i];
    b.vx += forces[i][0];
    b.vy += forces[i][1];

    let sp = Math.hypot(b.vx, b.vy);
    if (sp < 1e-6) {
      const a = Math.random() * Math.PI * 2;
      b.vx = Math.cos(a) * MIN_SPEED;
      b.vy = Math.sin(a) * MIN_SPEED;
      sp = MIN_SPEED;
    }
    if (sp > MAX_SPEED) {
      b.vx *= MAX_SPEED / sp;
      b.vy *= MAX_SPEED / sp;
    } else if (sp < MIN_SPEED) {
      b.vx *= MIN_SPEED / sp;
      b.vy *= MIN_SPEED / sp;
    }

    b.x += b.vx;
    b.y += b.vy;

    if (b.x < 4) { b.x = 4; b.vx = Math.abs(b.vx); }
    if (b.x > W - 4) { b.x = W - 4; b.vx = -Math.abs(b.vx); }
    if (b.y < 4) { b.y = 4; b.vy = Math.abs(b.vy); }
    if (b.y > H - 4) { b.y = H - 4; b.vy = -Math.abs(b.vy); }
  }
}

export function init(state) {
  const boids = seedFull(state);
  return [background(), title(), ...boids.map(boidComponent)];
}

export function step(state, tick) {
  simulate(state, tick);
  return state.boids.map(boidComponent);
}
