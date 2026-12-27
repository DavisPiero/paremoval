// Safety net for slow computers. At normal speed it does nothing at all. If frames stay
// too slow for a second it draws the 3D picture slightly smaller, then leaves out the soft
// corner shading and the glow, then goes smaller still. Far too slow: two steps at a time. It tries full quality again later. ?fixedres turns it off.
import { device } from './device.js';

// A phone lands on 30 frames when its battery runs low, whatever we draw: a smaller picture that is not
// faster is given back, and from then on 30 is good enough.
const pocket = device.mobile, STEPS = [[1], [0.9], [0.9, true], [0.8, true], [0.7, true], [0.6, true], ...(pocket ? [[0.5, true]] : [])]; // size, plain
const CRAWL = 1 / 32, CAP = 1 / 30, capped = (t) => Math.abs(t - CAP) < CAP * 0.05;

export function createAdaptive(apply, enabled) {
  let step = 0, time = 0, frames = 0, calm = 0, patience = 12, back = false, SLOW = 1 / (pocket ? 48 : 52), same = 0;
  return {
    get size() { return STEPS[step][0]; },
    frame(dt) {
      if (!enabled()) { if (step) apply(...STEPS[step = 0]); return; }
      if (dt > 0.2) return; // a hidden tab is not a slow computer
      time += dt; frames++;
      if (time < 1) return;
      const each = time / frames;
      if (pocket && SLOW < CAP && step > 0) { same = capped(each) ? same + 1 : 0; if (same > 2) { SLOW = 1 / 27; step = 0; apply(...STEPS[0]); time = 0; frames = 0; return; } }
      const slow = each > SLOW, crawl = !pocket && each > CRAWL;
      time = 0; frames = 0;
      if (slow && step < STEPS.length - 1) {
        // Going back up didn't work out: wait longer before the next try.
        if (back && calm < 3) patience = Math.min(300, patience * 2);
        back = false;
        apply(...STEPS[step = Math.min(STEPS.length - 1, step + (crawl ? 2 : 1))]); calm = 0;
      } else if (!slow && step > 0 && ++calm > patience) { apply(...STEPS[--step]); calm = 0; back = true; }
      else if (!slow && step === 0) calm++;
    },
  };
}
