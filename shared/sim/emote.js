// Emotes: which one somebody is doing. p.emote is its place in EMOTES plus one, 0 = none.
// Anything else you do, or that is done to you, ends it at once: it never costs you an escape.
import { EMOTES } from '../constants/emotes.js';
import { TICK_DT } from '../constants/game.js';

export function stepEmote(p, input) {
  const free = p.mode === 'walk' && p.grounded && !p.crouched && !p.push && !p.carriedBy && !p.carries && !p.dig && !p.ride && p.hide < 0 && !(p.out > 0);
  const busy = input.forward || input.right || input.jump || input.crouch || input.fire || input.throw || input.use || input.set || input.heal;
  if (!free || busy) { p.emote = 0; return; }
  if (input.emote) { p.emote = input.emote; p.emoteTime = 0; return; }
  if (!p.emote) return;
  p.emoteTime += TICK_DT;
  const { long } = EMOTES[p.emote - 1];
  if (long && p.emoteTime >= long) p.emote = 0;
}
