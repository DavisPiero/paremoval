// The settings screen: Graphics, Sound, Controls, Gameplay, Mods. Opened from the main menu and from
// pause; whatever is behind it stays in view, so you see each change as you make it.
import { presetFor } from '../core/graphics.js';
import { playTrailer } from './trailer.js';
import { CHOICES, FEATURES, LEVELS, MODS, SLIDERS, settings } from '../core/settings.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; };
const KEYS = [['W A S D', 'Move'], ['Mouse', 'Look'], ['Shift', 'Sprint'], ['Space', 'Jump. Hold it to climb and vault'], ['C', 'Crouch. Slide, if you are sprinting'],
  ['E', 'Use, pick up, trap a stunned monster, push the cart, hide'], ['Q', 'Throw what you carry. Hold it to throw harder'], ['Left mouse', 'Fire, swing, wear it, open the drill\'s map'], ['Right mouse', 'Look through a scope'], ['1 to 5, wheel', 'What is in your hand'], ['T', 'Set a trap on the floor. Loot beside it is bait'], ['H', 'First aid kit'], ['B', 'Emotes. Hold it, point, let go'], ['M', 'Sound on or off'], ['Esc', 'Pause']];
const TABS = { graphics: 'Graphics', sound: 'Sound', controls: 'Controls', gameplay: 'Gameplay', mods: 'Mods' };

export function createSettings() {
  const root = $('settings'), tabs = $('settings-tabs'), page = $('settings-page');
  let tab = 'graphics', after = () => {};

  const toggle = (name, what, on, words, change) => {
    const b = el('button', 'row toggle'), text = el('span', 'what');
    b.type = 'button'; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', on);
    text.append(el('b', '', name), el('small', '', what));
    b.append(text, el('i', 'state', words[on ? 1 : 0]));
    b.onclick = () => { change(!on); paint(name); };
    return b;
  };
  const slider = (name, value, least, most, step, change, unit = '%') => {
    const row = el('label', 'row slide'), input = el('input'), out = el('output', '', `${value}${unit}`);
    Object.assign(input, { type: 'range', min: least, max: most, step, value });
    const fill = () => input.style.setProperty('--at', `${((input.value - least) / (most - least)) * 100}%`);
    input.oninput = () => { out.textContent = `${input.value}${unit}`; fill(); change(Number(input.value)); };
    fill(); row.append(el('b', '', name), input, out);
    return row;
  };

  const choice = (id, now) => {
    const row = el('div', 'row pick'), [name, options] = CHOICES[id], all = el('span', 'options'); all.setAttribute('role', 'radiogroup'); all.setAttribute('aria-label', name);
    for (const o of options) { const b = el('button', '', o); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', o === now); b.onclick = () => { settings.set({ tune: { ...settings.all.tune, [id]: o } }); paint(); }; all.append(b); }
    row.append(el('b', '', name), all); return row;
  };

  const PAGES = {
    graphics() {
      const { quality, features } = settings.all, pick = el('div', 'levels'), now = presetFor(settings.all);
      pick.setAttribute('role', 'radiogroup'); pick.setAttribute('aria-label', 'Quality');
      LEVELS.forEach((id, i) => {
        const b = el('button', 'level', id), bars = el('i');
        b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', id === quality);
        for (let k = 0; k < 4; k++) bars.append(el('u', k <= i ? 'on' : ''));
        b.prepend(bars);
        b.onclick = () => { settings.set({ quality: id, features: {}, tune: {} }); paint(id); };
        pick.append(b);
      });
      const custom = Object.keys(features).length + Object.keys(settings.all.tune).length > 0;
      return [pick, el('p', 'note', custom ? 'Your own mix. Pick a level to reset it.' : 'Slow or jerky? Go one level down.'),
        ...Object.entries(SLIDERS).map(([id, [name, least, most]]) => slider(name, now.tune[id], least, most, 5, (v) => settings.set({ tune: { ...settings.all.tune, [id]: v } }))),
        ...Object.keys(CHOICES).map((id) => choice(id, now.tune[id])),
        ...Object.entries(FEATURES).map(([id, [name, what]]) => toggle(name, what, now.features[id], ['Off', 'On'], (on) => settings.set({ features: { ...settings.all.features, [id]: on } })))];
    },
    sound: () => [slider('Volume', settings.all.volume, 0, 100, 5, (volume) => settings.set({ volume })), slider('Music', settings.all.music, 0, 100, 5, (music) => settings.set({ music })), el('p', 'note', 'M switches all sound off and on while you play.')],
    controls() {
      const list = el('dl', 'keys');
      for (const [key, what] of KEYS) list.append(el('dt', '', key), el('dd', '', what));
      return [slider('Mouse speed', settings.all.mouse, 20, 300, 5, (mouse) => settings.set({ mouse })), list];
    },
    gameplay() {
      const watch = el('button', 'watch', 'Watch the trailer'); watch.type = 'button'; watch.onclick = () => playTrailer(() => watch.focus({ preventScroll: true }));
      return [slider('View width', settings.all.wide, 65, 95, 1, (wide) => settings.set({ wide }), '°'), slider('Footstep sway', settings.all.sway, 0, 100, 5, (sway) => settings.set({ sway })),
        el('p', 'note', 'Queasy? Widen the view and turn the sway down.'), watch, ...($('pause').hidden ? [] : [el('p', 'note', 'The game does not stop while you watch.')])];
    },
    mods: () => [el('p', 'note', 'Mods change how the whole game looks.'),
      ...Object.entries(MODS).map(([id, [name, what]]) => toggle(name, what, !!settings.all.mods[id], ['Install', 'Installed'], (on) => settings.set({ mods: { ...settings.all.mods, [id]: on } })))],
  };
  // Redraws the page, and gives the keyboard back to the button that was pressed.
  function paint(name) {
    for (const b of tabs.children) b.setAttribute('aria-selected', b.dataset.tab === tab);
    const at = page.scrollTop;
    page.className = `page ${tab}`;
    page.replaceChildren(...PAGES[tab]());
    page.scrollTop = at;
    if (name) [...page.querySelectorAll('button')].find((b) => b.textContent.startsWith(name))?.focus({ preventScroll: true });
  }
  for (const [id, name] of Object.entries(TABS)) {
    const b = el('button', 'tab', name);
    b.type = 'button'; b.dataset.tab = id; b.setAttribute('role', 'tab');
    b.onclick = () => { tab = id; paint(); };
    tabs.append(b);
  }
  const close = () => { if (root.hidden) return; root.hidden = true; after(); };
  $('settings-back').onclick = close;
  addEventListener('keydown', (e) => { if (e.code === 'Escape' && !root.hidden) { e.preventDefault(); close(); } });
  return { close, open(then = () => {}) { after = then; root.hidden = false; paint(); $('settings-back').focus({ preventScroll: true }); } };
}
