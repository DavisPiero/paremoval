// The game's texts are written for a keyboard. On a phone there is no E to press, so the same
// sentences are put in terms of the buttons on the glass. On a computer nothing changes.
import { device } from './device.js';

const KEYS = { E: 'Use', Q: 'Throw', H: 'the first aid kit', T: 'the trap', G: 'the mine', X: 'the switch', B: 'the face', C: 'Crouch', F: 'the cabinet', M: 'Sound', Space: 'Jump', Esc: 'Pause', Shift: 'the rim of the stick' };
const RULES = [
  [/,? or press [\d A-Z]+ to \d/g, ''], [/\bPress (E|Q|H|T|G|X|B|C|F|M|Space|Esc)\b/g, (_, k) => `Tap ${KEYS[k]}`], [/\bpress (E|Q|H|T|G|X|B|C|F|M|Space|Esc)\b/g, (_, k) => `tap ${KEYS[k]}`],
  [/\b([Hh])old (E|Q|C|T|Space|Shift)\b/g, (_, h, k) => `${h}old ${KEYS[k]}`], [/\b[Rr]ight mouse( button)?\b/g, 'Aim'], [/\b[Ll]eft mouse( button)?\b/g, 'Fire'], [/\bthe mouse\b/g, 'your finger'],
  [/\bClick\b/g, 'Tap'], [/\bclick\b/g, 'tap'],
];
export const words = (text) => (device.mobile && text ? RULES.reduce((t, [from, to]) => t.replace(from, to), `${text}`) : text);
// The same for everything written in an element.
export function wordsIn(root) {
  if (!device.mobile) return;
  const all = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = all.nextNode(); n; n = all.nextNode()) { const t = words(n.data); if (t !== n.data) n.data = t; }
}
