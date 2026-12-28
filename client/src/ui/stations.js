// The three stations at headquarters. Press E at one and the view glides up to it; the thing
// itself stays in the world (scenes/hq.js) and the buttons go round it.
// Nothing is decided here: every choice goes to the job as an order.
import * as THREE from 'three';
import { device } from '../core/device.js';
import { wordsIn } from '../core/words.js';
import { HATS, MONSTERS, SHOP, SUITS, ownedOf, priceOf } from '../../../shared/constants/goods.js';
import { GUNS, SLOTS } from '../../../shared/constants/weapons.js';
import { SITES, livesIn } from '../../../shared/levels/sites.js';
import { FILES, PAPERS } from '../../../shared/sim/job.js';
import { hatIcon } from './icons.js';
import { STAFF } from '../../../shared/constants/errands.js';
import { createTalk } from './talk.js';
import { EMOTES, WHEEL, isOpen } from '../../../shared/constants/emotes.js';
import { career } from '../core/career.js';
import { emoteIcon } from './emotes.js';
import { frame } from '../core/frame.js';

const $ = (id) => document.getElementById(id), css = (n) => `#${n.toString(16).padStart(6, '0')}`;
const cash = (n) => `$${n.toLocaleString('en-US')}`;
const el = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
// Where the camera goes: position, yaw, pitch, view width.
const VIEWS = { board: [[0.45, 1.5, -1.85], 0, 0.02, 60], files: [[3.565, 2.0, -3.72], 0, -0.57, 50], shop: [[-4.25, 1.72, -0.2], Math.PI / 2, -0.42, 56], locker: [[10.25, 1.16, 0.05], -Math.PI / 2 - 0.27, -0.02, 54], hatch: [[5.7, 1.4, -3.05], -0.16, -0.16, 48], stage: [[9.35, 1.2, 0.3], -Math.PI / 2 - 0.27, -0.06, 54], norm: [[4.95, 1.62, 2.35], -Math.PI / 2 - 0.1, -0.05, 48] };
// A phone is low and wide: there the plates stand beside the ware and under the papers, not over them.
if (device.mobile) { VIEWS.shop[0][2] -= 0.42; VIEWS.board[2] -= 0.09; }
const CABINET = 99; // what the mouse is over when it is over the filing cabinet
const SHELVES = { guns: ['Weapons', Object.keys(GUNS).filter((k) => GUNS[k].price)], gear: ['Upgrades', Object.keys(SHOP)] };
// What a gun is like, in three bars. Each from 0 to 1.
const GUN_BARS = [['Damage a second', (g) => Math.min(1, (g.hurt * g.bolts) / g.every / 62)], ['Reach', (g) => Math.min(1, g.far / 60)], ['Bang per battery', (g) => Math.min(1, (g.hurt * g.bolts) / g.cost / 1.9)]];

export function createStations({ order, sfx, unlocks, onClose }) {
  const root = $('station'), body = $('station-body'), mouse = new THREE.Vector2(9, 9), ray = new THREE.Raycaster();
  let kind = null, files = false, item = 0, shelf = 'guns', tab = 'suit', asked = -1, hover = -1, view = null, me = null, painted = '', hq = null;

  const close = () => { if (!kind) return; kind = null; talk.close(); root.hidden = true; hq?.perform(0); hq?.show(null); sfx.play('tick', { gain: 0.5 }); onClose(); };
  const talk = createTalk({ order, sfx, close: () => close() });
  const wares = () => SHELVES[shelf][1];
  const buy = () => { const id = wares()[item], gun = GUNS[id], owned = gun ? 0 : ownedOf(view, id); if (gun ? view.guns.includes(id) || view.money < gun.price : owned >= SHOP[id].most || view.money < priceOf(id, owned)) { sfx.play('no', { gain: 0.5 }); return; } order({ do: 'buy', what: id }); sfx.play('buy', { gain: 0.6 }); };
  const page = (by) => { item = (item + by + wares().length) % wares().length; hq?.show('shop', wares()[item]); sfx.play('tick', { gain: 0.6 }); };
  const turnTo = (s) => { shelf = s; item = 0; page(0); };
  const pack = (id) => { const { load } = view.crew[me]; if (load.includes(id) ? load.length < 2 : load.length >= SLOTS) { sfx.play('no', { gain: 0.5 }); return; } order({ do: 'pack', what: id }); sfx.play('stow', { gain: 0.5 }); };
  const take = (n) => { if (!view.contracts[n]) return; order({ do: 'contract', n }); sfx.play('paper', { gain: 0.7 }); };
  const drawer = (on) => { if (files === on) return; files = on; hover = -1; painted = ''; sfx.play('drawer', { gain: 0.7, rate: on ? 1 : 1.15 }); if (on) sfx.play('paper', { gain: 0.5 }); };
  const wear = (o) => { order({ do: 'dress', outfit: { ...view.crew[me].outfit, ...o } }); sfx.play('zip', { gain: 0.6 }); };

  // Show it, and put it on the wheel or take it off. One you have not earned yet he only shows.
  const flaunt = (id) => { const open = isOpen(EMOTES.find((e) => e.id === id), career.all), done = career.swap(id); hq?.perform(EMOTES.findIndex((e) => e.id === id) + 1); if (done) sfx.play('stow', { gain: 0.5 }); else if (open) sfx.play('no', { gain: 0.5 }); };

  // A finger has no hover: it points at a paper by touching it, and the button on the plate takes the job.
  if (device.mobile) root.addEventListener('pointerdown', (e) => { if (!e.target.closest('button, .plate')) mouse.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); });
  else root.addEventListener('pointermove', (e) => { mouse.set(((e.clientX - frame.x) / frame.w) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); });
  root.addEventListener('click', (e) => { if (kind === 'board' && !e.target.closest('button')) { if (hover === CABINET) { mouse.set(9, 9); drawer(!files); } else if (hover >= 0 && !device.mobile) take(hover); } });
  let drag = null;
  root.addEventListener('pointerdown', (e) => { drag = e.target.closest('button') ? null : e.clientX; });
  root.addEventListener('pointerup', () => { drag = null; });
  root.addEventListener('pointermove', (e) => { if (drag !== null && kind === 'shop') { hq?.turn((e.clientX - drag) * 0.012); drag = e.clientX; } });
  addEventListener('keydown', (e) => {
    if (!kind) return;
    const n = Number(e.key) - 1;
    if (STAFF[kind] && talk.press(e)) return;
    if (e.code === 'KeyE' || e.code === 'Escape') { e.preventDefault(); if (files) drawer(false); else close(); } else if (kind === 'board' && e.code === 'KeyF') drawer(!files); else if (kind === 'board' && n >= 0 && n < (files ? FILES : PAPERS)) take(n + (files ? PAPERS : 0));
    else if (kind === 'shop' && (e.code === 'ArrowLeft' || e.code === 'KeyA')) page(-1); else if (kind === 'shop' && (e.code === 'ArrowRight' || e.code === 'KeyD')) page(1);
    else if (kind === 'shop' && e.code === 'Enter' && document.activeElement?.tagName !== 'BUTTON') buy();
  });

  const back = () => { const b = el('button', 'plate back', 'Back to headquarters <i>E</i>'); b.onclick = close; return b; };
  const words = () => body.replaceChildren(el('div', 'spacer'), talk.draw());
  const PAGES = {
    hatch: words, norm: words,
    board() {
      const n = hover >= 0 && hover !== CABINET ? hover : view.chosen, c = view.contracts[n], info = el('div', 'plate info');
      if (c) {
        const s = SITES[c.site], who = livesIn(c.site, c.seed).map((k) => MONSTERS[k]);
        info.innerHTML = `<h3>${s.name} <small>${['It wanders', 'It looks for you', 'It learns'][c.danger - 1]}</small></h3>${s.special ? `<p class="inspired">Inspired by: <b>${s.special}</b></p>` : ''}<p>Reported: ${who.map((m) => `<b>${m.name}</b>. ${m.tip}`).join(' ')}</p><p class="dim">${n === view.chosen ? 'This is your next job. Click it again to put it back.' : 'Click it to take the job.'}</p>`;
        if (device.mobile) { info.querySelector('.dim').remove(); const b = el('button', 'plate buy', n === view.chosen ? 'Put it back' : 'Take this job'); b.onclick = () => take(n); info.append(b); }
      } else if (files) info.innerHTML = '<h3>Special files</h3><p class="dim">Places you may have seen before. Click a file, or press 1 to 3.</p>'; else info.innerHTML = `<h3>Pick a job</h3><p>The company keeps the quota. You get the pay on the paper, and everything you bring above the quota.</p><p class="dim">Click a paper, or press 1 to ${PAPERS}.</p>`;
      const b = el('button', 'plate cabinet', files ? 'Shut the drawer <i>F</i>' : 'Special files: the cabinet <i>F</i>'); b.onclick = () => drawer(!files);
      const row = el('div', 'pair'); row.append(b, back());
      body.replaceChildren(el('div', 'spacer'), info, row);
    },
    shop() {
      const tabs = el('div', 'tabs'); for (const [k, [name]] of Object.entries(SHELVES)) { const b = el('button', `plate tab${shelf === k ? ' on' : ''}`, name); b.onclick = () => turnTo(k); tabs.append(b); }
      const arrows = () => { const row = el('div', 'arrows'); for (const by of [-1, 1]) { const b = el('button', 'arrow', by < 0 ? '&#9664;' : '&#9654;'); b.setAttribute('aria-label', by < 0 ? 'Previous item' : 'Next item'); b.onclick = () => page(by); row.append(b); } return row; };
      if (shelf === 'guns') {
        const id = wares()[item], g = GUNS[id], own = view.guns.includes(id), short = view.money < g.price;
        const info = el('div', 'plate ware', `<h3>${g.name}<small>${item + 1} / ${wares().length}</small></h3><p>${g.what}</p>${(g.bars || GUN_BARS.map(([name, f]) => [name, f(g)])).map(([name, k, says]) => `<div class="gauge"><span>${name}${says ? ` <b>${says}</b>` : ''}</span><div class="bar"><i style="width:${Math.max(4, k * 100)}%"></i></div></div>`).join('')}<div class="pips"><span>${own ? 'Yours. Pack it at your locker' : 'One for everybody in the crew'}</span></div>`);
        const b = el('button', `plate buy${own || short ? ' cannot' : ''}`, own ? 'Already yours' : short ? `${cash(g.price)} &middot; you are ${cash(g.price - view.money)} short` : `Buy for ${cash(g.price)}`); b.onclick = buy; info.append(b);
        body.replaceChildren(el('div', 'wallet', `Bank <b>${cash(view.money)}</b>`), tabs, arrows(), el('div', 'spacer'), info, back()); return;
      }
      const id = wares()[item], g = SHOP[id], owned = ownedOf(view, id), full = owned >= g.most, price = priceOf(id, owned), top = g.levels.at(-1), low = g.kit ? 0 : g.levels[0] * 0.6, wide = (v) => `${Math.max(3, ((v - low) / (top - low)) * 100)}%`;
      const wallet = el('div', 'wallet', `Bank <b>${cash(view.money)}</b>`), row = el('div', 'arrows');
      for (const by of [-1, 1]) { const b = el('button', 'arrow', by < 0 ? '&#9664;' : '&#9654;'); b.setAttribute('aria-label', by < 0 ? 'Previous item' : 'Next item'); b.onclick = () => page(by); row.append(b); }
      const info = el('div', 'plate ware', `<h3>${g.name}<small>${item + 1} / ${wares().length}</small></h3><p>${g.what}</p>
        <div class="stat"><span>${g.stat}</span><span>${g.levels[owned]}${full ? '' : ` <em>&#8594; ${g.levels[owned + 1]}</em>`}</span></div>
        <div class="bar"><i class="next" style="width:${wide(g.levels[Math.min(g.most, owned + 1)])}"></i><i style="width:${wide(g.levels[owned])}"></i></div>
        <div class="pips">${Array.from({ length: g.most }, (_, i) => `<i class="${i < owned ? 'on' : ''}"></i>`).join('')}<span>${full ? 'Sold out' : g.kit ? `${owned} in the bag` : owned ? `Level ${owned}` : 'Not owned'}</span></div>`);
      const b = el('button', `plate buy${full || view.money < price ? ' cannot' : ''}`, full ? 'Nothing left to buy' : view.money < price ? `${cash(price)} &middot; you are ${cash(price - view.money)} short` : `Buy for ${cash(price)}`);
      b.onclick = buy;
      info.append(b);
      body.replaceChildren(wallet, tabs, row, el('div', 'spacer'), info, back());
    },
    locker() {
      const o = view.crew[me].outfit, tabs = el('div', 'tabs'), grid = el('div', 'grid');
      for (const [id, name] of [['suit', 'Suits'], ['hat', 'Hats'], ['guns', 'Weapons'], ['emotes', 'Emotes']]) { const b = el('button', `plate tab${tab === id ? ' on' : ''}`, name); b.onclick = () => { tab = id; asked = -1; painted = ''; hq?.perform(0); sfx.play('tick', { gain: 0.6 }); }; tabs.append(b); }
      if (tab === 'guns') {
        const { load } = view.crew[me], side = el('div', 'side'); grid.classList.add('guns');
        for (const id of Object.keys(GUNS).filter((k) => view.guns.includes(k))) { const on = load.includes(id), b = el('button', `tile${on ? ' on' : ''}`, `<img src="./icons/${id}.webp" alt=""><span>${GUNS[id].name}</span><small>${on ? `Slot ${load.indexOf(id) + 1}` : 'Left here'}</small>`); b.setAttribute('aria-pressed', on); b.onclick = () => pack(id); grid.append(b); }
        side.append(el('h2', '', 'Your locker'), tabs, grid, el('p', 'plate', `${load.length} of ${SLOTS} packed. Leave a slot empty if you hope to find something old.`), back()); body.replaceChildren(side); return;
      }
      if (tab === 'emotes') {
        const { wheel } = career.all, side = el('div', 'side'), have = (what, most) => (what === 'earned' ? `${Math.floor((career.all.earned / most) * 100)}%` : `${career.all[what]}/${most}`); grid.classList.add('guns', 'emotes');
        for (const e of EMOTES) {
          const mine = isOpen(e, career.all), on = wheel.includes(e.id), b = el('button', `tile${on ? ' on' : ''}${mine ? '' : ' shut'}`, `${emoteIcon(e.id)}<span>${e.name}</span><small>${on ? 'On the wheel' : mine ? 'Yours' : `${e.need[2]}: ${have(...e.need)}`}</small>`);
          b.setAttribute('aria-pressed', on); b.onclick = () => flaunt(e.id); b.onpointerenter = () => sfx.cue(e.id); grid.append(b);
        }
        side.append(el('h2', '', 'Your locker'), tabs, grid, el('p', 'plate', `${wheel.length} of ${WHEEL} on the wheel${wheel.length >= WHEEL ? ', which is full. Take one off to make room.' : device.mobile ? '. The face button opens it.' : '. Hold <b>B</b> to use them.'}`), back()); body.replaceChildren(side); return;
      }
      const colour = css(SUITS[o.color][1]);
      (tab === 'suit' ? SUITS.map(([name, c]) => [name, `<svg viewBox="0 0 60 70"><path d="M30 6c14 0 22 10 22 24v22c0 8-6 13-22 13S8 60 8 52V30C8 16 16 6 30 6z" fill="${css(c)}"/><rect x="14" y="19" width="32" height="15" rx="7.5" fill="#050d0a" stroke="#17181b" stroke-width="3"/><ellipse cx="25" cy="26.5" rx="2.4" ry="3" fill="#e8fff2"/><ellipse cx="35" cy="26.5" rx="2.4" ry="3" fill="#e8fff2"/><path d="M8 46h44" stroke="#17181b" stroke-width="4"/></svg>`]) : HATS.map(({ name }, i) => [name, hatIcon(i, colour)]))
        .forEach(([name, icon], i) => {
          const hat = tab === 'hat', on = (hat ? o.hat : o.color) === i, locked = hat && !on && !unlocks.has(i), b = el('button', `tile${on ? ' on' : ''}${locked ? ' locked' : ''}`, `${icon}<span>${name}</span>`); b.setAttribute('aria-pressed', on);
          if (locked) b.setAttribute('aria-label', `${name}, locked. ${unlocks.how(i)}`);
          b.onclick = () => { asked = locked ? i : -1; if (locked) { sfx.play('no', { gain: 0.4 }); painted = ''; } else wear(hat ? { hat: i } : { color: i }); }; grid.append(b);
        });
      const side = el('div', 'side'); side.append(el('h2', '', 'Your locker'), tabs, grid, ...(tab === 'hat' ? [el('p', 'plate how', asked < 0 ? 'Dark ones must be earned. Pick one to see how.' : `<b>${HATS[asked].name}.</b> ${unlocks.how(asked)}`)] : []), back()); grid.classList.toggle('hats', tab === 'hat');
      body.replaceChildren(side);
    },
  };

  return {
    get kind() { return kind; }, close,
    get view() { return kind && VIEWS[files ? 'files' : kind === 'locker' && tab === 'emotes' ? 'stage' : kind]; },
    open(what, scene) {
      kind = what; if (STAFF[what]) talk.open(what, view, scene); asked = -1; files = false; hq = scene; hover = -1; painted = ''; mouse.set(9, 9);
      root.hidden = false; root.className = what;
      hq.show(what, wares()[item]);
      if (!STAFF[what]) sfx.play(what === 'locker' ? 'creak' : what === 'board' ? 'paper' : 'ding', { gain: 0.4, rate: what === 'shop' ? 1.4 : 1.2 });
    },
    // Every frame while open. Buttons are rebuilt only when something they show has changed.
    update(view_, me_, camera) {
      view = view_; me = me_;
      if (!kind) return;
      if (kind === 'board') {
        ray.setFromCamera(mouse, camera);
        const hit = ray.intersectObjects(hq.papers)[0], n = hit && (hit.object.userData.contract === CABINET || hit.object.userData.contract >= PAPERS === files) ? hit.object.userData.contract : -1;
        if (n !== hover) { hover = n; if (n >= 0) sfx.play('tick', { gain: 0.25 }); }
        root.style.cursor = hover >= 0 ? 'pointer' : 'default';
        hq.show('board', undefined, hover, files);
      } else root.style.cursor = 'default';
      const now = JSON.stringify([kind, files, hover, item, shelf, tab, view.guns, view.crew[me]?.load, view.money, view.up, view.kits, STAFF[kind] && talk.key, view.chosen, view.crew[me]?.outfit, unlocks.quests, career.all]);
      if (now === painted) { if (STAFF[kind]) talk.tick(view); return; }
      painted = now;
      const had = document.activeElement?.className;
      const down = body.querySelector('.grid')?.scrollTop || 0; PAGES[kind](); wordsIn(body); body.querySelector('.grid')?.scrollTo(0, down);
      if (had && root.contains(document.activeElement) === false) [...body.querySelectorAll('button')].find((b) => b.className === had)?.focus({ preventScroll: true });
    },
  };
}
