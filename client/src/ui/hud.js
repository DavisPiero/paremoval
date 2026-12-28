// What is written over the game while you play: health and battery top left, money top right,
// what you have at the bottom, the prompt, company messages, and the cards for the van, the
// elevator and being knocked out. Reads the job's view; never changes anything.
import { Vector3 } from 'three';
import { words, wordsIn } from '../core/words.js';
import { JOB } from '../../../shared/constants/game.js';
import { WITS } from '../../../shared/constants/horror.js';
import { GOODS, MONSTERS } from '../../../shared/constants/goods.js';
import { ARMS, GUNS, RELICS, SLOTS } from '../../../shared/constants/weapons.js';
import { SITES, livesIn } from '../../../shared/levels/sites.js';
import { haul } from '../../../shared/sim/interact.js';
import { errandLines } from './errand.js';
import { createReticle } from './reticle.js';

const $ = (id) => document.getElementById(id);
const cash = (n) => `$${n.toLocaleString('en-US')}`;

export function createHud() {
  const last = {}, reticle = createReticle();
  wordsIn($('hud'));
  // The five slots, by key.
  $('arms').replaceChildren(...Array.from({ length: SLOTS }, (_, i) => { const d = document.createElement('div'); d.id = `arm-${i}`; d.innerHTML = `<img id="arm-img-${i}" alt="" hidden><i id="arm-bar-${i}"></i><kbd>${i + 1}</kbd>`; return d; }));
  const put = (id, text) => { if (last[id] !== text) { last[id] = text; $(id).textContent = words(text); } };
  const flag = (id, name, on) => { const k = `${id}.${name}`; if (last[k] !== on) { last[k] = on; $(id).classList.toggle(name, on); } };
  const show = (id, on) => { const k = `${id}?`; if (last[k] !== on) { last[k] = on; $(id).hidden = !on; } };
  let note = null, noteLeft = 0, health = null, hurt = 0, clock = 0, money = null, gain = 0, inHand = '', nameLeft = 0, landed = null, tick = 0;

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
      const s = SITES[next.site], who = livesIn(next.site, next.seed).map((k) => MONSTERS[k]);
      return [`To: ${s.name}`, `Quota ${cash(next.quota)}\nReported on site: ${who.map((m) => m.name).join(' and ')}\n${who.map((m) => m.tip).join('\n')}\n${s.trick}`, wait];
    }
    const lift = view.site?.lift;
    if (lift?.phase === 'down') return [placeName(view), `Bring ${cash(view.site.quota)} back to this elevator.`];
    if (lift?.phase === 'up') return ['Going up', cash(haul(view, level).aboard)];
    return null;
  }

  const spot = new Vector3(), sprung = { id: 0, at: 0 };
  // A sprung trap is marked through the walls, or at the edge of the picture on the side it is.
  function mark(view, camera, off) {
    const t = !off && camera && view.traps.find((o) => o.state === 'sprung');
    const far = t ? Math.hypot(t.x - camera.position.x, t.z - camera.position.z) : 0;
    show('alarm', far > 4); if (far <= 4) return;
    const w = innerWidth, h = innerHeight;
    spot.set(t.x, t.y + 1.4, t.z).applyMatrix4(camera.matrixWorldInverse); const behind = spot.z > -0.1;
    let x, y; if (behind) { x = spot.x > 0 ? 1 : -1; y = -0.2; } else { spot.applyMatrix4(camera.projectionMatrix); ({ x, y } = spot); }
    x = Math.max(-0.92, Math.min(0.92, x)); y = Math.max(-0.45, Math.min(0.55, y));
    if (sprung.id !== t.id) { sprung.id = t.id; sprung.at = clock; }
    put('alarm-text', `${Math.round(far)} m, ${Math.max(0, Math.ceil(WITS.snare[(view.stage.danger || 1) - 1] - clock + sprung.at))} s`);
    $('alarm').style.transform = `translate(${((x + 1) / 2) * w}px, ${((1 - y) / 2) * h}px) translate(-50%, -50%)`;
  }

  return {
    placeName,
    get hurt() { return hurt; }, get money() { return money ?? 0; },
    // Black over everything while a place is built.
    cover(on) { $('cover').classList.toggle('on', on); },
    // The loading screen. place: what comes, tip: something worth knowing there, or null when it is over.
    loading(place, tip = '') { $('loading').hidden = place === null; if (place !== null) { $('loading-place').textContent = place; $('loading-tip').textContent = tip; } },
    loaded(share, what) { $('loading-fill').style.transform = `scaleX(${share})`; $('loading-what').textContent = what; },
    // off: a station is open. reach: something is coming in through the locker door.
    update(dt, { view, me, cur, target, mate = '', crew, level, off = false, reach = false, door = false, camera = null, slot = 0, scope = false, hits = 0, map = false }) {
      clock += dt;
      const s = view.site, hq = view.stage.kind === 'hq', van = view.stage.kind === 'van', out = cur.out > 0;
      show('hud', !off);
      const wound = view.crew[me]?.wound || 0, healthMost = Math.max(1, JOB.health + 25 * view.up.suit - wound), batteryMost = JOB.battery * (1 + 0.5 * view.up.battery);
      if (health !== null && cur.health < health - 1) hurt = 1;
      health = cur.health;
      hurt = Math.max(0, hurt - dt * 1.6);
      show('hud-body', !hq && !van);
      put('hud-health', String(Math.ceil(cur.health))); put('hud-health-most', `/${Math.ceil(healthMost)}`); flag('hud-health-most', 'wound', wound > 0);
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
      put('hud-errand', van ? '' : errandLines(view).join('\n'));
      put('hud-crew', crew.length > 1 ? crew.map((c) => (c.here ? c.name : `${c.name} (lost)`)).join('\n') : '');

      const cans = view.crew[me]?.traps ?? 0, mine = view.items.find((i) => i.by === me);
      const bag = view.crew[me]?.bag || [], arm = bag[slot], relic = RELICS[arm];
      show('slots', !van && !out && !map); show('extras', !!s);
      for (let i = 0; i < SLOTS; i++) {
        const k = bag[i], r = RELICS[k]; if (last[`arm${i}`] !== k) { last[`arm${i}`] = k; const img = $(`arm-img-${i}`); img.hidden = !k; if (k) img.src = `./icons/${k}.webp`; }
        flag(`arm-${i}`, 'on', i === slot); flag(`arm-${i}`, 'none', !k); flag(`arm-${i}`, 'old', !!r);
        const gun = GUNS[k]?.charge; flag(`arm-${i}`, 'fills', !!gun); const bar = gun ? 1 - cur.charge / gun : r?.rests && i === slot ? (cur.masked > 0 ? cur.masked / r.wears : cur.rest > 0 ? 1 - cur.rest / r.rests : 0) : 0, wide = `${Math.round(bar * 100)}%`; if (last[`bar${i}`] !== wide) { last[`bar${i}`] = wide; $(`arm-bar-${i}`).style.width = wide; }
      }
      if (`${arm}` !== inHand) { if (inHand) nameLeft = relic ? 4.5 : 1.6; inHand = `${arm}`; put('arm-name', arm ? ARMS[arm].name : 'Empty hand'); put('arm-what', relic ? relic.what : arm === 'taser' ? 'It fills itself up again' : ''); flag('arm-tag', 'old', !!relic); }
      nameLeft -= dt; show('arm-tag', nameLeft > 0 && !van && !out && !map);
      show('ancient', view.ancient === 'hidden' && !out);
      show('scope', scope); show('masked', cur.masked > 0 && !out);
      if (landed === null || hits < landed) landed = hits; if (hits > landed) { landed = hits; tick = 0.12; } tick -= dt; flag('crosshair', 'hit', tick > 0);
      put('slot-cans', String(cans)); put('slot-kits', String(view.kits));
      const laid = view.laid.filter((o) => o.by === me).length; put('slot-mines', String(view.mines)); flag('slot-mine', 'none', !view.mines); show('slot-switch', laid > 0); put('slot-laid', String(laid)); show('slot-snow', level.site === 'snow'); put('slot-balls', String(cur.snow)); flag('slot-snow', 'none', !cur.snow);
      flag('slot-can', 'none', !cans); flag('slot-kit', 'none', !view.kits); flag('slot-kit', 'want', view.kits > 0 && cur.health < healthMost * 0.6); flag('slot-kit', 'whole', cur.health > healthMost - 1);
      put('hud-load', cur.carrying ? mate || 'Your friend' : mine ? `${mine.name || GOODS[mine.kind].name}${mine.value ? `  ${cash(mine.value)}` : ''}` : '');

      put('prompt-key', target && target.label && target.able ? target.key || 'E' : ''); put('prompt-text', target && !out && !van ? target.name || target.label : '');
      put('prompt-worth', target?.value ? cash(target.value) : ''); { const n = target?.value ? target.weight : 0; if (last.weight !== n) { last.weight = n; $('prompt-weight').innerHTML = '<i></i>'.repeat(n); } } flag('prompt', 'ware', !!target?.name);
      show('prompt', !!target?.label && !out && !van && !reach); flag('prompt', 'no', !!target && !target.able); flag('prompt', 'low', cur.pushing || cur.hide >= 0); flag('prompt', 'hot', !!target?.id.startsWith('trap'));
      reticle.update({ target, cur, held: mine, door, throwable: mine || cur.carrying || cur.pushing || (cur.hide < 0 && !cur.dig && !cur.carried && (relic || cur.snow > 0)) });
      show('load-key', !!(mine || cur.carrying || cur.pushing));
      show('reach', reach);

      const c = card(view, level);
      show('card', !!c && !off);
      if (c) { put('card-title', c[0]); put('card-text', c[1]); put('card-key', van ? (view.ride.ready.includes(me) ? 'Waiting for the others' : c[2] ? 'E  Ready (someone is waiting)' : 'E  Skip the drive') : ''); }

      if (note === null) note = view.note.n - (view.note.text ? 1 : 0);
      if (view.note.n !== note) { note = view.note.n; const { at } = view.note; if (!at || Math.hypot(at[0] - cur.x, at[1] - cur.z) < at[2]) { noteLeft = 4.5; put('note', view.note.text); $('note').classList.remove('fresh'); void $('note').offsetWidth; $('note').classList.add('fresh'); } }
      noteLeft -= dt;
      show('note', noteLeft > 0 && !c);
      mark(view, camera, off || out || van || !s);
      show('ko', out);
      if (out) put('ko-time', s && s.strikes >= JOB.strikes ? 'The contract is lost' : 'Dragging you back to the elevator');
      show('crosshair', !out && cur.hide < 0 && !off && !scope && !map);
    },
  };
}
