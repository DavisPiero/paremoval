// What is written over the game while you play: quota and money, your health and zapper,
// what you carry, the E prompt, company messages, and the full-screen cards for driving,
// hiding and being knocked out. Reads the job's view; never changes anything.
import { JOB } from '../../../shared/constants/game.js';
import { GOODS, MONSTERS } from '../../../shared/constants/goods.js';
import { SITES } from '../../../shared/levels/sites.js';
import { loadOf, pocketsOf } from '../../../shared/sim/interact.js';

const $ = (id) => document.getElementById(id);
const cash = (n) => `$${n.toLocaleString('en-US')}`;
const bar = (k, n = 12) => { const on = Math.max(k > 0 ? 1 : 0, Math.round(Math.min(1, k) * n)); return '█'.repeat(on) + '░'.repeat(n - on); };

export function createHud() {
  const last = {};
  const put = (id, text) => { if (last[id] !== text) { last[id] = text; $(id).textContent = text; } };
  const flag = (id, name, on) => { const k = `${id}.${name}`; if (last[k] !== on) { last[k] = on; $(id).classList.toggle(name, on); } };
  const show = (id, on) => { const k = `${id}?`; if (last[k] !== on) { last[k] = on; $(id).hidden = !on; } };
  let note = null, noteLeft = 0, health = null, hurt = 0, clock = 0;

  const placeName = (v) => (v.stage.kind === 'hq' ? 'Headquarters' : v.stage.kind === 'yard' ? 'Test yard' : `${SITES[v.stage.site].name} no. ${v.stage.seed}`);
  return {
    placeName,
    get hurt() { return hurt; },
    // The card shown while the next place is built.
    drive(view) {
      const { stage } = view;
      show('hud', false); show('drive', true);
      if (stage.kind === 'site') {
        const m = MONSTERS[SITES[stage.site].monster];
        put('drive-to', `DRIVING TO: ${SITES[stage.site].name.toUpperCase()}`);
        put('drive-tip', `REPORTED ON SITE: ${m.name.toUpperCase()}\n${m.tip}\n\nBring valuables to the van until the quota is met.\nZap a monster until it drops, then trap it in a catalyst for big money.`);
      } else {
        put('drive-to', 'DRIVING BACK TO HEADQUARTERS');
        const l = view.last;
        put('drive-tip', l ? (l.paid ? `QUOTA MET\nYou were paid ${cash(l.sum)}.` : `QUOTA NOT MET\nLoaded ${cash(l.banked)} of ${cash(l.quota)}. The company keeps it.`) : '');
      }
    },
    arrived() { show('drive', false); show('hud', true); },
    update(dt, { view, me, cur, target, scare, crew }) {
      clock += dt;
      const s = view.site, hq = view.stage.kind === 'hq', out = cur.out > 0;
      show('hud', $('drive').hidden);
      put('hud-place', placeName(view).toUpperCase());
      put('hud-money', hq ? `BANK ${cash(view.money)}` : s ? `QUOTA ${cash(s.banked)} / ${cash(s.quota)}` : '');
      put('hud-goal', hq ? (view.chosen < 0 ? '> Take a contract at the screens' : '> Get in the van')
        : s ? (s.banked >= s.quota ? '> Quota met. Pull the lever at the van' : `${bar(s.banked / s.quota, 16)}`) : '');
      flag('hud-money', 'met', !!s && s.banked >= s.quota);
      put('hud-strikes', s && s.strikes ? `KNOCK-OUTS ${s.strikes} OF ${JOB.strikes}` : '');

      const healthMost = JOB.health + 25 * view.up.suit, batteryMost = JOB.battery * (1 + 0.5 * view.up.battery);
      if (health !== null && cur.health < health - 1) hurt = 1;
      health = cur.health;
      hurt = Math.max(0, hurt - dt * 1.6);
      put('hud-health', bar(cur.health / healthMost)); put('hud-battery', bar(cur.battery / batteryMost));
      flag('hud-health', 'low', cur.health / healthMost < 0.35); flag('hud-battery', 'low', cur.battery / batteryMost < 0.2);
      const mine = view.items.filter((i) => i.by === me), most = pocketsOf(view), load = loadOf(view, me);
      put('hud-load', mine.length ? `CARRYING ${load}/${most}\n${mine.map((i) => ` ${i.name || GOODS[i.kind].name}${i.value ? ` ${cash(i.value)}` : ''}`).join('\n')}\n[G] put down` : '');
      put('hud-crew', crew.length > 1 ? crew.map((c) => (c.here ? c.name : `${c.name} (lost)`)).join('\n') : '');

      put('prompt', target && !out ? `${target.able ? '[E] ' : ''}${target.label}` : '');
      flag('prompt', 'no', !!target && !target.able);
      if (note === null) note = view.note.n - (view.note.text ? 1 : 0);
      if (view.note.n !== note) { note = view.note.n; noteLeft = 5; put('note', `> ${view.note.text}`); $('note').classList.remove('fresh'); void $('note').offsetWidth; $('note').classList.add('fresh'); }
      noteLeft -= dt;
      show('note', noteLeft > 0);
      show('slats', cur.hide >= 0); show('ko', out);
      if (out) put('ko-time', s && s.strikes >= JOB.strikes ? 'CONTRACT LOST' : `DRAGGING YOU TO THE VAN ${'.'.repeat(1 + Math.floor(clock * 3) % 4)}`);
      flag('hud', 'bad', scare > 0.5 || hurt > 0);
      const t = Math.floor(clock), two = (n) => String(n).padStart(2, '0');
      put('hud-tape', `DAY ${view.day}  ${two(Math.floor(t / 3600))}:${two(Math.floor(t / 60) % 60)}:${two(t % 60)}`);
      show('crosshair', !out && cur.hide < 0);
    },
  };
}
