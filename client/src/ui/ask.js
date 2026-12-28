// The very first screen, seen once: a computer, or a phone? The answer is remembered. The game is only downloaded after the answer.
// One tap goes on, and that same tap lets the sound start and fills the screen.
import { device } from '../core/device.js';
import { goFull } from '../core/phone.js';
import { unlock } from '../core/unlock.js';

// Dot by dot, like every screen in the game. #: line, +: the face on the screen (yours, on the suit).
const ART = {
  computer: `
...####################...
..#....................#..
..#....................#..
..#.....++......++.....#..
..#.....++......++.....#..
..#.....++......++.....#..
..#....................#..
..#......+......+......#..
..#.......++++++.......#..
..#....................#..
...####################...
...........####...........
.......############.......
..........................
.###################.####.
.#.#.#.#.#.#.#.#.#.#.#..#.
.###################.####.
.#.#...........#.#.#.#..#.
.###################.####.`,
  mobile: `
..........................
..########################
.#......................##
.#......................##
.#.......++....++.......##
.#.......++....++.......##
.#..#....++....++....#..##
.#.###..............###.##
.#..#.....+....+.....#..##
.#.........++++.........##
.#......................##
.#......................##
..########################
...##................##...
..####..............####..
..####..............####..
..#####............#####..
...#####..........#####...
....####..........####....`,
};
const dots = (art) => { const rows = art.trim().split('\n'); return `<svg viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true">${rows.map((row, y) => [...row.matchAll(/#+|\++/g)].map((m) => `<rect x="${m.index}" y="${y}" width="${m[0].length}" height="1"${m[0][0] === '+' ? ' class="face"' : ''}/>`).join('')).join('')}</svg>`; };
const NAMES = { computer: ['Computer', 'Keyboard and mouse'], mobile: ['Phone or tablet', 'Your thumbs, screen sideways'] };

export function ask() {
  const root = document.getElementById('ask'), row = root.querySelector('div'), on = device.guess;
  return new Promise((done) => {
    for (const kind of ['computer', 'mobile']) {
      const b = document.createElement('button'), [name, what] = NAMES[kind]; b.type = 'button'; b.dataset.play = kind; b.classList.toggle('on', kind === on);
      b.innerHTML = `${dots(ART[kind])}<b>${name}</b><small>${what}</small><em>${kind === on ? 'Looks like it' : ''}</em>`;
      b.onclick = () => {
        if (root.classList.contains('done')) return;
        unlock(); if (kind === 'mobile') goFull();
        root.classList.add('done'); for (const o of row.children) o.classList.toggle('on', o === b);
        root.querySelector('p').textContent = 'Opening the van…'; done(kind);
      };
      row.append(b);
    }
    root.hidden = false; row.querySelector('.on').focus({ preventScroll: true });
  });
}
