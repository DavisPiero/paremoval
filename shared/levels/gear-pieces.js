// Things you use that belong to one kind of place, as furniture: same rules as furniture.js, plus
//   gear   [[kind, u, y, v, more]]      something for shared/sim/places.js, facing the front
//   pit    [kind, u0, u1, v0, v1]       a hole in the floor
const piece = (w, d, boxes, more) => ({ w, d, access: ['front'], hides: [], climbs: [], boxes, ...more });

export const GEAR_PIECES = {
  drip() { return piece(0.6, 0.6, [['metal', -0.24, 0.24, 0, 0.07, -0.24, 0.24], ['metal', -0.02, 0.02, 0.07, 1.95, -0.02, 0.02], ['metal', -0.18, 0.18, 1.9, 1.95, -0.05, -0.02]], { gear: [['drip', 0, 1.7, 0]] }); },
  bugCase() { return piece(1.3, 0.62, [['cabinet', -0.6, 0.6, 0, 0.85, -0.3, 0.3], ['hidden', -0.6, 0.6, 0.85, 1.25, -0.3, 0.3]], { gear: [['bugs', 0, 0.85, 0]] }); },
  // Desk, monitors, and the stool you sit on (its seat is 0.95 m from the glass).
  camDesk() { return piece(2.3, 1.6, [['metal', -1.15, -1.07, 0, 0.74, -0.8, 0.07], ['metal', 1.07, 1.15, 0, 0.74, -0.8, 0.07], ['wood', -1.15, 1.15, 0.74, 0.8, -0.8, 0.14], ['iron', -1.1, 1.1, 0.8, 1.9, -0.8, -0.45], ['metal', -0.05, 0.05, 0, 0.42, 0.47, 0.57], ['fabric', -0.2, 0.2, 0.42, 0.48, 0.32, 0.72]], { gear: [['cams', 0, 1.3, -0.43]] }); },
  // The prize vault. Its door is not a box: the simulation hangs it (sim.js), and it opens for the code.
  vault() { return piece(1.9, 1.05, [['iron', -0.95, -0.78, 0, 2.05, -0.52, 0.5], ['iron', 0.78, 0.95, 0, 2.05, -0.52, 0.5], ['iron', -0.78, 0.78, 0, 2.05, -0.52, -0.44], ['iron', -0.78, 0.78, 1.93, 2.05, -0.44, 0.5], ['iron', -0.78, 0.78, 0, 0.1, -0.44, 0.5], ['metal', -0.78, 0.78, 0.95, 1, -0.44, 0.2]], { gear: [['vault', 0, 0, 0.44]] }); },
  fuseBox() { return piece(0.9, 0.36, [['metal', -0.4, 0.4, 0.75, 1.7, -0.18, 0.1], ['pipe', -0.06, 0.06, 1.7, 2.3, -0.14, -0.02], ['hazard', -0.4, 0.4, 0, 0.12, -0.18, 0.1]], { gear: [['fuse', 0, 1.2, 0.12]] }); },
  vent() { return piece(1.3, 0.34, [['iron', -0.62, -0.5, 0, 0.98, -0.17, 0.05], ['iron', 0.5, 0.62, 0, 0.98, -0.17, 0.05], ['iron', -0.62, 0.62, 0.98, 1.1, -0.17, 0.05]], { gear: [['vent', 0, 0.5, -0.02]] }); },
  sledRack() { return piece(1.5, 0.6, [['pole', -0.66, -0.58, 0, 1.1, -0.28, -0.2], ['pole', 0.58, 0.66, 0, 1.1, -0.28, -0.2]], { gear: [['sled', 0, 0, 0.02]] }); },
  snowPile() { return piece(1.5, 1.2, [['snow', -0.42, 0.42, 0, 0.24, -0.34, 0.27], ['snow', -0.2, 0.2, 0.24, 0.42, -0.16, 0.1]], { gear: [['pile', 0, 0.46, -0.06]] }); },
  lava(rng) { const w = 2.2 + rng() * 1.6, d = 1.8 + rng() * 0.6; return { w, d, access: [], hides: [], climbs: [], boxes: [], pit: ['lava', -w / 2 + 0.05, w / 2 - 0.05, -d / 2 + 0.05, d / 2 - 0.05] }; },
};

export const GEAR_THEMES = {
  aSecurity: [['camDesk', 'wall', 1, 1], ['lockers', 'wall', 0, 1], ['bench', 'wall', 0, 1], ['crate', 'wall', 0, 1]],
  // What stands along the walls of the key rooms (key-rooms.js).
  kHouse: [['bookcase', 'wall', 1, 3], ['sideboard', 'wall', 1, 2], ['sofa', 'wall', 0, 1], ['lockers', 'wall', 0, 1]],
  kHospital: [['cabinet', 'wall', 1, 3], ['sink', 'wall', 0, 1], ['gurney', 'wall', 0, 1]],
  kConstruction: [['cement', 'wall', 1, 2], ['drum', 'wall', 0, 2], ['barrier', 'wall', 0, 1]],
  kTunnel: [['bench', 'wall', 2, 4], ['drum', 'wall', 0, 1], ['lockers', 'wall', 0, 1]],
  kArcade: [['bench', 'wall', 1, 2], ['claw', 'wall', 0, 2], ['statueMascot', 'wall', 1, 1], ['photoBooth', 'wall', 0, 1]],
  kTheatre: [['tvSet', 'wall', 1, 1], ['bench', 'wall', 0, 2], ['lockers', 'wall', 0, 1], ['costumes', 'wall', 0, 1]],
  kMuseum: [['showcase', 'wall', 1, 3], ['bench', 'wall', 1, 2], ['tableCase', 'wall', 0, 1]],
  kGraveyard: [['statue', 'wall', 1, 2], ['tableTomb', 'wall', 0, 2], ['coffins', 'wall', 0, 1]],
  kFair: [['ticketBooth', 'wall', 1, 1], ['popcorn', 'wall', 0, 1], ['hay', 'wall', 0, 2]],
  kSnow: [['icicles', 'wall', 1, 2], ['iceShelf', 'wall', 0, 1], ['frozen', 'wall', 0, 1]],
  kShip: [['console', 'wall', 1, 2], ['pods', 'wall', 0, 1], ['pipeRun', 'wall', 0, 2]],
  kUnderworld: [['stalagmite', 'wall', 2, 4], ['boneHeap', 'wall', 1, 2], ['maiden', 'wall', 1, 1], ['brazier', 'wall', 1, 2]],
};
