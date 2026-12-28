// How much of the window the game uses. All of it, or with the camcorder mod on a computer a 4:3 piece in the
// middle: the picture, and everything written on it, moves in. (On a phone the thumbs need the edges.)
// The page does the rest: `body.frame` in ui/style.css is the box everything is placed in, and --vw its width.
import { device } from './device.js';

const SHAPE = 4 / 3;
let on = false;
export const frame = {
  get w() { return on ? Math.min(innerWidth, Math.round(innerHeight * SHAPE)) : innerWidth; },
  get h() { return innerHeight; },
  get x() { return (innerWidth - this.w) / 2; }, // where it starts, from the left of the window
  set(tape) {
    const next = tape && !device.mobile; document.body.classList.toggle('tape', tape); if (next === on) return;
    on = next; document.body.classList.toggle('frame', on); dispatchEvent(new Event('resize'));
  },
};
