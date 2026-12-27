// Safety net for slow computers. At normal speed it does nothing at all. If frames stay
// too slow for a second it draws the 3D picture slightly smaller, then leaves out the soft
// corner shading and the glow, then goes smaller still. Far too slow: two steps at a time. It tries full quality again later. ?fixedres turns it off.
const SLOW = 1 / 52, CRAWL = 1 / 32, STEPS = [[1], [0.9], [0.9, true], [0.8, true], [0.7, true], [0.6, true]]; // size, plain

export function createAdaptive(apply, enabled) {
  let step = 0, time = 0, frames = 0, calm = 0, patience = 12, back = false;
  return {
    get size() { return STEPS[step][0]; },
    frame(dt) {
      if (!enabled()) { if (step) apply(...STEPS[step = 0]); return; }
      if (dt > 0.2) return; // a hidden tab is not a slow computer
      time += dt; frames++;
      if (time < 1) return;
      const slow = time / frames > SLOW, crawl = time / frames > CRAWL;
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
