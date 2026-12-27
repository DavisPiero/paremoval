// The emote wheel: hold B, point with the mouse, let go. Let go in the middle and nothing happens.
import { EMOTES } from '../../../shared/constants/emotes.js';

const OUT = 170, IN = 52, REACH = 72, NS = 'http://www.w3.org/2000/svg'; // drawn size; how far the pointer goes
const ART = {
  dance: ['....#######', '....#######', '....#.....#', '....#.....#', '....#.....#', '....#.....#', '..###...###', '.####..####', '.####..####', '..##....##.'],
  wave: ['....#.#....', '..#.#.#.#..', '..#.#.#.#..', '..#.#.#.#..', '..#######..', '#.#######..', '##.######..', '.########..', '..######...', '...####....'],
  thumbs: ['.....##....', '.....##....', '....###....', '....##.....', '##.########', '##.########', '##.#######.', '##.#######.', '##.######..', '##..#####..'],
  nightshift: ['.....#.....', '...#####...', '..#.#.#.#..', '.##.#.#.##.', '.#########.', '.##.#.#.##.', '..#.#.#.#..', '...#####...', '#....#....#', '.#...#...#.'],
  shrug: ['....###....', '....###....', '....###....', '#.........#', '##.#####.##', '.#########.', '..#######..', '...#####...', '...#####...', '...##.##...'],
  bow: ['...........', '.###.......', '.####......', '.#########.', '...########', '..#..######', '..#....####', '.......####', '.......##.#', '......##.##'],
  error: ['.....#.....', '..#######..', '..#.###.#..', '..#######..', '..##...##..', '#.#######.#', '#...###...#', '###########', '...#####...', '...##.##...'],
  shuffle: ['..#######..', '.#########.', '.#..###..#.', '.#..###..#.', '.####.####.', '..#######..', '..#.#.#.#..', '...........', '##.......##', '..#######..'],
  payday: ['.....#.....', '..#######..', '.##..#..##.', '.##..#.....', '..#######..', '.....#..##.', '.##..#..##.', '..#######..', '.....#.....', '...........'],
};
const dots = (id, add) => ART[id].forEach((row, j) => [...row].forEach((c, k) => { if (c === '#') add(k * 4, j * 4); }));
// The same picture on a tile of the locker.
export function emoteIcon(id) { let r = ''; dots(id, (x, y) => { r += `<rect x="${x + 8}" y="${y + 10}" width="3.6" height="3.6"/>`; }); return `<svg viewBox="0 0 60 60" fill="currentColor" aria-hidden="true">${r}</svg>`; }
const svg = (tag, at) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, v); return e; };

export function createEmotes(root) {
  const box = svg('svg', { viewBox: '-180 -180 360 360' }), at = (a, r) => `${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`, hand = svg('circle', { r: 5 });
  let wedges = [], slice = 1, drawn = '';
  root.append(box);
  function draw(ids) {
    slice = (Math.PI * 2) / ids.length;
    wedges = ids.map((id, i) => {
      const g = svg('g', {}), a = i * slice, half = Math.min(slice / 2 - 0.035, Math.PI - 0.01), big = half * 2 > Math.PI ? 1 : 0, r = (OUT + IN) / 2 + 4, x = Math.sin(a) * r, y = -Math.cos(a) * r;
      g.append(svg('path', { d: `M${at(a - half, IN)}L${at(a - half, OUT)}A${OUT} ${OUT} 0 ${big} 1 ${at(a + half, OUT)}L${at(a + half, IN)}A${IN} ${IN} 0 ${big} 0 ${at(a - half, IN)}Z` }));
      dots(id, (dx, dy) => g.append(svg('rect', { x: x - 22 + dx, y: y - 34 + dy, width: 3.6, height: 3.6 })));
      const text = svg('text', { x, y: y + 30, 'text-anchor': 'middle' }), e = EMOTES.findIndex((o) => o.id === id); text.textContent = EMOTES[e].name; g.append(text);
      return { g, n: e + 1 };
    });
    box.replaceChildren(...wedges.map((w) => w.g), hand);
  }
  return {
    // wheel: input.wheel, or null while B is not held. ids: what you put on it. pick becomes its place in EMOTES plus one.
    update(wheel, ids) {
      root.hidden = !wheel; if (!wheel) return;
      const key = ids.join(); if (key !== drawn) { drawn = key; draw(ids); }
      const d = Math.hypot(wheel.x, wheel.y); if (d > REACH) { wheel.x *= REACH / d; wheel.y *= REACH / d; }
      const on = d < 30 ? null : wedges[(Math.round(Math.atan2(wheel.x, -wheel.y) / slice) + ids.length) % ids.length]; wheel.pick = on ? on.n : 0;
      for (const w of wedges) w.g.classList.toggle('on', w === on);
      hand.setAttribute('cx', wheel.x); hand.setAttribute('cy', wheel.y);
    },
  };
}
