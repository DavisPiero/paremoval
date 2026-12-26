// What is written over the game while you play: health and zapper top left, money top right,
// what you have at the bottom, the prompt, company messages, and the cards for the van, the
// elevator and being knocked out. Reads the job's view; never changes anything.
import { JOB, THROW } from '../../../shared/constants/game.js';
import { GOODS, MONSTERS } from '../../../shared/constants/goods.js';
import { SITES } from '../../../shared/levels/sites.js';
import { haul } from '../../../shared/sim/interact.js';

const $ = (id) => document.getElementById(id);
const cash = (n) => `$${n.toLocaleString('en-US')}`;

export function createHud() {
  const last = {};
  const put = (id, text) => { if (last[id] !== text) { last[id] = text; $(id).textContent = text; } };
  const flag = (id, name, on) => { const k = `${id}.${name}`; if (last[k] !== on) { last[k] = on; $(id).classList.toggle(name, on); } };
  const show = (id, on) => { const k = `${id}?`; if (last[k] !== on) { last[k] = on; $(id).hidden = !on; } };
  let note = null, noteLeft = 0, health = null, hurt = 0, clock = 0, money = null, gain = 0;

  const placeName = (v) => ({ hq: 'Headquarters', yard: 'Test yard', van: 'The van' }[v.stage.kind] || `${SITES[v.stage.site].name} no. ${v.stage.seed}`);
  // Big words for a moment that has nothing else to do: riding, arriving.
  function card(view, level) {
    if (view.ride) {
      const l = view.last, wait = view.ride.ready.length && Object.keys(view.crew).length > 1;
      if (view.ride.home && l) {
        const rows = l.paid ? [['Goods', cash(l.goods)], ['Bonus', cash(l.bonus)], ...(l.left ? [[`Left behind (${l.left})`, `-${cash(l.bill)}`]] : []), ['Paid', cash(Math.max(0, l.goods + l.bonus - l.bill))]] : [['Quota', cash(l.quota)], ['Paid', '$0']];
        return [l.paid ? 'Payslip' : 'Contract lost', rows.map((r) => r.join('  ')).join('\n'), wait];
      }
      const next = view.contracts[view.chosen];
      if (!next) return ['On the road', '', wait];
      const s = SITES[next.site], m = MONSTERS[s.monster];
      return [`To: ${s.name}`, `Quota ${cash(next.quota)}\nReported on site: ${m.name}\n${m.tip}`, wait];
    }
    const lift = view.site?.lift;
    if (lift?.phase === 'down') return [placeName(view), `Bring ${cash(view.site.quota)} back to this elevator.`];
    if (lift?.phase === 'up') return ['Going up', cash(haul(view, level).aboard)];
    return null;
  }

  return {
    placeName,
    get hurt() { return hurt; }, get money() { return money ?? 0; },
    // Black over everything while a place is built.
    cover(on) { $('cover').classList.toggle('on', on); },
    // off: a station is open. reach: something is coming in through the locker door.
    update(dt, { view, me, cur, target, mate = '', crew, level, off = false, reach = false, slats = false }) {
      clock += dt;
      const s = view.site, hq = view.stage.kind === 'hq', van = view.stage.kind === 'van', out = cur.out > 0;
      show('hud', !off);
      const healthMost = JOB.health + 25 * view.up.suit, batteryMost = JOB.battery * (1 + 0.5 * view.up.battery);
      if (health !== null && cur.health < health - 1) hurt = 1;
      health = cur.health;
      hurt = Math.max(0, hurt - dt * 1.6);
      show('hud-body', !hq && !van);
      put('hud-health', String(Math.ceil(cur.health))); put('hud-health-most', `/${healthMost}`);
      put('hud-battery', String(Math.ceil(cur.battery))); put('hud-battery-most', `/${batteryMost}`);
      flag('hud-life', 'low', cur.health / healthMost < 0.35); flag('hud-power', 'low', cur.battery / batteryMost < 0.2); flag('hud-life', 'hit', hurt > 0.5);

      const sum = s ? haul(view, level) : null, met = !!s && sum.all >= s.quota, home = !!s && sum.aboard >= s.quota;
      const shown = s ? sum.all : view.money;
      if (money !== null && shown > money) gain = 1;
      money = shown; gain = Math.max(0, gain - dt * 1.5);
      show('hud-cash', !van);
      put('hud-money', cash(shown)); put('hud-quota', s ? ` / ${cash(s.quota)}` : '');
      flag('hud-money', 'met', met); flag('hud-money', 'up', gain > 0.3);
      put('hud-goal', hq ? (view.chosen < 0 ? 'Pick a job on the contract board' : 'Get in the van') : s ? (home ? 'Pull the lever' : met ? 'Get it to the elevator' : `${view.items.filter((i) => i.slot >= 0).length} in the cart`) : '');
      put('hud-strikes', s?.strikes ? `Knock-outs ${s.strikes} of ${JOB.strikes}` : '');
      put('hud-crew', crew.length > 1 ? crew.map((c) => (c.here ? c.name : `${c.name} (lost)`)).join('\n') : '');

      const cans = view.crew[me]?.traps ?? 0, mine = view.items.find((i) => i.by === me);
      show('slots', !!s && !out);
      put('slot-cans', String(cans)); put('slot-kits', String(view.kits));
      flag('slot-can', 'none', !cans); flag('slot-kit', 'none', !view.kits); flag('slot-kit', 'want', view.kits > 0 && cur.health < healthMost * 0.6); flag('slot-gun', 'live', !!cur.zapping);
      put('hud-load', cur.carrying ? mate || 'Your friend' : mine ? `${mine.name || GOODS[mine.kind].name}${mine.value ? `  ${cash(mine.value)}` : ''}` : '');

      put('prompt-key', target && target.label && target.able ? target.key || 'E' : ''); put('prompt-text', target && !out && !van ? target.label : '');
      show('prompt', !!target?.label && !out && !van && !reach); flag('prompt', 'no', !!target && !target.able); flag('prompt', 'low', cur.pushing || cur.hide >= 0); flag('prompt', 'hot', !!target?.id.startsWith('trap'));
      const wind = cur.wind / THROW.full, loaded = mine || cur.carrying;
      show('throw', !!loaded && wind > 0.08); if (loaded && wind > 0.08) $('throw-bar').style.width = `${Math.round(wind * 100)}%`; flag('throw', 'full', wind >= 1);
      show('load-key', !!loaded);
      show('reach', reach);

      const c = card(view, level);
      show('card', !!c && !off);
      if (c) { put('card-title', c[0]); put('card-text', c[1]); put('card-key', van ? (view.ride.ready.includes(me) ? 'Waiting for the others' : c[2] ? 'E  Ready (someone is waiting)' : 'E  Skip the drive') : ''); }

      if (note === null) note = view.note.n - (view.note.text ? 1 : 0);
      if (view.note.n !== note) { note = view.note.n; noteLeft = 4.5; put('note', view.note.text); $('note').classList.remove('fresh'); void $('note').offsetWidth; $('note').classList.add('fresh'); }
      noteLeft -= dt;
      show('note', noteLeft > 0 && !c);
      show('slats', slats); show('ko', out);
      if (out) put('ko-time', s && s.strikes >= JOB.strikes ? 'The contract is lost' : 'Dragging you back to the elevator');
      show('crosshair', !out && cur.hide < 0 && !off);
    },
  };
}
