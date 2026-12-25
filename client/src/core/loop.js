// Fixed-step game loop. The simulation always advances in 1/60 s steps, however
// fast the screen refreshes, so movement is the same on every machine and matches
// the server. Rendering happens once per frame, blended between the last two steps.
import { TICK_DT } from '../../../shared/constants/game.js';

export function startLoop({ step, render }) {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25; // after a stall (tab hidden), don't fast-forward forever
    acc += dt;
    while (acc >= TICK_DT) {
      step();
      acc -= TICK_DT;
    }
    render(acc / TICK_DT, dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
