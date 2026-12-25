// The three stations at headquarters. Press E at one and the view glides up to it; the thing
// itself stays in the world (scenes/hq.js) and the buttons go round it.
// Nothing is decided here: every choice goes to the job as an order.
import * as THREE from 'three';
import { HATS, MONSTERS, SHOP, SUITS, ownedOf, priceOf } from '../../../shared/constants/goods.js';
import { SITES } from '../../../shared/levels/sites.js';
import { HAT_ICONS } from './icons.js';

const $ = (id) => document.getElementById(id), css = (n) => `#${n.toString(16).padStart(6, '0')}`;
const cash = (n) => `$${n.toLocaleString('en-US')}`;
const el = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
// Where the camera goes: position, yaw, pitch, view width.
const VIEWS = { board: [[0, 1.42, -3.2], 0, 0.02, 60], shop: [[-4.25, 1.72, -0.2], Math.PI / 2, -0.42, 56], locker: [[10.25, 1.16, 0.05], -Math.PI / 2 - 0.27, -0.02, 54] };
const WARES = Object.keys(SHOP);

export function createStations({ order, sfx, onClose }) {
  const root = $('station'), body = $('station-body'), mouse = new THREE.Vector2(9, 9), ray = new THREE.Raycaster();
  let kind = null, item = 0, tab = 'suit', hover = -1, view = null, me = null, painted = '', hq = null;

  const close = () => { if (!kind) return; kind = null; root.hidden = true; hq?.show(null); sfx.play('tick', { gain: 0.5 }); onClose(); };
  const buy = () => { const id = WARES[item], owned = ownedOf(view, id); if (owned >= SHOP[id].most || view.money < priceOf(id, owned)) { sfx.play('no', { gain: 0.5 }); return; } order({ do: 'buy', what: id }); sfx.play('buy', { gain: 0.6 }); };
  const page = (by) => { item = (item + by + WARES.length) % WARES.length; hq?.show('shop', WARES[item]); sfx.play('tick', { gain: 0.6 }); };
  const take = (n) => { if (!view.contracts[n]) return; order({ do: 'contract', n }); sfx.play('paper', { gain: 0.7 }); };
  const wear = (o) => { order({ do: 'dress', outfit: { ...view.crew[me].outfit, ...o } }); sfx.play('zip', { gain: 0.6 }); };

  root.addEventListener('pointermove', (e) => { mouse.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); });
  root.addEventListener('click', (e) => { if (kind === 'board' && !e.target.closest('button') && hover >= 0) take(hover); });
  let drag = null;
  root.addEventListener('pointerdown', (e) => { drag = e.target.closest('button') ? null : e.clientX; });
  root.addEventListener('pointerup', () => { drag = null; });
  root.addEventListener('pointermove', (e) => { if (drag !== null && kind === 'shop') { hq?.turn((e.clientX - drag) * 0.012); drag = e.clientX; } });
  addEventListener('keydown', (e) => {
    if (!kind) return;
    const n = Number(e.key) - 1;
    if (e.code === 'KeyE' || e.code === 'Escape') { e.preventDefault(); close(); } else if (kind === 'board' && n >= 0 && n < 3) take(n);
    else if (kind === 'shop' && (e.code === 'ArrowLeft' || e.code === 'KeyA')) page(-1); else if (kind === 'shop' && (e.code === 'ArrowRight' || e.code === 'KeyD')) page(1);
    else if (kind === 'shop' && e.code === 'Enter' && document.activeElement?.tagName !== 'BUTTON') buy();
  });

  const back = () => { const b = el('button', 'plate back', 'Back to headquarters <i>E</i>'); b.onclick = close; return b; };
  const PAGES = {
    board() {
      const n = hover >= 0 ? hover : view.chosen, c = view.contracts[n], info = el('div', 'plate info');
      if (c) {
        const s = SITES[c.site], m = MONSTERS[s.monster];
        info.innerHTML = `<h3>${s.name} <small>${['Quiet', 'Uneasy', 'Bad'][c.danger - 1]}</small></h3><p>Reported: <b>${m.name}</b>. ${m.tip}</p><p class="dim">${n === view.chosen ? 'This is your next job. Click it again to put it back.' : 'Click the paper to take the job.'}</p>`;
      } else info.innerHTML = '<h3>Pick a job</h3><p>Fill the quota, get it to the elevator, get out.</p><p class="dim">Click a paper, or press 1, 2 or 3.</p>';
      body.replaceChildren(el('div', 'spacer'), info, back());
    },
    shop() {
      const id = WARES[item], g = SHOP[id], owned = ownedOf(view, id), full = owned >= g.most, price = priceOf(id, owned), top = g.levels.at(-1), low = g.kit ? 0 : g.levels[0] * 0.6, wide = (v) => `${Math.max(3, ((v - low) / (top - low)) * 100)}%`;
      const wallet = el('div', 'wallet', `Bank <b>${cash(view.money)}</b>`), row = el('div', 'arrows');
      for (const by of [-1, 1]) { const b = el('button', 'arrow', by < 0 ? '&#9664;' : '&#9654;'); b.setAttribute('aria-label', by < 0 ? 'Previous item' : 'Next item'); b.onclick = () => page(by); row.append(b); }
      const info = el('div', 'plate ware', `<h3>${g.name}<small>${item + 1} / ${WARES.length}</small></h3><p>${g.what}</p>
        <div class="stat"><span>${g.stat}</span><span>${g.levels[owned]}${full ? '' : ` <em>&#8594; ${g.levels[owned + 1]}</em>`}</span></div>
        <div class="bar"><i class="next" style="width:${wide(g.levels[Math.min(g.most, owned + 1)])}"></i><i style="width:${wide(g.levels[owned])}"></i></div>
        <div class="pips">${Array.from({ length: g.most }, (_, i) => `<i class="${i < owned ? 'on' : ''}"></i>`).join('')}<span>${full ? 'Sold out' : g.kit ? `${owned} in the bag` : owned ? `Level ${owned}` : 'Not owned'}</span></div>`);
      const b = el('button', `plate buy${full || view.money < price ? ' cannot' : ''}`, full ? 'Nothing left to buy' : view.money < price ? `${cash(price)} &middot; you are ${cash(price - view.money)} short` : `Buy for ${cash(price)}`);
      b.onclick = buy;
      info.append(b);
      body.replaceChildren(wallet, row, el('div', 'spacer'), info, back());
    },
    locker() {
      const o = view.crew[me].outfit, tabs = el('div', 'tabs'), grid = el('div', 'grid');
      for (const [id, name] of [['suit', 'Suits'], ['hat', 'Hats']]) { const b = el('button', `plate tab${tab === id ? ' on' : ''}`, name); b.onclick = () => { tab = id; painted = ''; sfx.play('tick', { gain: 0.6 }); }; tabs.append(b); }
      const colour = css(SUITS[o.color][1]);
      (tab === 'suit' ? SUITS.map(([name, c]) => [name, `<svg viewBox="0 0 60 70"><path d="M30 6c14 0 22 10 22 24v22c0 8-6 13-22 13S8 60 8 52V30C8 16 16 6 30 6z" fill="${css(c)}"/><rect x="14" y="19" width="32" height="15" rx="7.5" fill="#050d0a" stroke="#17181b" stroke-width="3"/><ellipse cx="25" cy="26.5" rx="2.4" ry="3" fill="#e8fff2"/><ellipse cx="35" cy="26.5" rx="2.4" ry="3" fill="#e8fff2"/><path d="M8 46h44" stroke="#17181b" stroke-width="4"/></svg>`]) : HATS.map((name, i) => [name, HAT_ICONS[i](colour)]))
        .forEach(([name, icon], i) => { const on = (tab === 'suit' ? o.color : o.hat) === i, b = el('button', `tile${on ? ' on' : ''}`, `${icon}<span>${name}</span>`); b.setAttribute('aria-pressed', on); b.onclick = () => wear(tab === 'suit' ? { color: i } : { hat: i }); grid.append(b); });
      const side = el('div', 'side'); side.append(el('h2', '', 'Your locker'), tabs, grid, back());
      body.replaceChildren(side);
    },
  };

  return {
    get kind() { return kind; }, close,
    get view() { return kind && VIEWS[kind]; },
    open(what, scene) {
      kind = what; hq = scene; hover = -1; painted = ''; mouse.set(9, 9);
      root.hidden = false; root.className = what;
      hq.show(what, WARES[item]);
      sfx.play(what === 'locker' ? 'creak' : what === 'board' ? 'paper' : 'ding', { gain: 0.4, rate: what === 'shop' ? 1.4 : 1.2 });
    },
    // Every frame while open. Buttons are rebuilt only when something they show has changed.
    update(view_, me_, camera) {
      view = view_; me = me_;
      if (!kind) return;
      if (kind === 'board') {
        ray.setFromCamera(mouse, camera);
        const hit = ray.intersectObjects(hq.papers)[0], n = hit ? hit.object.userData.contract : -1;
        if (n !== hover) { hover = n; if (n >= 0) sfx.play('tick', { gain: 0.25 }); }
        root.style.cursor = hover >= 0 ? 'pointer' : 'default';
        hq.show('board', undefined, hover);
      } else root.style.cursor = 'default';
      const now = JSON.stringify([kind, hover, item, tab, view.money, view.up, view.kits, view.chosen, view.crew[me]?.outfit]);
      if (now === painted) return;
      painted = now;
      const had = document.activeElement?.className;
      PAGES[kind]();
      if (had && root.contains(document.activeElement) === false) [...body.querySelectorAll('button')].find((b) => b.className === had)?.focus({ preventScroll: true });
    },
  };
}
