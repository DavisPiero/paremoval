// Things with a price: loot by place, shop goods, monsters.
import { RELICS } from './weapons.js';

// Loot: [id, name, weight, least value, most value]
const COMMON = [['clock', 'Mantel clock', 1, 30, 60], ['radio', 'Valve radio', 1, 30, 50], ['cash', 'Cash tin', 1, 40, 90]];
export const LOOT = {
  house: [['vase', 'Blue vase', 1, 40, 90], ['painting', 'Family portrait', 2, 70, 140], ['silver', 'Silverware', 1, 40, 70], ['tv', 'Television', 3, 110, 190], ['doll', 'Doll', 1, 50, 100], ...COMMON],
  hospital: [['scope', 'Microscope', 1, 60, 110], ['heart', 'Heart monitor', 3, 130, 210], ['organ', 'Organ jar', 1, 50, 100], ['pills', 'Pill crate', 2, 70, 130], ['skull', 'Teaching skull', 1, 40, 80], ...COMMON],
  construction: [['drill', 'Power drill', 1, 40, 90], ['copper', 'Copper coil', 2, 80, 140], ['safe', 'Site safe', 3, 140, 230], ['blueprint', 'Blueprints', 1, 30, 80], ['jack', 'Gold helmet', 1, 70, 130], ...COMMON],
  tunnel: [['crystal', 'Strange crystal', 1, 70, 140], ['valve', 'Brass valve', 2, 60, 110], ['lantern', 'Miner\'s lantern', 1, 40, 80], ['ore', 'Ore cart lump', 3, 130, 210], ['fossil', 'Fossil', 1, 50, 110], ...COMMON],
  graveyard: [['urn', 'Burial urn', 1, 50, 110], ['ring', 'Grave rings', 1, 60, 120], ['bust', 'Marble bust', 3, 130, 210], ['skull', 'Someone\'s skull', 1, 40, 80], ['candle', 'Candelabra', 2, 70, 130], ...COMMON],
};
export const GOODS = Object.fromEntries([
  ...Object.values(LOOT).flat(), ['medkit', 'First aid kit', 1, 0, 0], ['caught', 'Full trap', 3, 0, 0], ...Object.entries(RELICS).map(([id, r]) => [id, r.name, 1, 0, 0]),
].map(([id, name, weight]) => [id, { id, name, weight }]));

// stat: what the bar in the shop shows, at none, one, two... bought.
export const SHOP = {
  battery: { name: 'Bigger battery', what: 'The zapper fires for longer.', stat: 'Zapper charge', levels: [100, 150, 200, 250], price: 600, most: 3 },
  beam: { name: 'Stronger beam', what: 'Heavy things swing less and slow you down less.', stat: 'Beam strength', levels: [100, 122, 144, 166], price: 700, most: 3 },
  suit: { name: 'Thicker suit', what: 'More health for the whole crew.', stat: 'Health', levels: [100, 125, 150, 175], price: 500, most: 3 },
  boots: { name: 'Good boots', what: 'Everybody runs a little faster.', stat: 'Speed', levels: [100, 104, 108], price: 800, most: 2 },
  catalyst: { name: 'Spare trap', what: 'One more each, on every job.', stat: 'Traps each', levels: [3, 4, 5], price: 900, most: 2 },
  medkit: { name: 'First aid kit', what: 'Press H to patch yourself up. The crew shares them.', stat: 'Kits in the bag', levels: [0, 1, 2, 3, 4, 5], price: 80, most: 5, kit: true },
};
export const priceOf = (id, owned) => (SHOP[id].kit ? SHOP[id].price : Math.round((SHOP[id].price * (1 + 0.6 * owned)) / 10) * 10);
export const ownedOf = (view, id) => (SHOP[id].kit ? view.kits : view.up[id] || 0);

// What a monster is. Behaviour is in shared/sim/monsters.js, looks in client/src/scenes/monsters.js.
//   run is a full chase (you sprint at 6.6, slide at about 9). strength: how long to wear down.
export const MONSTERS = {
  lodger: { name: 'The Lodger', tip: 'The only one that reaches into lockers. If the door creaks, burst out.', walk: 1.9, run: 6.1, see: 16, hear: 1, hit: 22, tall: 2.3, strength: 100, value: 300, reaches: true },
  matron: { name: 'The Matron', tip: 'Her wounds do not heal. No first aid kit will bring that health back.', walk: 1.7, run: 6.4, see: 18, hear: 0.8, hit: 30, tall: 2.1, strength: 110, value: 380, wounds: true },
  foreman: { name: 'The Foreman', tip: 'Blind. Hears everything. Stand still or crouch.', walk: 2.1, run: 7.6, see: 0, hear: 1.7, hit: 32, tall: 2.4, strength: 140, value: 400, heavy: true },
  grub: { name: 'The Grub', tip: 'Hates your light. Never turn your back on it.', walk: 2.6, run: 7.2, see: 14, hear: 1.2, hit: 19, tall: 0.9, strength: 90, value: 250, shy: true },
  mourner: { name: 'The Mourner', tip: 'Slow, but it walks through walls.', walk: 1.3, run: 3.7, see: 22, hear: 1, hit: 25, tall: 2.2, strength: 100, value: 340, ghost: true },
};
export const MONSTER_IDS = Object.keys(MONSTERS);

// Your look. Numbers so they are cheap to send.
export const SUITS = [['Amber', 0xf0b01c], ['Mint', 0x5fd8bc], ['Rose', 0xe8587e], ['Cobalt', 0x5f86ea], ['Lime', 0x8cd840], ['Plum', 0x8a55b8], ['Rust', 0xb4522a], ['Slate', 0x868e96]];
export const HATS = ['Antenna', 'Hard hat', 'Traffic cone', 'Bucket', 'Miner\'s lamp', 'Propeller', 'Top hat', 'Crown'];
