// Things with a price: loot by place, shop goods, monsters.
// Loot: [id, name, weight, least value, most value]
const COMMON = [['clock', 'Mantel clock', 1, 90, 180], ['radio', 'Valve radio', 1, 80, 160], ['cash', 'Cash tin', 1, 120, 260]];
export const LOOT = {
  house: [['vase', 'Blue vase', 1, 120, 260], ['painting', 'Family portrait', 2, 220, 420], ['silver', 'Silverware', 1, 110, 220], ['tv', 'Television', 3, 320, 560], ['doll', 'Doll', 1, 150, 300], ...COMMON],
  hospital: [['scope', 'Microscope', 1, 180, 340], ['heart', 'Heart monitor', 3, 380, 640], ['organ', 'Organ jar', 1, 160, 300], ['pills', 'Pill crate', 2, 200, 380], ['skull', 'Teaching skull', 1, 120, 240], ...COMMON],
  construction: [['drill', 'Power drill', 1, 120, 260], ['copper', 'Copper coil', 2, 240, 420], ['safe', 'Site safe', 3, 420, 700], ['blueprint', 'Blueprints', 1, 100, 240], ['jack', 'Gold helmet', 1, 200, 380], ...COMMON],
  tunnel: [['crystal', 'Strange crystal', 1, 220, 420], ['valve', 'Brass valve', 2, 180, 340], ['lantern', 'Miner\'s lantern', 1, 120, 240], ['ore', 'Ore cart lump', 3, 380, 640], ['fossil', 'Fossil', 1, 160, 320], ...COMMON],
  graveyard: [['urn', 'Burial urn', 1, 160, 320], ['ring', 'Grave rings', 1, 180, 360], ['bust', 'Marble bust', 3, 380, 640], ['skull', 'Someone\'s skull', 1, 110, 240], ['candle', 'Candelabra', 2, 220, 400], ...COMMON],
};
export const GOODS = Object.fromEntries([
  ...Object.values(LOOT).flat(), ['catalyst', 'Empty catalyst', 1, 0, 0], ['caught', 'Full catalyst', 3, 0, 0],
].map(([id, name, weight]) => [id, { id, name, weight }]));

export const SHOP = {
  battery: { name: 'Bigger battery', what: '+50% zapper charge', price: 600, most: 3 },
  pockets: { name: 'Deeper pockets', what: 'carry 1 more', price: 700, most: 3 },
  suit: { name: 'Thicker suit', what: '+25 health', price: 500, most: 3 },
  boots: { name: 'Good boots', what: '+4% speed', price: 800, most: 2 },
  catalyst: { name: 'Spare catalyst', what: '1 more in the van', price: 900, most: 2 },
};
export const priceOf = (id, owned) => Math.round((SHOP[id].price * (1 + 0.6 * owned)) / 10) * 10;

// What a monster is. Behaviour is in shared/sim/monsters.js, looks in client/src/scenes/monsters.js.
//   run is a full chase (you sprint at 6.6, slide at about 9). strength: how long to wear down.
export const MONSTERS = {
  lodger: { name: 'The Lodger', tip: 'Searches lockers. Break its sight first, then hide.', walk: 1.9, run: 6.1, see: 16, hear: 1, hit: 34, tall: 2.3, strength: 100, value: 2400, searches: true },
  matron: { name: 'The Matron', tip: 'Cannot move while your torch is on her.', walk: 1.7, run: 7.4, see: 18, hear: 0.8, hit: 45, tall: 2.1, strength: 110, value: 3000, statue: true },
  foreman: { name: 'The Foreman', tip: 'Blind. Hears everything. Stand still or crouch.', walk: 2.1, run: 7.6, see: 0, hear: 1.7, hit: 50, tall: 2.4, strength: 140, value: 3200, heavy: true },
  grub: { name: 'The Grub', tip: 'Hates your torch. Keep it lit.', walk: 2.6, run: 7.2, see: 14, hear: 1.2, hit: 28, tall: 0.9, strength: 90, value: 2200, shy: true },
  mourner: { name: 'The Mourner', tip: 'Slow, but walls do not stop it.', walk: 1.3, run: 3.7, see: 22, hear: 1, hit: 38, tall: 2.2, strength: 100, value: 2800, ghost: true },
};
export const MONSTER_IDS = Object.keys(MONSTERS);

// Your look. Numbers so they are cheap to send.
export const OUTFIT = {
  hat: ['Bare head', 'Hazmat helmet', 'Hard hat', 'Traffic cone', 'Bucket', 'Miner\'s lamp'],
  face: ['Bare', 'Respirator', 'Moustache'],
  hair: ['Comb-over', 'Bald', 'Mop', 'Mohawk'],
};
