// The monitors in the arcade's security room, once you sit at them: the picture of one camera (game.js
// draws it, small and slowly, into the hole left for it), a plan of the building, two meters, four buttons
// and one line that says what to do now. The rules are in shared/sim/cameras.js; here is only what you see
// and press. Everything about the cameras is on this screen and nowhere else.
import { device } from '../core/device.js';
import { words } from '../core/words.js';
import { EYES } from '../../../shared/constants/places.js';
import { CODE, inPicture, nameOfRoom } from '../../../shared/levels/cameras.js';
import { clearLine } from '../../../shared/sim/interact.js';
import { drawMark } from './marks.js';
import { frame } from '../core/frame.js';

export const PICTURE = [660, 440], RATE = 12; // dots of the camera's picture; times a second it is drawn
const LINE = '#5f7f70', DIM = '#2f4038', BONE = '#c9c2a4', HOT = '#e0a040', RED = '#d8503a', HE = 'mascot';
const BUTTONS = [['lure', 'Q', 'Lure'], ['shut', 'T', 'Shutters'], ['boot', 'R', 'Reboot'], ['leave', 'E', 'Leave']];

export function createDesk({ order, sfx, input }) {
  const root = document.getElementById('desk');
  root.innerHTML = `<div class="pic"><canvas class="snow" width="132" height="88"></canvas><h2></h2><p class="flag"></p><p class="say"></p><b data-do="prev">&lsaquo;</b><b data-do="next">&rsaquo;</b></div>
    <p class="hint"></p><div class="console"><canvas class="plan"></canvas>
    <p class="meter power"><span>Power</span><b></b><i><u></u></i></p><p class="meter rest"><span>Barnaby</span><b></b><i><u></u></i></p>
    <p class="code"><span>Vault</span><canvas></canvas></p>
    <div class="pads">${BUTTONS.map(([id, key, text]) => `<button type="button" tabindex="-1" data-do="${id}"><kbd>${key}</kbd><span>${text}</span></button>`).join('')}</div></div><i class="cursor"></i>`;
  const $ = (q) => root.querySelector(q), snow = $('.snow'), noise = snow.getContext('2d'), grit = noise.createImageData(snow.width, snow.height), plan = $('.plan'), strip = $('.code canvas'), cursor = $('.cursor'), button = Object.fromEntries(BUTTONS.map(([id]) => [id, $(`button[data-do="${id}"]`)])), wide = {};
  let on = false, time = 0, sat = 0, was = {}, way = 0, cams = [], cam = 0, cut = 0, flake = 0, last = null, spots = [], hot = null, slot = 0, due = 0, stale = null, fresh = false; // stale: what the game had said before you sat down, which is not news here
  const text = (q, v) => { if (was[q] !== v) { was[q] = v; $(q).textContent = words(v); } }, flag = (el, k, v, id) => { if (was[id + k] !== v) { was[id + k] = v; el.classList.toggle(k, v); } };

  function what(x, y) { // under a finger, or under the arrow
    const el = [...root.querySelectorAll('[data-do]')].find((e) => { const r = e.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }); if (el) return el.dataset.do;
    const r = plan.getBoundingClientRect(), px = x - r.left, py = y - r.top; if (px < 0 || py < 0 || px > r.width || py > r.height) return null;
    let best = null, d = 34; for (const s of spots) { const inside = px > s.x && px < s.x + s.w && py > s.y && py < s.y + s.h, far = inside ? 0 : Math.hypot(px - s.x - s.w / 2, py - s.y - s.h / 2); if (far < d) { d = far; best = s.k; } } return best === null ? null : `cam${best}`;
  }
  function act(id) {
    if (!id || !on) return; const to = id.startsWith('cam') ? Number(id.slice(3)) : id === 'prev' || id === 'next' ? (cam + (id === 'next' ? 1 : -1) + cams.length) % cams.length : -1;
    if (to >= 0) { if (to !== cam) { order({ do: 'desk', what: 'cam', n: to }); sfx.play('tick', { gain: 0.6 }); } } else if (id === 'leave') input.queued.use = true; else { order({ do: 'desk', what: id }); sfx.play('tick', { gain: 0.6, rate: 0.8 }); }
  }
  root.addEventListener('pointerdown', (e) => { e.preventDefault(); if (on && device.mobile && input.active) act(what(e.clientX, e.clientY)); });
  for (const e of ['touchstart', 'touchmove', 'touchend']) root.addEventListener(e, (x) => x.preventDefault(), { passive: false });

  function drawPlan(level, view, code) {
    const w = plan.clientWidth, h = plan.clientHeight, k = Math.min(2, devicePixelRatio || 1); if (!w) return; const g = plan.getContext('2d'); if (plan.width !== Math.round(w * k)) { plan.width = Math.round(w * k); plan.height = Math.round(h * k); }
    const { rooms, eyes } = level, d = view.desk, x0 = Math.min(...rooms.map((r) => r.x)), z0 = Math.min(...rooms.map((r) => r.z)), W = Math.max(...rooms.map((r) => r.x + r.w)) - x0, D = Math.max(...rooms.map((r) => r.z + r.d)) - z0, s = Math.min((w - 12) / W, (h - 12) / D), ox = (w - W * s) / 2, oy = (h - D * s) / 2, X = (v) => ox + (v - x0) * s, Y = (v) => oy + (v - z0) * s, small = Math.min(w, h) < 190;
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const font = (n) => { g.font = `${n}px 'Jersey 10', VT323, monospace`; };
    spots = []; const own = new Set(eyes.desks.map((o) => o.room));
    for (const r of rooms) {
      const n = cams.findIndex((c) => c.room === r.id), x = X(r.x), y = Y(r.z), a = r.w * s, b = r.d * s; if (n >= 0) spots.push({ k: n, x, y, w: a, h: b });
      g.fillStyle = n === cam ? (d.out || d.bad.cams ? '#3a1812' : '#4a3c18') : n >= 0 ? '#13201a' : own.has(r.id) ? '#101a22' : '#090d0c'; g.fillRect(x, y, a, b);
      if (hot === `cam${n}`) { g.fillStyle = 'rgba(224, 160, 64, 0.16)'; g.fillRect(x, y, a, b); }
      g.save(); g.beginPath(); g.rect(x, y, a, b); g.clip(); g.strokeStyle = n === cam ? 'rgba(224, 160, 64, 0.2)' : 'rgba(150, 180, 160, 0.07)'; g.lineWidth = 1; for (let i = -b; i < a; i += 5) { g.beginPath(); g.moveTo(x + i, y + b); g.lineTo(x + i + b, y); g.stroke(); } g.restore(); // pencil
      g.strokeStyle = n === cam ? HOT : n >= 0 ? LINE : DIM; g.lineWidth = n === cam ? 2.5 : 1.5; g.strokeRect(x, y, a, b);
    }
    for (const o of level.doors) if (!o.secret) { const v = o.axis === 'x', q = Math.max(3, (o.width || 1) * s * 0.42); g.fillStyle = '#13201a'; g.fillRect(X(o.pos[0]) - (v ? 2 : q), Y(o.pos[2]) - (v ? q : 2), v ? 4 : q * 2, v ? q * 2 : 4); }
    for (const c of eyes.shutters) if (c.rooms.some((r) => d.shut.includes(r))) { const v = c.axis === 'x', q = Math.max(5, c.width * s * 0.5); g.fillStyle = HOT; g.fillRect(X(c.pos[0]) - (v ? 2.5 : q), Y(c.pos[2]) - (v ? q : 2.5), v ? 5 : q * 2, v ? q * 2 : 5); }
    const n0 = small ? 17 : 24; for (const o of spots) { font(n0); g.fillStyle = o.k === cam ? HOT : BONE; g.fillText(String(o.k + 1), o.x + o.w / 2, o.y + o.h / 2 + 1); }
    const tag = (at, t, color) => { const x = X(at[0]), y = Y(at[2]); font(small ? 14 : 17); const q = g.measureText(t).width / 2 + 4, z = small ? 7 : 9, cx = Math.max(q, Math.min(w - q, x)); g.fillStyle = color; g.fillRect(cx - q, y - z, q * 2, z * 2); g.fillStyle = '#0a0c0b'; g.fillText(t, cx, y + 1); };
    const seat = eyes.desks[wide.at || 0].seat; g.fillStyle = '#7fb0c8'; g.beginPath(); g.arc(X(seat[0]), Y(seat[1]), small ? 3.5 : 5, 0, 7); g.fill();
    if (!d.open) tag(eyes.vault.pos, 'VAULT', code.every((c) => c !== null) ? HOT : '#8a8468'); if (d.out || d.power <= 30) tag(eyes.power.pos, 'FUSES', d.out ? RED : '#8a8468');
    if (last) { // where he was when you last had him in the picture: two ears and a grin
      const x = X(last.x), y = Y(last.z), z = small ? 6 : 8; g.globalAlpha = Math.max(0.35, 1 - (time - last.time) / 60); g.fillStyle = RED; g.beginPath(); g.ellipse(x - z * 0.5, y - z * 1.2, z * 0.3, z * 0.95, -0.15, 0, 7); g.ellipse(x + z * 0.5, y - z * 1.2, z * 0.3, z * 0.95, 0.15, 0, 7); g.fill(); g.beginPath(); g.arc(x, y, z * 0.85, 0, 7); g.fill(); g.fillStyle = '#0a0c0b'; g.beginPath(); g.arc(x - z * 0.32, y - z * 0.15, z * 0.17, 0, 7); g.arc(x + z * 0.32, y - z * 0.15, z * 0.17, 0, 7); g.fill(); g.globalAlpha = 1;
    }
  }
  function drawCode(code) {
    const h = strip.clientHeight, w = strip.clientWidth, k = Math.min(2, devicePixelRatio || 1), g = strip.getContext('2d'); strip.width = w * k; strip.height = h * k; g.setTransform(k, 0, 0, k, 0, 0);
    code.forEach((c, i) => { const x = h / 2 + i * (h + 8); g.strokeStyle = c === null ? DIM : HOT; g.lineWidth = 2; g.fillStyle = '#0d1411'; g.beginPath(); g.roundRect(x - h / 2 + 1, 1, h - 2, h - 2, 6); g.fill(); g.stroke(); if (c !== null) drawMark(g, c, x, h / 2, h * 0.66, HOT, '#0d1411'); else { g.fillStyle = DIM; g.font = `${h * 0.7}px 'Jersey 10', monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, x, h / 2 + 1); } });
  }
  // One line: the first of these that is true.
  function advice(level, d, code, seen, mark) {
    const { eyes } = level, known = code.filter((c) => c !== null).length;
    if (d.out) return ['No power. Run to the fuse box: ' + nameOfRoom(level, eyes.power.room) + '.', 'bad'];
    if (d.boot) return [`Restarting. ${d.boot} seconds. You see nothing until then.`, 'warn'];
    if (d.bad.cams) return ['The cameras have overheated. Reboot them.', 'bad'];
    if (d.rest >= 0.75 && !seen) return ['Barnaby is restless. Find him and watch him.', 'bad'];
    if (mark) return ['A painted mark. Hold still, it is being copied.', 'good'];
    if (d.lure === cam) return ['The tune calls him to this room.', 'good'];
    if (seen && d.rest > EYES.calm) return ['He stands still while you watch. Watch until he is calm.', 'good'];
    if (d.bad.sound) return ['The loudspeakers have failed. Reboot them to lure again.', 'warn'];
    if (known < CODE) return [`${known ? `${known} of ${CODE} marks found.` : `${CODE} marks open the vault.`} Only the cameras can see them.`, ''];
    if (d.shut.length) return ['The shutters are eating the power.', 'warn'];
    if (!d.open) return ['You have the code. Run to the vault: ' + nameOfRoom(level, eyes.vault.room) + '.', 'good'];
    if (d.power < 25) return ['The power is nearly gone.', 'warn'];
    return ['All quiet. Come back for a look now and then.', ''];
  }

  return {
    get on() { return on; }, get cam() { return cam; }, get last() { return last; }, what,
    reset() { last = null; was = {}; this.close(); },
    close() { if (!on) return; on = false; root.hidden = true; document.body.classList.remove('desk'); input.cursor = null; input.clicked = false; input.slot = slot; },
    // One step. cmd: your input; nothing of it but getting up goes on to the game.
    step(cmd, cur, boot) {
      const at = cur.ride?.kind === 'desk'; if (!at) { sat = 0; this.close(); return false; }
      sat += 1; if (!on && !cur.ride.up && sat > 24) { on = true; stale = null; fresh = true; root.hidden = false; document.body.classList.add('desk'); was = {}; cut = 0.5; due = 1; slot = input.slot; input.cursor = { x: 0, y: innerHeight * 0.2 }; input.clicked = false; } // a moment to turn to the screens first
      if (on && (cur.ride.up || cur.out > 0)) this.close();
      if (on) {
        if (cmd.right && !way) act(cmd.right > 0 ? 'next' : 'prev'); way = Math.sign(cmd.right); if (cmd.throw && !wide.q) act('lure'); wide.q = cmd.throw; if (cmd.set) act('shut'); if (boot) act('boot');
        if (input.cursor && input.clicked) { input.clicked = false; act(what(innerWidth / 2 + input.cursor.x, innerHeight / 2 + input.cursor.y)); }
      }
      Object.assign(cmd, { forward: 0, right: 0, hold: false, throw: false, fire: false, aim: false, sprint: false, set: false, lay: false, heal: false, blow: false, emote: 0 }); return true;
    },
    // Is it time for the next picture? dark: there is none to draw.
    picture(dt, view) { due += dt; const d = view.desk; if (d.out || d.boot || d.bad.cams || due < 1 / RATE) return false; due = 0; return true; },
    // monsters: every one there is, also those that are only a sighting. note: what the game wants to say.
    update(dt, { sim, view, cur, me, monsters, others, hurt, note }) {
      time += dt; if (!on || !view.desk || cur.ride?.kind !== 'desk') return; const { level } = sim, d = view.desk, { eyes } = level; cams = eyes.cams; wide.at = cur.ride.at; if (cam !== cur.ride.cam) { cam = cur.ride.cam; cut = 0.22; due = 1; }
      cut = Math.max(0, cut - dt); const c = cams[cam], blind = d.out || !!d.boot || d.bad.cams, room = level.rooms.find((r) => r.id === c.room), code = Array.from({ length: CODE }, (_, i) => view.crew[me]?.code?.[i] ?? null);
      const shows = (x, y, z) => !!inPicture(c, x, y, z, 0.96) && clearLine(sim, { x: c.pos[0] + c.to[0] * 0.2, y: c.pos[1] + c.to[1] * 0.2, z: c.pos[2] + c.to[2] * 0.2 }, { x, y, z });
      let moves = false, seen = false; if (!blind) { for (const m of monsters) if (m.y > -10 && (shows(m.x, 1.7, m.z) || shows(m.x, 0.9, m.z))) { moves = true; if (m.kind === HE) { seen = true; last = { x: m.x, z: m.z, time }; } } if (others.some((o) => o.x > room.x && o.x < room.x + room.w && o.z > room.z && o.z < room.z + room.d)) moves = true; }
      const mark = !blind && eyes.marks.find((m) => m.cam === cam && code[m.no] === null);
      const [hint, mood] = advice(level, d, code, seen, mark); text('.hint', hint); if (was.mood !== mood) { was.mood = mood; $('.hint').className = `hint ${mood}`; }
      text('.pic h2', d.out ? 'No signal' : `Camera ${cam + 1}  ${nameOfRoom(level, c.room)}`); text('.flag', d.out ? '' : d.boot ? 'Restarting' : d.bad.cams ? 'Camera fault' : d.lure === cam ? 'Playing' : moves ? 'Motion' : ''); flag($('.flag'), 'bad', d.boot > 0 || d.bad.cams, 'flag'); if (fresh) { fresh = false; stale = note; } else if (note !== stale) stale = null; text('.say', stale === null ? note || '' : '');
      text('.power b', `${d.power}%`); $('.power u').style.width = `${d.power}%`; flag($('.power'), 'low', d.power < 25, 'power'); const r = Math.round(d.rest * 100); text('.rest b', d.rest >= 0.75 ? 'Restless' : d.rest >= 0.4 ? 'Stirring' : 'Calm'); $('.rest u').style.width = `${r}%`; flag($('.rest'), 'low', d.rest >= 0.75, 'rest');
      const shut = d.shut.includes(eyes.desks[cur.ride.at].room); text('button[data-do="shut"] span', shut ? 'Raise' : 'Shutters'); flag(button.shut, 'on', shut, 'shut');
      flag(button.lure, 'off', blind || d.bad.sound || d.wait, 'lure'); flag(button.lure, 'on', d.lure >= 0, 'lure'); flag(button.shut, 'off', d.out, 'shut'); flag(button.boot, 'off', d.out || !!d.boot, 'boot'); flag(button.boot, 'call', !d.boot && !d.out && (d.bad.cams || d.bad.sound), 'boot');
      flag(root, 'hurt', hurt > 0.25, 'root');
      if (input.cursor) { const p = input.cursor; p.x = Math.max(-frame.w / 2 + 4, Math.min(frame.w / 2 - 14, p.x)); p.y = Math.max(-innerHeight / 2 + 4, Math.min(innerHeight / 2 - 14, p.y)); cursor.hidden = device.mobile; cursor.style.transform = `translate(${frame.w / 2 + p.x}px, ${innerHeight / 2 + p.y}px)`; const now = device.mobile ? null : what(innerWidth / 2 + p.x, innerHeight / 2 + p.y); if (now !== hot) { for (const [id, el] of Object.entries(button)) el.classList.toggle('over', id === now); hot = now; } }
      // Snow: all of it when there is no picture, a burst when you switch, a crackle while a loudspeaker plays in there.
      const thick = d.out ? 0.16 : blind ? 1 : cut > 0 ? 0.55 + cut : d.lure === cam ? 0.28 : 0.07; if ((flake -= dt) < 0) { flake = 1 / 14; const { data } = grit, band = Math.floor(time * 31) % snow.height; for (let i = 0; i < data.length; i += 4) { const y = (i >> 2) / snow.width | 0, v = Math.random() * (Math.abs(y - band) < 5 ? 130 : 96); data[i] = v; data[i + 1] = v; data[i + 2] = v * 0.92; data[i + 3] = 255; } noise.putImageData(grit, 0, 0); }
      if (was.thick !== thick) { was.thick = thick; snow.style.opacity = thick; } flag(root, 'blind', blind, 'root');
      const key = JSON.stringify([cam, hot, d.shut, d.open, d.out, d.bad.cams, d.power <= 30, code, last && [last.x.toFixed(0), last.z.toFixed(0), Math.floor((time - last.time) / 5)], plan.clientWidth]); if (key !== was.plan) { was.plan = key; drawPlan(level, view, code); } const c2 = JSON.stringify(code); if (c2 !== was.code) { was.code = c2; drawCode(code); }
    },
  };
}
