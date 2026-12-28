// The index: every weapon, monster and valuable, with what is worth knowing about it. Opened from the main
// menu and from pause. Everything in it comes from the same lists the game is played with, so it cannot be wrong.
// Pictures: icons/ (`tools/model-shot.mjs icons` and `loot`) and ink/ (`tools/ink-art.mjs`), only loaded when seen.
import { LOOT, MONSTERS, SHOP } from '../../../shared/constants/goods.js';
import { BUGS } from '../../../shared/constants/places.js';
import { GUNS, RELICS, RELIC_ODDS } from '../../../shared/constants/weapons.js';
import { SITES } from '../../../shared/levels/sites.js';
import { words } from '../core/words.js';

const $ = (id) => document.getElementById(id), cash = (n) => `$${n.toLocaleString('en-US')}`, base = import.meta.env.BASE_URL;
const el = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; };
const TABS = { weapons: 'Weapons', monsters: 'Monsters', valuables: 'Valuables' }, WEIGHT = ['Light', 'Medium', 'Heavy'];
const rare = (id) => (RELIC_ODDS[id] >= 20 ? 'Common' : RELIC_ODDS[id] >= 12 ? 'Uncommon' : 'Rare');

// One thing: its picture, its name, a fact or two, a line about it.
function card(file, name, facts, what = '', cls = '') {
  const c = el('article', `card ${cls}`), pic = el('img'), text = el('div'); pic.src = `${base}${file}.webp`; pic.alt = ''; pic.loading = 'lazy'; pic.decoding = 'async';
  text.append(el('h4', '', name), el('p', 'facts', facts)); if (what) text.append(el('p', '', words(what))); c.append(pic, text); return c;
}
const group = (title, note, cards, cls = '') => { const g = el('div', `cards ${cls}`); g.append(...cards); return [el('h3', '', title), ...(note ? [el('p', 'note', note)] : []), g]; };

const PAGES = {
  weapons: () => [
    ...group('Company weapons', 'Bought in the shop, and yours for good.', Object.entries(GUNS).map(([id, g]) => card(`icons/${id}`, g.name, g.price ? cash(g.price) : 'Everybody has one', g.what))),
    ...group('Tools', '', [card('icons/goods/caught', 'Trap', '3 each, every job', 'Stun a monster and trap it, or set one on the floor. A full one bursts after 90 seconds, unless it is in the elevator.'), card('icons/goods/mine', SHOP.mine.name, `${cash(SHOP.mine.price)} each`, SHOP.mine.what)]),
    ...group('Ancient weapons', 'Found in a building, one at most, often none. Gone when you leave.', Object.entries(RELICS).map(([id, r]) => card(`icons/${id}`, r.name, rare(id), r.what))),
  ],
  monsters: () => group('What we remove', 'One in a building. The money is for a full trap that gets home. Harder jobs pay more.', Object.entries(MONSTERS).map(([id, m]) => card(`ink/${id}`, m.name, `${Object.values(SITES).filter((s) => s.monsters.includes(id)).map((s) => s.name).join(', ')}. ${cash(m.value)}`, m.tip)), 'beasts'),
  valuables() {
    const all = Object.values(LOOT), shared = all[0].filter(([id]) => all.every((l) => l.some((o) => o[0] === id))), one = ([id, name, weight, least, most]) => card(`icons/goods/${id}`, name, `${cash(least)} to ${cash(most)}`, WEIGHT[weight - 1], 'small');
    return [el('p', 'note', 'Prices are rough: harder jobs pay more, and so do things that are hard to reach. Heavy things slow you down.'), ...group('Anywhere', '', shared.map(one), 'tight'),
      ...Object.entries(LOOT).flatMap(([site, list]) => group(SITES[site].name, '', [...list.filter((o) => !shared.some((s) => s[0] === o[0])).map(one), ...(site === 'museum' ? [one(['beetle', 'Giant beetle bones', 1, ...BUGS.worth])] : [])], 'tight'))];
  },
};

export function createIndex() {
  const root = $('index'), tabs = $('index-tabs'), page = $('index-page'); let tab = 'weapons', after = () => {};
  const paint = () => { for (const b of tabs.children) b.setAttribute('aria-selected', b.dataset.tab === tab); page.replaceChildren(...PAGES[tab]()); page.scrollTop = 0; };
  for (const [id, name] of Object.entries(TABS)) { const b = el('button', 'tab', name); b.type = 'button'; b.dataset.tab = id; b.setAttribute('role', 'tab'); b.onclick = () => { tab = id; paint(); }; tabs.append(b); }
  const close = () => { if (root.hidden) return; root.hidden = true; page.replaceChildren(); after(); };
  $('index-back').onclick = close;
  addEventListener('keydown', (e) => { if (e.code === 'Escape' && !root.hidden) { e.preventDefault(); close(); } });
  return { close, open(then = () => {}) { after = then; root.hidden = false; paint(); $('index-back').focus({ preventScroll: true }); } };
}
