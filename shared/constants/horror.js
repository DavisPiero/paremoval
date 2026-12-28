// Every number that decides how frightening the game is. Rules: shared/sim/director.js (the monsters),
// mood.js (how tense each player is), scares.js (what may happen), toy.js (when). Times in seconds, distances in metres.
//   To try things: ?horror=0.5 or ?horror=2 (everything happens half or twice as much), ?mood=tension (stays in that mood), F3 shows both.

export const HORROR = {
  intensity: 1,          // how often anything happens at all. 0 switches the tricks off; hunting stays
  encounters: 1,         // how often a monster gets a hint of where you are
  senses: 1,             // how far they see and hear, against their own numbers
  sound: 1,              // how loud the uneasy sounds of a building are
};

// What pushes somebody's pressure up (0 to 1, added together), and where the moods begin.
export const MOODS = ['calm', 'uneasy', 'tension', 'danger', 'relief'];
export const MOOD = {
  uneasy: 0.17, tension: 0.28,
  stay: { calm: [10, 28], uneasy: [15, 45], tension: [30, 80], danger: [4, 4], relief: [7, 16] }, // at least this long, somewhere in between
  rise: 0.03, fall: 0.05, // how quickly pressure follows, a second
  time: [0.3, 300],       // the longer you are in there: this much, reached after so long
  deep: [0.2, 45],        // the further from the elevator
  alone: [0.12, 14],      // nobody of the crew this near
  hurt: 0.12, loaded: 0.08, hiding: 0.12, still: 0.05,
  near: [0.4, 16],        // one of them this close, whether you know it or not
  tired: [0.1, 60],      // each fright takes this off, and wears off in so long: frighten somebody all the time and nothing is frightening
};

// Between two tricks, by mood. Drawn anew every time, now and then twice as long.
export const TOY = {
  first: [35, 100],      // before the first trick
  every: { calm: [20, 130], uneasy: [12, 90], tension: [8, 55] },
  long: 0.25,            // chance of a gap twice as long
  after: [12, 32],       // no tricks after a real chase
  afterBig: [80, 170],   // and after something big
  again: 5,              // the last so many tricks are not repeated
  hush: [5.5, 13],       // how long a silence lasts
  nothing: 0.6,          // chance that a silence ends in nothing at all
  face: 0.3,             // chance that it ends with one of them behind you, and this time it is real...
  faces: 0.55,           // ...if this building has that in store: chance of one, never two
  waits: 9,              // it stands there, waiting for you to turn round. Then it has waited long enough
  scare: 0.75,           // you see it for this long
};

// When there is one in the building at all, and when there is not. Hunting takes turns with sightings: then the real one
// is out of the building, and all anybody gets is a glimpse of something that is gone when you get there.
export const RHYTHM = {
  opening: [40, 52],     // s from the elevator's doors opening: nobody is here yet
  hunting: [[100, 160], [130, 190], [160, 230]], // s it stays, by danger 1, 2, 3
  away: [[35, 50], [30, 44], [25, 38]], // s it is gone in between. Shooting or pulling the lever ends that
  chased: 32,            // s of being hunted, all together: after that it slips away at the first chance
  woken: 2.5,            // s until it is back, once somebody made it come
  comes: 20,             // m from everybody: as near as it may walk in
  glimpse: { first: [7, 16], every: [11, 21], far: [6.5, 26], shows: [1.1, 8] }, // the first one, s between two, how far off, and how many metres of its walk you can see
};

// What they notice. In the same room, with nothing in between, they always see you: which way they face only costs time.
export const SENSES = {
  look: 0.1,             // s between two looks
  soon: 0.2, far: 0.7,   // s to see somebody right in front of it, and this much more at the end of its sight
  behind: 0.35,          // more, if you are behind it
  low: 0.8,              // more, if you crouch
  most: 1.4,             // never longer than this, for somebody on their feet
  blind: 1.5,            // the one without eyes hears this much better on top of its own number
  touch: 1.5,            // m: this close they know you are there whatever they are looking at
  door: 26,              // m: through a doorway into another room they see as far as their own number, but never further
};

// How far a noise carries, in metres. Everything goes through job.noise. Crouching makes none.
export const NOISE = {
  take: [9, 11, 14],     // by weight: into the beam
  lands: [3.5, 1.5], most: 20,       // thrown or dropped: this, and this much more for every m/s it lands with
  stow: 8, door: 11, trap: 7, snap: 18, locker: 6, cart: 7, dance: 8,
  buy: 14,               // the elevator's shop, when there is one
  gap: 0.35,             // s between two footsteps they may hear
  off: 0.12,             // it goes to the place, give or take this share of how far it was
};

// How clever they are, by danger 1, 2, 3. A harder building has a higher quota and one of these, nothing else.
// mind: the six that think ahead (`mind` in goods.js).
export const WITS = {
  aired: [[14, 30], [11, 24], [8, 18]], // s the Rerun and Mister Jolly stay in there between visits
  hint: [30, 23, 16],          // s without contact before it gets an idea where you are
  off: [[5, 12], [4, 10], [3, 8]], // m: how wrong that idea is
  search: [24, 30, 38],        // s it looks round where it lost you
  knows: [0.6, 0.9, 1.3],      // s it still guesses right after losing sight of you
  places: [4, 5, 6],           // spots it looks at
  ahead: [6, 8, 11],           // m: how far on it looks, along the way you were running
  lockers: [0.3, 0.45, 0.6],   // chance that it checks a locker near where it lost you. The clever ones always do
  learns: [0.08, 0.15, 0.25],  // added to that each time you got away by hiding
  lies: [0.35, 0.5, 0.65],     // mind: chance that it only pretends to give up, and stands still round a corner
  wait: [8, 10, 14],           // s it stands there
  cuts: [0.5, 0.65, 0.8],      // mind: chance that it goes round by another door to where you were running
  guard: [0.15, 0.22, 0.3],    // mind: chance that its next walk is to the elevator or the cart, to wait there
  back: [0.3, 0.45, 0.6],      // chance that it comes back to the locker it just left
  snare: [12, 10, 8],          // s a trap holds it
  snareMind: 5,                // and the clever ones
};

// Shot down on its feet it is not beaten: it lies there as if it were. See `fake` in monsters.js.
export const FAKE = {
  lies: [7, 14],         // s, if somebody keeps looking at it
  sure: 3.5,             // s after it falls in which a trap still takes it at once. Later it wakes up in the trap, weak
  weak: 0.3,             // share of its strength it then has
  back: 0.7,             // share it gets up with
  fury: [11, 1.16],      // s it is angrier than before, and how much faster
};
// A caught one stays caught in the elevator. Anywhere else the can gives way.
export const CAN = { holds: 90, show: [45, 20, 10] };
// Between two things one of them says, s. news: seeing you, a locker, getting loose, getting up. dark: said to nobody, while it looks for you.
export const TALKS = { news: 2.2, chat: 9, dark: [28, 60] };

// Shooting is not a way out. On its feet a monster hardly feels it. Stuck in a trap, or staggering, it does.
export const TOUGH = {
  strength: 1.6,         // against their numbers in goods.js
  hide: 0.35,            // share of a bolt that gets through while it is on its feet
  relic: 0.65,           // the same for artifacts: rare, and worth finding
  pinned: 0.68, held: 2.6, // s a hit counts as "keeps": a sniper rifle needs that long between shots
           // a clever one tears at a trap this much slower while somebody keeps hitting it
  slowed: 0.88, slowedHeavy: 0.95, // share of its speed while bolts are hitting it
  heals: 6, rests: 4,    // strength a second, once nothing has hit it for so long
  breaks: 0.45,          // lost this share in one go: it backs off, heals, and comes back from somewhere else
};
