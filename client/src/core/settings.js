// What the player has chosen in the settings screen, kept in this browser.
// Quality is one of four levels; a feature switched by hand overrides the level.
import { config } from './config.js';

const KEY = 'paremoval.settings';
export const LEVELS = ['low', 'medium', 'high', 'ultra'];
// id: [name, what it does]. All of them really change the picture; see resolve() in graphics.js.
export const FEATURES = {
  shadows: ['Shadows', 'Your lamp throws shadows'],
  lampShadows: ['Room lamp shadows', 'So do the lamps in the building'],
  smooth: ['Smooth edges', 'Takes the stairs off slanted lines'],
  rich: ['Rich surfaces', 'Shine, bumps and scratches'],
  corners: ['Soft corners', 'Creases and corners get darker, as they do in life'],
  glow: ['Glow', 'Bright lamps bleed into the air'],
  auto: ['Keep it fast', 'Shrinks the picture if the game slows down'],
};
export const MODS = {
  grain: ['Film grain', 'The gritty camera look. On from the start.'],
  pixels: ['Chunky pixels', 'Big square dots, like a very old console.'],
  mono: ['Old film', 'Black and white, with deep shadows.'],
  night: ['Night vision', 'Everything in glowing green, and a bit brighter.'],
  toy: ['Toy box', 'Loud, cheerful colours. Somehow worse.'],
};

let data = { quality: 'medium', features: {}, volume: 80, music: 70, mouse: 100, mods: { grain: true } };
try {
  const saved = JSON.parse(localStorage.getItem(KEY)) || {};
  const flags = (o, known) => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => Object.hasOwn(known, k) && typeof v === 'boolean'));
  const number = (v, least, most, other) => (Number.isFinite(v) ? Math.min(most, Math.max(least, v)) : other);
  data = { quality: LEVELS.includes(saved.quality) ? saved.quality : data.quality, features: flags(saved.features, FEATURES), volume: number(saved.volume, 0, 100, data.volume), music: number(saved.music, 0, 100, data.music), mouse: number(saved.mouse, 20, 300, data.mouse), mods: { ...data.mods, ...flags(saved.mods, MODS) } };
} catch { /* broken settings start fresh */ }
if (LEVELS.includes(config.graphics)) { data.quality = config.graphics; data.features = {}; } // ?graphics=low

const ears = new Set();
export const settings = {
  get all() { return data; },
  set(change) {
    data = { ...data, ...change };
    localStorage.setItem(KEY, JSON.stringify(data));
    for (const f of ears) f(data);
  },
  // Calls f now, and again after every change.
  watch(f) { ears.add(f); f(data); return () => ears.delete(f); },
};
