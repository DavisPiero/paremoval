// The emote wheel: hold B, point with the mouse, let go. Let go in the middle and nothing happens.
import { EMOTES } from '../../../shared/constants/emotes.js';

const OUT = 170, IN = 52, REACH = 72, NS = 'http://www.w3.org/2000/svg'; // drawn size; how far the pointer goes
const ART = {
  dance: ['....#######', '....#######', '....#.....#', '....#.....#', '....#.....#', '....#.....#', '..###...###', '.####..####', '.####..####', '..##....##.'],
  wave: ['....#.#....', '..#.#.#.#..', '..#.#.#.#..', '..#.#.#.#..', '..#######..', '#.#######..', '##.######..', '.########..', '..######...', '...####....'],
  thumbs: ['.....##....', '.....##....', '....###....', '....##.....', '##.########', '##.########', '##.#######.', '##.#######.', '##.######..', '##..#####..'],
};
const svg = (tag, at) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, v); return e; };

export function createEmotes(root) {
  const n = EMOTES.length, slice = (Math.PI * 2) / n, box = svg('svg', { viewBox: '-180 -180 360 360' }), at = (a, r) => `${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`;
  const wedges = EMOTES.map(({ id, name }, i) => {
    const g = svg('g', {}), a = i * slice, half = slice / 2 - 0.035, big = half * 2 > Math.PI ? 1 : 0, r = (OUT + IN) / 2 + 4, x = Math.sin(a) * r, y = -Math.cos(a) * r;
    g.append(svg('path', { d: `M${at(a - half, IN)}L${at(a - half, OUT)}A${OUT} ${OUT} 0 ${big} 1 ${at(a + half, OUT)}L${at(a + half, IN)}A${IN} ${IN} 0 ${big} 0 ${at(a - half, IN)}Z` }));
    ART[id].forEach((row, j) => [...row].forEach((c, k) => { if (c === '#') g.append(svg('rect', { x: x - 22 + k * 4, y: y - 34 + j * 4, width: 3.6, height: 3.6 })); }));
    const text = svg('text', { x, y: y + 30, 'text-anchor': 'middle' }); text.textContent = name; g.append(text); box.append(g);
    return g;
  });
  const hand = svg('circle', { r: 5 }); box.append(hand); root.append(box);
  return {
    // wheel: input.wheel, or null while B is not held.
    update(wheel) {
      root.hidden = !wheel; if (!wheel) return;
      const d = Math.hypot(wheel.x, wheel.y); if (d > REACH) { wheel.x *= REACH / d; wheel.y *= REACH / d; }
      wheel.pick = d < 30 ? 0 : (Math.round(Math.atan2(wheel.x, -wheel.y) / slice) + n) % n + 1;
      wedges.forEach((g, i) => g.classList.toggle('on', i + 1 === wheel.pick));
      hand.setAttribute('cx', wheel.x); hand.setAttribute('cy', wheel.y);
    },
  };
}
