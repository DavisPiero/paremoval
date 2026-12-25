// How each kind of box looks, and what changes from place to place.
//   mat: texture. color: paint. tint: how much of the room's colour it takes (0..1).
//   edge: worn pale edges, 0 = none. Structure has none, or wall joins would show.
//   own: true = the texture is shifted per box, so two crates never match.
const own = true;
export const KINDS = {
  floor: { mat: 'tile', color: 0x9a948c, tint: 0.5, edge: 0 },
  wall: { mat: 'plaster', color: 0xb4aea2, tint: 1, edge: 0 },
  ceiling: { mat: 'plaster', color: 0x6c6868, tint: 0.7, edge: 0 },
  trim: { mat: 'wood', color: 0x77685c, tint: 0.45, edge: 0.25 },
  wood: { mat: 'wood', color: 0xa87a52, tint: 0.15, edge: 0.45, own },
  crate: { mat: 'wood', color: 0xb8925a, tint: 0.1, edge: 0.6, own },
  metal: { mat: 'metal', color: 0x7f9290, tint: 0.2, edge: 0.5, own },
  fabric: { mat: 'fabric', color: 0x8d5560, tint: 0.2, edge: 0.15, own },
  door: { mat: 'wood', color: 0x9a6a48, tint: 0.3, edge: 0.7, own },
  // Things to climb: the palest, most worn edges in the building, so they read in the dark.
  ledge: { mat: 'wood', color: 0xc0a468, tint: 0.1, edge: 1, own },
  sheet: { mat: 'fabric', color: 0xc4ccc0, tint: 0.15, edge: 0.1, own },
  curtain: { mat: 'fabric', color: 0x7fa894, tint: 0.1, edge: 0.05, own },
  enamel: { mat: 'metal', color: 0xc6d0bc, tint: 0.15, edge: 0.6, own },
  pole: { mat: 'metal', color: 0xb0883a, tint: 0.05, edge: 0.7, own },
  concrete: { mat: 'concrete', color: 0xaaa69a, tint: 0.2, edge: 0.6, own },
  sack: { mat: 'fabric', color: 0xb0a284, tint: 0.1, edge: 0.1, own },
  hazard: { mat: 'metal', color: 0xd8a424, tint: 0, edge: 0.8, own },
  pipe: { mat: 'metal', color: 0x5f8a6a, tint: 0.15, edge: 0.5, own },
  stone: { mat: 'concrete', color: 0x9aa39a, tint: 0.15, edge: 0.7, own },
  earth: { mat: 'earth', color: 0x8a7050, tint: 0, edge: 0, own },
  bark: { mat: 'wood', color: 0x574a3c, tint: 0, edge: 0.1, own },
};
export const FALLBACK = { mat: 'plaster', color: 0x8c8880, tint: 0.3, edge: 0.4, own };

// tints: which room colours are used (see TINTS in building-scene.js). fog: how thick.
export const PLACES = {
  hq: { ambient: 2.3, lamp: 22, fog: 0.012, tints: [0, 2], kinds: { floor: { mat: 'concrete', color: 0x8c8f7c, tint: 0.3, edge: 0 }, wall: { mat: 'brick', color: 0xa9ad8c, tint: 0.6, edge: 0 } } },
  van: { ambient: 1.1, lamp: 7, fog: 0.01, tints: [2], lampColors: [0xffc070], kinds: { floor: { mat: 'metal', color: 0x4c5250, tint: 0.2, edge: 0 }, wall: { mat: 'metal', color: 0x8d9488, tint: 0.3, edge: 0 }, ceiling: { mat: 'metal', color: 0x747a70, tint: 0.3, edge: 0 }, crate: { mat: 'wood', color: 0x9a7648, tint: 0.1, edge: 0.6, own } } },
  house: { ambient: 0.2, lamp: 7, fog: 0.05, tints: [0, 1, 2, 3, 4, 5], kinds: {} },
  hospital: {
    ambient: 0.24, lamp: 9, fog: 0.045, tints: [0, 3, 5, 0], lampColors: [0xd9ffe8, 0xc4f0ff],
    kinds: { floor: { mat: 'tile', color: 0xb4beb0, tint: 0.35, edge: 0 }, wall: { mat: 'ward', color: 0xa0aa98, tint: 0.7, edge: 0 }, trim: { mat: 'metal', color: 0x8a9a90, tint: 0.3, edge: 0.3 }, door: { mat: 'metal', color: 0x9ab0a0, tint: 0.2, edge: 0.7, own } },
  },
  construction: {
    ambient: 0.75, lamp: 13, fog: 0.035, tints: [2, 5, 2, 1], lampColors: [0xffd07a, 0xfff0c0], sky: true,
    kinds: { floor: { mat: 'concrete', color: 0x9c968a, tint: 0.25, edge: 0 }, wall: { mat: 'concrete', color: 0xb0a898, tint: 0.55, edge: 0 }, ceiling: { mat: 'wood', color: 0x7a6a50, tint: 0.3, edge: 0 }, trim: { mat: 'metal', color: 0xb0883a, tint: 0.1, edge: 0.5 } },
  },
  tunnel: {
    ambient: 0.13, lamp: 8, fog: 0.07, tints: [3, 0, 4, 2], lampColors: [0xff9a4a, 0xffc46b],
    kinds: { floor: { mat: 'earth', color: 0x7c766a, tint: 0.3, edge: 0 }, wall: { mat: 'brick', color: 0x9a8a7a, tint: 0.7, edge: 0 }, ceiling: { mat: 'brick', color: 0x5c5650, tint: 0.5, edge: 0 }, trim: { mat: 'concrete', color: 0x8a867c, tint: 0.3, edge: 0.4 } },
  },
  graveyard: {
    ambient: 2.8, lamp: 12, fog: 0.035, fogColor: 0x0b1418, tints: [5, 3, 5, 0], lampColors: [0xffb05a], sky: true,
    kinds: { floor: { mat: 'earth', color: 0x6d7a50, tint: 0.35, edge: 0 }, wall: { mat: 'hedge', color: 0x6a8258, tint: 0.4, edge: 0 }, ceiling: { mat: 'concrete', color: 0x6c706c, tint: 0.5, edge: 0 }, trim: { mat: 'concrete', color: 0xa0a89c, tint: 0.2, edge: 0.6 } },
  },
};
