// Playing alone: the simulation runs right here, with no server at all.
import { Sim } from '../../../shared/sim/sim.js';

export function soloSession(R, level) {
  const sim = new Sim(R, level);
  sim.addPlayer('me');
  return {
    sim, me: 'me', code: null, crew: [], shift: { x: 0, y: 0, z: 0 }, jump: null,
    step(cmd) { sim.setInput('me', cmd); sim.step(); },
    others: () => [],
  };
}
