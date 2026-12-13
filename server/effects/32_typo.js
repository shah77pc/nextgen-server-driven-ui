export const meta = { id: 'typo', label: 'Kinetic Typography' };

// Canvas 1000 x 680.
const CANVAS_W = 1000;
const CANVAS_H = 680;
const CX = 500;
const CY = 340;

const WORDS = ['CREATE', 'MOTION', 'DESIGN', 'FLUTTER', 'LIVE', 'NEXT GEN'];
const SUBS = [
  'make it move',
  'motion is the message',
  'built to be seen',
  'light on the wing',
  'right now, on screen',
  'what comes next',
];

const SLOTS = 12;          // letter slots L0..L11
const FONT = 90;           // base font size
const GLYPH = 0.6;         // approx glyph width = GLYPH * fontSize
const ADVANCE = Math.round(GLYPH * FONT); // 54
const LH = 140;            // letter box height
const TOP = CY - LH / 2;   // resting top y of letter boxes = 270
const AMP = 14;            // bob amplitude px
const SPEED = 0.45;        // wave speed (rad per tick)
const PHASE = 0.6;         // phase step per letter
const HOLD = 6;            // frames each word stays
const OFF_UP = -220;       // offscreen above canvas
const OFF_DOWN = 900;      // offscreen below canvas

function hsvToHex(h, s, v) {
  const c = v * s;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r = 0;
  let g = 0;
  let b = 0;
  if (hp < 1) {
    r = c; g = x;
  } else if (hp < 2) {
    r = x; g = c;
  } else if (hp < 3) {
    g = c; b = x;
  } else if (hp < 4) {
    g = x; b = c;
  } else if (hp < 5) {
    r = x; b = c;
  } else {
    r = c; b = x;
  }
  const m = v - c;
  const hex = (n) => Math.round((n + m) * 255).toString(16).padStart(2, '0');
  return '#' + hex(r) + hex(g) + hex(b);
}

function bobY(i, tick) {
  return TOP + Math.round(AMP * Math.sin(tick * SPEED + i * PHASE));
}

function setWord(state, idx) {
  const chars = Array.from(WORDS[idx]);
  state.word = idx;
  state.len = chars.length;
  state.chars = [];
  state.homeX = [];
  const totalW = chars.length * ADVANCE;
  const startX = Math.round(CX - totalW / 2);
  for (let i = 0; i < SLOTS; i++) {
    state.chars.push(i < chars.length ? chars[i] : '');
    state.homeX.push(startX + i * ADVANCE);
  }
}

function seed(state) {
  state.phase = 'hold';   // hold -> out -> snap -> in -> hold
  state.inWord = 0;
  setWord(state, 0);
}

function letterComp(state, i, y, opacity, duration, curve, tick) {
  return {
    id: 'L' + i,
    widget: 'text',
    x: state.homeX[i],
    y: y,
    w: ADVANCE,
    h: LH,
    text: state.chars[i],
    color: hsvToHex((i * 30 + tick * 10) % 360, 0.85, 1.0),
    fontSize: Math.round(FONT + 8 * Math.sin(tick * 0.4 + i * PHASE)),
    opacity: opacity,
    shadow: 18,
    duration: duration,
    curve: curve,
  };
}

function hiddenComp(i) {
  return {
    id: 'L' + i,
    widget: 'text',
    x: 0,
    y: TOP,
    w: ADVANCE,
    h: LH,
    text: '',
    color: '#ffffffff',
    fontSize: FONT,
    opacity: 0,
    shadow: 0,
    duration: 1,
    curve: 'linear',
  };
}

function subComp(state, opacity, duration, curve) {
  return {
    id: 'sub',
    widget: 'text',
    x: 0,
    y: 460,
    w: CANVAS_W,
    h: 50,
    text: SUBS[state.word],
    color: '#b3ffffff',
    fontSize: 26,
    opacity: opacity,
    duration: duration,
    curve: curve,
  };
}

function bgComp() {
  return {
    id: 'bg',
    widget: 'box',
    x: 0,
    y: 0,
    w: CANVAS_W,
    h: CANVAS_H,
    color: '#0b0a1a',
    gradient: ['#0b0a1a', '#2b0a3d', '#06141f'],
    radius: 0,
    opacity: 1,
    duration: 1,
    curve: 'linear',
  };
}

export function init(state) {
  seed(state);
  const comps = [bgComp()];
  for (let i = 0; i < SLOTS; i++) {
    if (i < state.len) {
      comps.push({
        ...letterComp(state, i, bobY(i, 0), 1, 700, 'easeInOut', 0),
      });
    } else {
      comps.push(hiddenComp(i));
    }
  }
  comps.push(subComp(state, 0.9, 400, 'easeOut'));
  return comps;
}

export function step(state, tick) {
  if (state.phase === undefined) seed(state);
  const out = [];

  if (state.phase === 'hold') {
    for (let i = 0; i < state.len; i++) {
      out.push(letterComp(state, i, bobY(i, tick), 1, 700, 'easeInOut', tick));
    }
    state.inWord += 1;
    if (state.inWord >= HOLD) state.phase = 'out';
    return out;
  }

  if (state.phase === 'out') {
    // Old letters fly out: even slots up, odd slots down.
    for (let i = 0; i < state.len; i++) {
      const y = i % 2 === 0 ? TOP + OFF_UP - TOP : TOP + OFF_DOWN - TOP;
      out.push(letterComp(state, i, y, 0, 500, 'easeOut', tick));
    }
    out.push(subComp(state, 0, 300, 'easeOut'));
    state.phase = 'snap';
    return out;
  }

  if (state.phase === 'snap') {
    // Swap in the next word, parked offscreen and invisible.
    setWord(state, (state.word + 1) % WORDS.length);
    for (let i = 0; i < SLOTS; i++) {
      if (i < state.len) {
        const y = i % 2 === 0 ? OFF_UP : OFF_DOWN;
        out.push(letterComp(state, i, y, 0, 1, 'linear', tick));
      } else {
        out.push(hiddenComp(i));
      }
    }
    out.push(subComp(state, 0, 1, 'linear'));
    state.inWord = 0;
    state.phase = 'in';
    return out;
  }

  if (state.phase === 'in') {
    // New letters fly in to their home slots, staggered by duration.
    for (let i = 0; i < state.len; i++) {
      out.push(letterComp(state, i, bobY(i, tick), 1, 350 + i * 25, 'bounceOut', tick));
    }
    out.push(subComp(state, 0.9, 400, 'easeOut'));
    state.phase = 'hold';
    return out;
  }

  return out;
}
