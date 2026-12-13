// Director: loads every effect module in ./effects, holds the authoritative
// scene, steps the current effect each frame, and rotates between effects.
// An effect module exports:
//   meta: { id, label }
//   init(state) -> [components]           full scene for this effect
//   step(state, tick) -> [components]     changed components to animate each frame
// Components use only the client's vocabulary (box|text|icon + x,y,w,h,color,
// gradient,textColor,text,fontSize,icon,radius,opacity,angle,shadow,
// borderWidth,borderColor,duration,curve).

import { readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const CANVAS = { w: 1000, h: 680 };
const EFFECTS_DIR = join(dirname(fileURLToPath(import.meta.url)), 'effects');
const AUTO_SWITCH = 20; // frames before auto-advancing to the next effect

const effects = []; // { meta, init, step, file }
let idx = 0;
let tick = 0;
let framesOnEffect = 0;
let state = {};
let snapshot = new Map(); // id -> component (current rendered state)

export async function loadEffects() {
  effects.length = 0;
  let files = [];
  try { files = readdirSync(EFFECTS_DIR).filter((f) => f.endsWith('.js')); } catch { files = []; }
  files.sort();
  for (const f of files) {
    try {
      const mod = await import(pathToFileURL(join(EFFECTS_DIR, f)).href);
      if (mod.meta?.id && typeof mod.init === 'function' && typeof mod.step === 'function') {
        effects.push({ meta: mod.meta, init: mod.init, step: mod.step, file: f });
      } else {
        console.error('effect missing meta/init/step:', f);
      }
    } catch (e) {
      console.error('failed to load effect', f, '-', e.message);
    }
  }
  if (effects.length) buildScene();
  return effects.map((e) => e.meta.id);
}

export function effectCount() { return effects.length; }

function cur() { return effects[idx]; }

function ensureBg(comps) {
  if (comps.some((c) => c.id === 'bg')) return comps;
  return [{ id: 'bg', widget: 'box', x: 0, y: 0, w: CANVAS.w, h: CANVAS.h, color: '#010409' }, ...comps];
}

function hud(e) {
  return [
    { id: '__label', widget: 'text', x: 40, y: 22, w: 920, h: 28,
      text: `${idx + 1}/${effects.length}  ·  ${e.meta.label}`, color: '#8b949e', fontSize: 18 },
    { id: '__next', widget: 'button', x: 838, y: 620, w: 132, h: 44, text: 'Next >',
      color: '#161b22', textColor: '#e6edf3', radius: 10, borderWidth: 1, borderColor: '#30363d' },
  ];
}

function buildScene() {
  const e = cur();
  state = {};
  tick = 0;
  framesOnEffect = 0;
  let comps = [];
  try { comps = e.init(state) || []; } catch (err) { console.error('init', e.file, '-', err.message); }
  const full = [...ensureBg(comps), ...hud(e)];
  snapshot = new Map(full.map((c) => [c.id, c]));
}

// Full scene for a (re)connecting client: exact current state.
export function sceneMessage() {
  return { t: 'scene', canvas: CANVAS, components: [...snapshot.values()] };
}

// Advance one animation frame. Returns a message to broadcast, or null.
export function frame() {
  const e = cur();
  if (!e) return null;
  tick++;
  framesOnEffect++;
  if (framesOnEffect > AUTO_SWITCH) return next();
  let patch = [];
  try { patch = e.step(state, tick) || []; } catch (err) { console.error('step', e.file, '-', err.message); }
  for (const c of patch) {
    snapshot.set(c.id, { ...(snapshot.get(c.id) || {}), ...c });
  }
  return { t: 'patch', components: patch };
}

// Switch to the next effect; returns its full scene message.
export function next() {
  if (!effects.length) return null;
  idx = (idx + 1) % effects.length;
  buildScene();
  return sceneMessage();
}

// Client tap. The Next button (or any HUD/button) advances; else ignore.
export function handleTap(id) {
  if (id === '__next' || id === 'btn' || id === 'next') return next();
  return null;
}
