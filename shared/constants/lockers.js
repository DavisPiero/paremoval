// What you can see out of each kind of hiding place, and how far you can turn your head in there.
//   side: radians left or right of straight out. up, down: radians. A small hole lets you look less.
// The pieces in shared/levels/ name one of these; the picture of it is in client/src/ui/gaps.js.
export const GAPS = {
  slats: { side: 0.72, up: 0.32, down: 0.5 },     // steel locker: louvres
  punched: { side: 0.6, up: 0.36, down: 0.46 },   // steel locker: a plate full of holes
  curtain: { side: 0.5, up: 0.4, down: 0.6 },     // photo booth: beside the curtain
  hatch: { side: 0.66, up: 0.3, down: 0.42 },     // ticket booth: the window you pay at
  keyhole: { side: 0.34, up: 0.24, down: 0.3 },   // jack-in-the-box: where the key goes
  eyes: { side: 0.4, up: 0.2, down: 0.28 },       // sarcophagus: through its painted eyes
  plank: { side: 0.62, up: 0.24, down: 0.34 },    // coffin: a board has split
  ajar: { side: 0.46, up: 0.42, down: 0.52 },     // freezer: the door won't close
  porthole: { side: 0.62, up: 0.38, down: 0.44 }, // sleep pod: round glass
  visor: { side: 0.4, up: 0.18, down: 0.24 },     // iron maiden: two slits, and spikes
};
export const EDGE = 0.55; // share of the way to the side after which your head turns harder and harder
