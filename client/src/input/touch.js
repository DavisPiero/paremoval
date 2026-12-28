// Thumbs: a stick under the left one, looking and buttons under the right. Draws the buttons and fills in the
// same input command as the keyboard does (input.js); nothing further on knows there were fingers.
// Every finger keeps the job it landed on until it lifts, so you can run, look and shoot at once.
import { words } from '../core/words.js';
import { RELICS, canAim } from '../../../shared/constants/weapons.js';
import { PLAYER } from '../../../shared/constants/game.js';

const LOOK = 0.0052, FLICK = 0.45;    // radians for each step of the page a thumb moves; how much further a fast one goes
const DEAD = 0.14, RUN = 0.93, WALK = 0.75; // of the way to the rim: nothing below this; sprints from here, until back at here
const SLOP = 9, TAP = 260;            // steps of the page before a button also looks; ms: shorter is a tap, longer is a hold
const ICONS = {
  jump: '<path d="M10 25 20 14l10 11M10 33 20 22l10 11"/>', crouch: '<path d="M10 10l10 11 10-11M9 30h22"/>', fire: '<circle cx="20" cy="20" r="9"/><path d="M20 5v9M20 26v9M5 20h9M26 20h9"/>',
  aim: '<path d="M5 20c7-10 23-10 30 0-7 10-23 10-30 0z"/><circle cx="20" cy="20" r="4.500"/>', throw: '<path d="M7 31C9 17 17 11 31 12M23 5l9 7-8 8"/>', use: '<path d="M13 23V11c0-3 4-3 4 0v8V8c0-3 4-3 4 0v11V10c0-3 4-3 4 0v10-6c0-3 4-3 4 0v11c0 7-4 10-9 10-6 0-8-4-12-11-1-3 2-4 5-1z"/>',
  pause: '<path d="M14 10v20M26 10v20"/>', emote: '<rect x="7" y="10" width="26" height="20" rx="8"/><path d="M15 17v3M25 17v3M15 24c3 3 7 3 10 0"/>', prev: '<path d="M25 9 13 20l12 11"/>', next: '<path d="M15 9l12 11-12 11"/>',
};
const el = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };

export function createTouch(input, { onPause }) {
  const pad = input.pad = { forward: 0, right: 0, sprint: false, jump: false, crouch: false, throw: false };
  const root = el('div', ''), stick = el('div', 'stick', '<i></i><b></b>'), nub = stick.lastChild, buttons = {}, fingers = new Map(), seen = {};
  root.id = 'touch'; root.hidden = true; root.append(stick);
  for (const [id, text] of [['jump'], ['crouch'], ['fire'], ['aim'], ['throw'], ['use', ' '], ['emote'], ['pause'], ['prev'], ['next'], ['blow', 'Set it off'], ['dig', 'Come up here'], ['away', 'Put it away'], ['leave', 'Leave']]) {
    const b = buttons[id] = el('div', `tb ${id}${text ? ' pill' : ''}`, `${ICONS[id] ? `<svg viewBox="0 0 40 40">${ICONS[id]}</svg>` : ''}${text ? `<span>${text}</span>` : ''}`);
    b.dataset.do = id; b.setAttribute('role', 'button'); b.setAttribute('aria-label', text?.trim() || id); root.append(b);
  }
  document.body.append(root);
  const label = buttons.use.querySelector('span');

  let latched = false, slideFor = 0, speed = 0, target = null, stickAt = null, pick = false, lefty = false, sens = 1, slots = [];
  const show = (id, on) => { if (seen[id] !== on) { seen[id] = on; buttons[id].hidden = !on; if (!on) lift(id); } };
  const lit = (id, on) => { const k = `${id}!`; if (seen[k] !== on) { seen[k] = on; buttons[id].classList.toggle('on', on); } };
  // A button that goes away lets go of what it was doing; the finger on it may go on looking.
  function lift(id) { for (const f of fingers.values()) if (f.id === id) { up(f); f.id = null; } }

  function down(f) {
    const { id } = f;
    if (id === 'jump') { input.queued.jump = pad.jump = true; latched = false; }
    if (id === 'crouch') { f.was = latched; latched = false; pad.crouch = true; slideFor = 0; }
    if (id === 'fire') input.queued.fire = input.firing = true;
    if (id === 'aim') { f.was = input.aiming; input.aiming = true; }
    if (id === 'throw') input.queued.throw = pad.throw = true;
    if (id === 'use') input.queued[target?.key === 'Space' ? 'jump' : 'use'] = true;
    if (id === 'leave') input.queued.use = true;
    if (id === 'blow') input.queued.blow = true;
    if (id === 'prev' || id === 'next') input.queued.side = id === 'next' ? 1 : -1;
    if (id === 'dig') input.clicked = true;
    if (id === 'away') input.aiming = f.away = true;
    if (id === 'emote') input.wheel = input.wheel ? null : { x: 0, y: 0, pick: 0 };
    if (id === 'pause') onPause();
  }
  function up(f) {
    const { id } = f, quick = performance.now() - f.at < TAP;
    if (id === 'jump') pad.jump = false;
    // Tap to stay down, tap again to stand; or hold it. At a run a tap is one slide.
    if (id === 'crouch') { pad.crouch = false; if (quick && speed >= PLAYER.slideMinStart * 0.9) slideFor = 0.45; else latched = quick && !f.was; }
    if (id === 'fire') input.firing = false;
    if (id === 'aim') input.aiming = quick && !f.was;
    if (id === 'throw') pad.throw = false;
  }
  function let_go() { // of everything: a pause, a loading screen, another app
    for (const f of fingers.values()) if (f.id) up(f);
    fingers.clear(); Object.assign(pad, { forward: 0, right: 0, sprint: false, jump: false, crouch: false, throw: false }); input.firing = input.aiming = latched = pick = false; slideFor = 0; input.wheel = null; stickAt = null; stick.classList.remove('held');
    for (const b of Object.values(buttons)) b.classList.remove('down');
  }

  // The slots are part of the screen (ui/hud.js): a touch on one picks it.
  function slotAt(x, y) {
    for (const s of slots) if (s.offsetParent !== null) { const r = s.getBoundingClientRect(); if (r.width && x > r.left - 5 && x < r.right + 5 && y > r.top - 12 && y < r.bottom + 30) return s; }
    return null;
  }
  const aimAt = (f) => { if (input.cursor) { input.cursor.x = f.x - innerWidth / 2; input.cursor.y = f.y - innerHeight / 2; } if (input.wheel) { input.wheel.x = f.x - innerWidth / 2; input.wheel.y = f.y - innerHeight / 2; } };

  root.addEventListener('pointerdown', (e) => {
    e.preventDefault(); if (!input.active || (e.pointerType === 'mouse' && e.button)) return;
    const f = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, at: performance.now(), t: e.timeStamp, id: e.target.closest?.('[data-do]')?.dataset.do || null };
    if (f.id) { fingers.set(e.pointerId, f); buttons[f.id].classList.add('down'); f.look = !['pause', 'emote'].includes(f.id); down(f); return; }
    if (input.wheel) { f.wheel = true; fingers.set(e.pointerId, f); aimAt(f); return; }
    if (input.cursor) { f.map = true; fingers.set(e.pointerId, f); aimAt(f); return; }
    const slot = slotAt(f.x, f.y);
    if (slot) { if (slot.id === 'slot-can') input.queued.set = true; else if (slot.id === 'slot-mine') input.queued.lay = true; else if (slot.id === 'slot-snow') return; else if (slot.id === 'slot-kit') input.queued.heal = true; else input.slot = Number(slot.id.slice(4)); return; }
    fingers.set(e.pointerId, f);
    const mine = lefty ? f.x > innerWidth * 0.58 : f.x < innerWidth * 0.42;
    if (mine && !seen.leave && ![...fingers.values()].some((o) => o.stick)) { f.stick = true; stickAt = { x: f.x, y: f.y }; stick.classList.add('held'); steer(f); } else f.look = f.free = true;
  });
  function steer(f) {
    const R = stick.offsetWidth / 2 || 60, dx = f.x - stickAt.x, dy = f.y - stickAt.y, d = Math.hypot(dx, dy);
    if (d > R * 1.15) { stickAt.x += dx * (1 - (R * 1.15) / d); stickAt.y += dy * (1 - (R * 1.15) / d); } // it comes along, so the way back is never far
    const x = f.x - stickAt.x, y = f.y - stickAt.y, far = Math.hypot(x, y) || 1, k = Math.min(1, far / R), push = k < DEAD ? 0 : (k - DEAD) / (1 - DEAD), two = (v) => Math.round(v * 100) / 100;
    pad.forward = two((-y / far) * push); pad.right = two((x / far) * push);
    pad.sprint = pad.forward > 0.35 && k > (pad.sprint ? WALK : RUN);
    stick.style.transform = `translate(${stickAt.x}px, ${stickAt.y}px) translate(-50%, -50%)`;
    nub.style.transform = `translate(${(x / far) * k * R}px, ${(y / far) * k * R}px)`; stick.classList.toggle('run', pad.sprint);
  }
  addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId); if (!f) return;
    const dx = e.clientX - f.x, dy = e.clientY - f.y, ms = Math.max(4, e.timeStamp - f.t); f.x = e.clientX; f.y = e.clientY; f.t = e.timeStamp;
    if (f.stick) { steer(f); return; }
    if (f.wheel || f.map) { aimAt(f); return; }
    if (!f.look || !input.active) return;
    if (!f.free) { if (Math.hypot(f.x - f.x0, f.y - f.y0) < SLOP) return; f.free = true; return; }
    const k = LOOK * sens * (1 + FLICK * Math.min(1, Math.max(0, Math.hypot(dx, dy) / ms - 0.35)));
    input.look(-dx * k, -dy * k * 0.8);
  });
  const end = (e) => {
    const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId);
    if (f.id) { buttons[f.id].classList.remove('down'); if (e.type === 'pointercancel') f.at = -1e4; up(f); }
    if (f.stick) { Object.assign(pad, { forward: 0, right: 0, sprint: false }); stickAt = null; stick.classList.remove('held', 'run'); stick.style.transform = nub.style.transform = ''; }
    if (f.wheel) { aimAt(f); pick = true; } // chosen once the wheel has seen where you let go
  };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  // Without this a phone selects, zooms and clicks as well.
  for (const e of ['touchstart', 'touchmove', 'touchend']) root.addEventListener(e, (x) => x.preventDefault(), { passive: false });
  addEventListener('blur', let_go); document.addEventListener('visibilitychange', () => { if (document.hidden) let_go(); });

  return {
    release: let_go,
    set(s) { sens = s.touch / 100; if (s.lefty !== lefty) let_go(); lefty = s.lefty; document.body.classList.toggle('lefty', lefty); },
    // Every frame, after the rest of the screen. What is not worth pressing now is not there.
    update(dt, { cur, target: now, view, me, held, watch, snow }) {
      const on = input.active; if (root.hidden === on) { root.hidden = !on; let_go(); if (on) slots = [...document.querySelectorAll('#arms > div, #slot-can, #slot-mine, #slot-kit')]; }
      if (!on) return;
      target = now; speed = Math.hypot(cur.vx, cur.vz);
      if (pick) { pick = false; if (input.wheel) input.choose(); }
      if (slideFor > 0) slideFor -= dt; if (![...fingers.values()].some((f) => f.id === 'crouch')) pad.crouch = latched || slideFor > 0;
      if (!input.cursor && ![...fingers.values()].some((f) => f.away) && seen.away) input.aiming = false;
      const { stage } = view, arm = view.crew[me]?.bag?.[input.slot], out = cur.out > 0, still = cur.hide >= 0 || !!cur.dig || stage.kind === 'van' || !!watch || out || !!cur.carriedBy, map = !!input.cursor, wheel = !!input.wheel, free = !still && !map && !wheel;
      if (seen.still !== still) { seen.still = still; stick.hidden = still; } show('jump', free); show('crouch', free && !cur.ride); lit('crouch', latched);
      show('fire', free && !!arm && !held && !cur.pushing); show('aim', free && canAim(arm) && !held && !cur.pushing); lit('aim', input.aiming);
      if (!seen.aim && input.aiming && !map) input.aiming = false;
      show('throw', free && !!(held || cur.pushing || RELICS[arm] || snow)); // how far it is wound up shows round the crosshair: a thumb covers the button
      const say = out || map || wheel || watch || !now?.able ? '' : words(now.label) || (held ? 'Put it down' : ''); show('use', !!say); if (seen.say !== say) { seen.say = say; label.textContent = say; } buttons.use.classList.toggle('hot', !!now?.id.startsWith('trap'));
      show('blow', !out && !map && !wheel && !watch && !cur.dig && view.laid.some((o) => o.by === me && !o.hot)); for (const id of ['prev', 'next', 'leave']) show(id, !!watch); show('dig', map); show('away', map);
      show('emote', (free && cur.grounded !== false && !held && !cur.pushing) || wheel); show('pause', !wheel);
    },
  };
}
