// The very first screen: a computer, or a phone? The game is only downloaded after the answer.
// One tap goes on, and that same tap lets the sound start and fills the screen.
import { device } from '../core/device.js';
import { goFull } from '../core/phone.js';
import { unlock } from '../core/unlock.js';

const ART = {
  computer: '<path d="M14 10h72v44H14zM42 54v9M58 54v9M32 64h36M22 74h46l4 10H18zM28 79h34"/><path class="ink" d="M20 46 48 16M27 48 60 16M36 48 70 16M48 48 80 17M60 48 80 28"/><path d="M80 72c6 0 8 3 8 7s-2 7-8 7-7-3-7-7 1-7 7-7zM80 72v5"/>',
  mobile: '<path d="M10 26h80v44H10zM18 26v44M82 26v44"/><path class="ink" d="M24 62 52 32M32 64 62 32M42 64 72 33M54 64 77 41M66 64 77 54"/><path d="M26 86c0-12-2-16-2-21 0-6 8-6 8 0v8c8 0 11 4 11 13M74 86c0-12 2-16 2-21 0-6-8-6-8 0v8c-8 0-11 4-11 13"/>',
};
const NAMES = { computer: ['Computer', 'Keyboard and mouse'], mobile: ['Phone or tablet', 'Your thumbs, screen sideways'] };

export function ask() {
  const root = document.getElementById('ask'), row = root.querySelector('div'), { last, guess } = device, on = last || guess;
  return new Promise((done) => {
    for (const kind of ['computer', 'mobile']) {
      const b = document.createElement('button'), [name, what] = NAMES[kind]; b.type = 'button'; b.dataset.play = kind; b.classList.toggle('on', kind === on);
      b.innerHTML = `<svg viewBox="0 0 100 96" aria-hidden="true">${ART[kind]}</svg><b>${name}</b><small>${what}</small><em>${kind === last ? 'Last time' : !last && kind === guess ? 'Looks like it' : ''}</em>`;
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
