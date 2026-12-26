// Safety net for slow computers. At normal speed it does nothing at all. If frames stay
// too slow for a second it draws the 3D picture slightly smaller, in small steps, and
// tries full size again later. ?fixedres turns it off.
const SLOW = 1 / 52, STEPS = [1, 0.9, 0.8, 0.7];

export function createAdaptive(apply, enabled) {
  let step = 0, time = 0, frames = 0, calm = 0, patience = 12;
  return {
    get size() { return STEPS[step]; },
    frame(dt) {
      if (!enabled()) { if (step) apply(STEPS[step = 0]); return; }
      if (dt > 0.2) return; // a hidden tab is not a slow computer
      time += dt; frames++;
      if (time < 1) return;
      const slow = time / frames > SLOW;
      time = 0; frames = 0;
      if (slow && step < STEPS.length - 1) {
        // Going back up didn't work out: wait longer before the next try.
        if (calm < 3) patience = Math.min(300, patience * 2);
        apply(STEPS[++step]); calm = 0;
      } else if (!slow && step > 0 && ++calm > patience) { apply(STEPS[--step]); calm = 0; }
      else if (!slow && step === 0) calm++;
    },
  };
}
