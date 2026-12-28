// What the player has chosen in the settings screen, kept in this browser.
// Quality is one of four levels; a feature switched by hand overrides the level.
import { config } from './config.js';
import { device } from './device.js';

const KEY = device.mobile ? 'paremoval.settings.mobile' : 'paremoval.settings'; // a phone has its own
export const LEVELS = ['low', 'medium', 'high', 'ultra'];
// id: [name, what it does]. All of them really change the picture; see resolve() in graphics.js.
export const FEATURES = {
  smooth: ['Smooth edges', 'Takes the stairs off slanted lines'],
  rich: ['Rich surfaces', 'Shine, bumps and scratches'],
  corners: ['Soft corners', 'Creases and corners get darker, as they do in life'],
  glow: ['Glow', 'Bright lamps bleed into the air'],
  lens: ['Old camera lens', 'A slight bulge, and colours that don\'t quite line up'],
  auto: ['Keep it fast', 'Shrinks the picture if the game slows down'],
};
// Set by hand on top of the level. Choices: [name, options]. Sliders: [name, least, most]; hatching never goes to nothing, it is the look of the game.
export const CHOICES = { textures: ['Textures', ['low', 'medium', 'high']], shadows: ['Shadows', ['off', 'low', 'medium', 'high']], hatching: ['Hatching', ['simple', 'fine']] };
export const SLIDERS = { size: ['Resolution', 50, 100], hatch: ['Ink strength', 40, 140], view: ['View distance', 50, 100], ...(device.mobile ? { light: ['Brightness', 70, 160] } : {}) };
export const MODS = {
  grain: ['Film grain', 'The gritty camera look. On from the start.'],
  tape: ['Camcorder', 'An old video camera in somebody\'s hands: smeared colours, a 4:3 picture, a little static.'],
  mono: ['Old film', 'Soft greys, like a worn-out newsreel.'],
};

let data = { quality: 'medium', features: {}, tune: {}, volume: 80, music: 70, mouse: 100, touch: 100, lefty: false, wide: device.mobile ? 68 : 75, sway: 100, mods: { grain: true, tape: false } };
try {
  const saved = JSON.parse(localStorage.getItem(KEY)) || {};
  const flags = (o, known) => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => Object.hasOwn(known, k) && typeof v === 'boolean'));
  const number = (v, least, most, other) => (Number.isFinite(v) ? Math.min(most, Math.max(least, v)) : other);
  const tune = Object.fromEntries(Object.entries(saved.tune || {}).filter(([k, v]) => CHOICES[k]?.[1].includes(v) || (SLIDERS[k] && Number.isFinite(v) && v >= SLIDERS[k][1] && v <= SLIDERS[k][2])));
  data = { tune, quality: LEVELS.includes(saved.quality) ? saved.quality : data.quality, features: flags(saved.features, FEATURES), volume: number(saved.volume, 0, 100, data.volume), music: number(saved.music, 0, 100, data.music), mouse: number(saved.mouse, 20, 300, data.mouse), touch: number(saved.touch, 30, 250, data.touch), lefty: saved.lefty === true, wide: number(saved.wide, 65, 95, data.wide), sway: number(saved.sway, 0, 100, data.sway), mods: { ...data.mods, ...flags(saved.mods, MODS) } };
} catch { /* broken settings start fresh */ }
if (LEVELS.includes(config.graphics)) { data.quality = config.graphics; data.features = {}; data.tune = {}; } // ?graphics=low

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
