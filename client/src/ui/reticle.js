// The mark in the middle of the picture: a dot that turns into whatever E would do, and the ring
// that fills round it while you wind up a throw. Only sets words and classes; reticle.css moves it.
import './reticle.css';
import { THROW } from '../../../shared/constants/game.js';
import { RELICS } from '../../../shared/constants/weapons.js';

const RING = 34, $ = (id) => document.getElementById(id); // px
const JAW = 'M51 63 Q52 58.6 60 58.6 Q68 58.6 69 63'; // one bent finger, drawn at the top, pointing in

export function createReticle() {
  const root = $('crosshair'), last = {};
  root.innerHTML = `<svg class="shape" viewBox="0 0 120 120" aria-hidden="true"><g class="jaws">${`<g class="jaw"><path class="under" d="${JAW}"/><path class="stroke" d="${JAW}"/></g>`.repeat(4)}</g></svg><i class="dot"></i>
    <div id="throw" hidden><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="${RING}"/><circle class="track" cx="60" cy="60" r="${RING}"/><circle id="throw-ring" cx="60" cy="60" r="${RING}" pathLength="100" stroke-dasharray="0 100"/></svg></div>`;
  const ring = $('throw'), arc = $('throw-ring');
  const put = (k, v, how) => { if (last[k] !== v) { last[k] = v; how(v); } };
  return {
    // What E would do, as a shape.
    kind(target, cur, held, door) {
      if (held || cur.carrying) return 'hold';
      if (cur.pushing) return 'dot';
      const what = target?.id.split(':')[0];
      if (!what || what === 'letgo') return door ? 'door' : 'dot';
      if (!target.able) return 'no';
      if (what === 'trap') return 'trap';
      if (what === 'item') return RELICS[target.kind] ? 'old' : 'take';
      return what === 'mate' || what === 'lift' ? 'take' : what === 'cart' || what === 'load' ? 'cart' : 'use';
    },
    // throwable: there is something Q would throw. door: a shut door right in front of you.
    update({ target, cur, held, door, throwable }) {
      put('is', this.kind(target, cur, held, door), (v) => { root.dataset.is = v; });
      put('aim', !!cur.aimed, (v) => root.classList.toggle('aim', v));
      const wind = throwable ? Math.min(1, cur.wind / THROW.full) : 0, on = wind > 0.06, full = wind > 0.999;
      put('on', on, (v) => { ring.hidden = !v; });
      if (on) put('arc', Math.round(wind * 1000) / 10, (v) => arc.setAttribute('stroke-dasharray', full ? 'none' : `${v} 100`));
      put('full', on && full, (v) => ring.classList.toggle('full', v));
    },
  };
}
