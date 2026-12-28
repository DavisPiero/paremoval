// Things with a price: loot by place, shop goods, monsters.
import { ERRANDS } from './errands.js';
import { RELICS } from './weapons.js';

// Loot: [id, name, weight, least value, most value]
const COMMON = [['clock', 'Mantel clock', 1, 30, 60], ['radio', 'Valve radio', 1, 30, 50], ['cash', 'Cash tin', 1, 40, 90]];
export const LOOT = {
  house: [['vase', 'Blue vase', 1, 40, 90], ['painting', 'Family portrait', 2, 70, 140], ['silver', 'Silverware', 1, 40, 70], ['tv', 'Television', 3, 110, 190], ['doll', 'Doll', 1, 50, 100], ...COMMON],
  hospital: [['scope', 'Microscope', 1, 60, 110], ['heart', 'Heart monitor', 3, 130, 210], ['organ', 'Organ jar', 1, 50, 100], ['pills', 'Pill crate', 2, 70, 130], ['skull', 'Teaching skull', 1, 40, 80], ...COMMON],
  construction: [['drill', 'Power drill', 1, 40, 90], ['copper', 'Copper coil', 2, 80, 140], ['safe', 'Site safe', 3, 140, 230], ['blueprint', 'Blueprints', 1, 30, 80], ['jack', 'Gold helmet', 1, 70, 130], ...COMMON],
  tunnel: [['crystal', 'Strange crystal', 1, 70, 140], ['valve', 'Brass valve', 2, 60, 110], ['lantern', 'Miner\'s lantern', 1, 40, 80], ['ore', 'Ore cart lump', 3, 130, 210], ['fossil', 'Fossil', 1, 50, 110], ...COMMON],
  arcade: [['plush', 'Prize bear', 1, 30, 80], ['tokens', 'Token bucket', 2, 80, 140], ['trophy', 'High score cup', 1, 60, 120], ['machine', 'Claw machine head', 3, 140, 220], ['records', 'Jukebox records', 1, 40, 90], ...COMMON],
  theatre: [['mask2', 'Stage mask', 1, 50, 110], ['costume', 'Star\'s costume', 2, 70, 130], ['reel', 'Film reel', 1, 50, 100], ['camera', 'Studio camera', 3, 140, 220], ['opera', 'Opera glasses', 1, 40, 90], ...COMMON],
  museum: [['tooth', 'Dinosaur tooth', 1, 60, 120], ['amber', 'Bug in amber', 1, 70, 130], ['vase2', 'Greek vase', 2, 80, 150], ['egg', 'Fossil egg', 3, 150, 240], ['coin', 'Tray of coins', 1, 50, 110], ...COMMON],
  graveyard: [['urn', 'Burial urn', 1, 50, 110], ['ring', 'Grave rings', 1, 60, 120], ['bust', 'Marble bust', 3, 130, 210], ['skull', 'Someone\'s skull', 1, 40, 80], ['candle', 'Candelabra', 2, 70, 130], ...COMMON],
  fair: [['goldfish', 'Goldfish in a bag', 1, 40, 90], ['pony', 'Carousel horse', 3, 150, 240], ['organ2', 'Barrel organ', 2, 90, 160], ['hammer', 'Strongman\'s bell', 1, 60, 120], ['jackinbox', 'Jack in the box', 1, 60, 130], ...COMMON],
  snow: [['core', 'Ice core', 2, 80, 150], ['frozenfish', 'Something frozen', 3, 150, 240], ['sextant', 'Explorer\'s sextant', 1, 60, 120], ['beacon', 'Rescue beacon', 1, 50, 110], ['whisky', 'Hundred year old whisky', 1, 70, 130], ...COMMON],
  ship: [['orb', 'Star map', 1, 80, 150], ['spacesuit', 'Old helmet', 1, 60, 120], ['cell', 'Power cell', 2, 90, 160], ['alienegg', 'Warm egg', 3, 160, 260], ['idol', 'Tiny visitor', 1, 60, 130], ...COMMON],
  underworld: [['contract', 'Signed soul', 1, 70, 140], ['goblet', 'Bone goblet', 1, 60, 120], ['tome', 'Book that breathes', 2, 90, 160], ['demonskull', 'Horned skull', 3, 160, 260], ['key', 'Key to downstairs', 1, 50, 110], ...COMMON],
};
export const GOODS = Object.fromEntries([
  ...Object.values(LOOT).flat(), ['medkit', 'First aid kit', 1, 0, 0], ['caught', 'Full trap', 3, 0, 0], ['beetle', 'Giant beetle bones', 1, 0, 0], ['cinder', 'Horned cinder', 2, 0, 0], ...Object.entries(RELICS).map(([id, r]) => [id, r.name, 1, 0, 0]), ...Object.entries(ERRANDS).map(([id, e]) => [id, e.name, 1, 0, 0]),
].map(([id, name, weight]) => [id, { id, name, weight }]));

// kit: used up, and the crew shares them; the name of the count in the view. stat: what the bar in the shop shows, at none, one, two... bought.
export const SHOP = {
  battery: { name: 'Bigger battery', what: 'Every gun fires for longer.', stat: 'Battery', levels: [100, 150, 200, 250], price: 600, most: 3 },
  beam: { name: 'Stronger beam', what: 'Heavy things swing less and slow you down less.', stat: 'Beam strength', levels: [100, 122, 144, 166], price: 700, most: 3 },
  suit: { name: 'Thicker suit', what: 'More health for the whole crew.', stat: 'Health', levels: [100, 125, 150, 175], price: 500, most: 3 },
  boots: { name: 'Good boots', what: 'Everybody runs a little faster.', stat: 'Speed', levels: [100, 104, 108], price: 800, most: 2 },
  catalyst: { name: 'Spare trap', what: 'One more each, on every job.', stat: 'Traps each', levels: [3, 4, 5], price: 900, most: 2 },
  medkit: { name: 'First aid kit', what: 'Press H to patch yourself up. The crew shares them.', stat: 'Kits in the bag', levels: [0, 1, 2, 3, 4, 5], price: 80, most: 5, kit: 'kits' },
  mine: { name: 'Landmine', what: 'G lays one, X sets off all of yours. Throws a monster and hurts it badly. You too. The whole building hears it.', stat: 'Mines in the bag', levels: [0, 1, 2, 3, 4, 5, 6], price: 160, most: 6, kit: 'mines' },
};
export const priceOf = (id, owned) => (SHOP[id].kit ? SHOP[id].price : Math.round((SHOP[id].price * (1 + 0.6 * owned)) / 10) * 10);
export const ownedOf = (view, id) => (SHOP[id].kit ? view[SHOP[id].kit] : view.up[id] || 0);

// What a monster is. Behaviour is in shared/sim/monsters.js, looks in client/src/scenes/monsters.js.
//   run is a full chase (you sprint at 6.6, slide at about 9). strength: how long to wear down.
export const MONSTERS = {
  lodger: { name: 'El Sibone', tip: 'Hums. Loud means far. Faint means run. He always knows who is in a locker: when he speaks, burst out.', mind: true, walk: 1.9, run: 6.1, see: 16, hear: 1, hit: 22, tall: 2.3, strength: 100, value: 530, reaches: true },
  matron: { name: 'The Matron', tip: 'Her wounds do not heal. No first aid kit will bring that health back.', mind: true, walk: 1.7, run: 6.4, see: 18, hear: 0.8, hit: 30, tall: 2.1, strength: 110, value: 670, wounds: true },
  nun: { name: 'The Sister', tip: 'Under the veil she can barely see. Once it is off, she does not lose you.', walk: 1.6, run: 6.2, see: 7, bareSee: 24, keeps: 3.2, hear: 1.3, hit: 28, tall: 2.1, strength: 110, value: 700 },
  foghorn: { name: 'Foghorn', tip: 'Deaf, but he sees a long way. When the siren goes, be somewhere else.', walk: 2.1, run: 7.3, see: 24, hear: 0, hit: 32, tall: 2.45, strength: 140, value: 740, heavy: true, loud: true },
  grub: { name: 'The Grub', tip: 'Hates your light. Crawls through every hole you do.', walk: 2.6, run: 7.2, see: 14, hear: 1.2, hit: 19, tall: 0.78, strength: 90, value: 440, shy: true },
  mascot: { name: 'Uncle Barnaby', tip: 'He only moves when nobody looks at him. He does not like being stared at for long.', mind: true, walk: 2.2, run: 8, see: 18, hear: 1, hit: 34, tall: 2.35, strength: 130, value: 810, still: true },
  rerun: { name: 'The Rerun', tip: 'She comes out of the televisions. When one starts to hiss, get away from it.', walk: 2, run: 5.7, see: 15, hear: 1, hit: 28, tall: 1.8, strength: 100, value: 760, airs: true },
  exhibit: { name: 'The Exhibit', tip: 'Charges in a straight line and turns badly. Step aside and let it hit the wall.', mind: true, walk: 2, run: 5, see: 17, hear: 0.9, hit: 34, tall: 2, strength: 130, value: 840, charges: true },
  dweller: { name: 'The Tunnel Dweller', tip: 'Two red lights in the dark. Do not look at them for long: that is what brings it.', walk: 1.9, run: 6.3, see: 7, hear: 0.6, hit: 26, tall: 1.5, strength: 105, value: 630, stared: true },
  wendigo: { name: 'The Withered Wendigo', tip: 'It smells blood. The more hurt you are, the further it finds you and the faster it runs.', walk: 1.9, run: 5.5, see: 19, hear: 0.9, hit: 28, tall: 2.5, strength: 135, value: 790, smells: true },
  clown: { name: 'Mister Jolly', tip: 'He waits inside the lockers. When one of them plays a tune, get away from it.', mind: true, walk: 2, run: 5.9, see: 16, hear: 1, hit: 30, tall: 2.05, strength: 115, value: 810, airs: 'lockers' },
  yeti: { name: 'The Yeti', tip: 'It follows your footprints. Climb onto something and walk there: the trail stops.', walk: 2.1, run: 6.2, see: 17, hear: 0.9, hit: 34, tall: 2.45, strength: 145, value: 840, heavy: true, tracks: true },
  stowaway: { name: 'The Stowaway', tip: 'It is blind, and it hears everything. Crouch, keep still, and let it pass.', walk: 2.4, run: 6.9, see: 0, hear: 1.7, hit: 30, tall: 1.6, strength: 120, value: 860 },
  landlord: { name: 'The Landlord', tip: 'It is all his. The more there is in your cart, the faster he comes to collect.', mind: true, walk: 1.9, run: 5.3, see: 19, hear: 1, hit: 32, tall: 2.5, strength: 140, value: 920, greedy: true },
};
export const MONSTER_IDS = Object.keys(MONSTERS);

// Your look. Numbers so they are cheap to send.
export const SUITS = [['Amber', 0xf0b01c], ['Mint', 0x5fd8bc], ['Rose', 0xe8587e], ['Cobalt', 0x5f86ea], ['Lime', 0x8cd840], ['Plum', 0x8a55b8], ['Rust', 0xb4522a], ['Slate', 0x868e96]];
// Hats. unlock: what you must have done, once, on any job: `site`, bring the quota home from that kind of place;
// `quests`, finish that many. Without it, it is everybody's. What you have earned is kept in your browser
// (client/src/core/unlocks.js). New ones go at the end: a saved outfit holds the number.
export const HATS = [
  { name: 'Antenna' }, { name: 'Hard hat' }, { name: 'Traffic cone' }, { name: 'Bucket' }, { name: 'Miner\'s lamp' }, { name: 'Propeller' }, { name: 'Top hat' }, { name: 'Crown' },
  { name: 'Beanie' }, { name: 'Fedora' }, { name: 'Party hat' }, { name: 'Plunger' },
  { name: 'Nurse\'s cap', unlock: { site: 'hospital' } }, { name: 'Beacon', unlock: { site: 'construction' } }, { name: 'Popcorn', unlock: { site: 'theatre' } }, { name: 'Viking', unlock: { site: 'museum' } },
  { name: 'Witch\'s hat', unlock: { site: 'graveyard' } }, { name: 'Fur hat', unlock: { site: 'snow' } }, { name: 'Halo', unlock: { site: 'underworld' } },
  { name: 'Rubber duck', unlock: { quests: 1 } }, { name: 'Lampshade', unlock: { quests: 3 } }, { name: 'Pet ghost', unlock: { quests: 6 } },
];
