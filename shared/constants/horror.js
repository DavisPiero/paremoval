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
  uneasy: 0.22, tension: 0.31,
  stay: { calm: [15, 45], uneasy: [15, 45], tension: [30, 80], danger: [4, 4], relief: [15, 35] }, // at least this long, somewhere in between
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
  every: { calm: [45, 130], uneasy: [28, 85], tension: [16, 50] },
  long: 0.2,             // chance of a gap twice as long
  after: [25, 60],       // left alone after a real chase
  afterBig: [80, 170],   // and after something big
  again: 5,              // the last so many tricks are not repeated
  hush: [5.5, 13],       // how long a silence lasts
  nothing: 0.6,          // chance that a silence ends in nothing at all
  face: 0.3,             // chance that it ends with one of them behind you...
  faces: 0.55,           // ...if this building has that in store: chance of one, never two
  waits: 9,              // it stands there, waiting for you to turn round
  scare: 0.75,           // you see it for this long
  feint: 0.24,           // chance that a chase is only for show
};

// One that has seen you and does not come. Yet.
export const WATCH = {
  far: [9, 24],          // it stands this far off
  looked: [0.35, 1.5],   // you see it for about this long before it steps out of sight
  long: 22,              // and it goes by itself after this
  near: 6.5,             // come closer than this and it does not wait any longer
  // When one notices you first, by your mood: chance that it only comes closer to look, and that it comes for you after that.
  // So a chase mostly comes at the end of something, not out of nowhere. Running, shooting or coming near always brings it.
  test: { calm: 1, uneasy: 0.85, tension: 0.25, danger: 0, relief: 1 },
  comes: { calm: 0.08, uneasy: 0.25, tension: 0.75, danger: 1, relief: 0 },
  leaves: { calm: 1, uneasy: 0.7, tension: 0.25, danger: 0, relief: 1 }, // one that crept up behind you is gone again when you turn round
  blunder: 3.2,          // m: walk into it and it comes, whatever the mood
  deaf: 0.55,            // share of what they hear before anything has built up
  testGap: 9,            // s before it is weighed again, if it was not going to look
  stare: [4, 9],         // how long it looks
  lets: 0.5,             // chance that after a hit it leaves you lying there and goes. It could have finished it
};

// How clever they are, by danger 1, 2, 3. A harder building has a higher quota and one of these, nothing else.
export const WITS = {
  aired: [[35, 80], [28, 65], [20, 50]], // s the Rerun and Mister Jolly stay away between visits
  hint: [70, 55, 40],          // s without contact before it gets an idea where you are
  off: [[6, 13], [5, 11], [3, 8]], // m: how wrong that idea is
  search: [20, 28, 38],        // s it looks round where it lost you
  knows: [0.6, 0.9, 1.3],      // s it still guesses right after losing sight of you
  places: [3, 4, 5],           // spots it looks at
  ahead: [6, 8, 11],           // m: how far on it looks, along the way you were running
  lockers: [0.25, 0.4, 0.6],   // chance that it checks a locker near where it lost you
  learns: [0.08, 0.15, 0.25],  // added to that each time you got away by hiding
  lies: [0, 0.35, 0.6],        // chance that it only pretends to give up, and stands still round a corner
  wait: [0, 9, 14],            // s it stands there
  back: [0.15, 0.35, 0.6],     // chance that it comes back to the locker it just left
  snare: [22, 18, 14],         // s a trap holds it
};

// Shooting is not a way out. On its feet a monster hardly feels it. Stuck in a trap, or staggering, it does.
export const TOUGH = {
  strength: 1.6,         // against their numbers in goods.js
  hide: 0.35,            // share of a bolt that gets through while it is on its feet
  relic: 0.65,           // the same for artifacts: rare, and worth finding
  slowed: 0.88, slowedHeavy: 0.95, // share of its speed while bolts are hitting it
  heals: 6, rests: 4,    // strength a second, once nothing has hit it for so long
  breaks: 0.45,          // lost this share in one go: it backs off, heals, and comes back from somewhere else
};
