// How each kind of box looks, and what changes from place to place and from room to room.
//   mat: material. color: paint. tint: how much of the room's colour it takes (0..1).
//   edge: worn pale edges, 0 = none. Structure has none, or wall joins would show.
//   own: true = the texture is shifted per box, so two crates never match.
//   dado: m, the lower half of a wall in darker gloss paint, up to here.
const own = true;

// Metres covered by one repeat of each material, and how it takes light. rough: on top of what
// the photograph says. metal: there only for real metal. bump: how deep. dull: throws back less.
export const SURFACES = {
  plaster: { metres: 2.8, free: true, rough: 1, bump: 1 }, peeling: { metres: 2.2, free: true, rough: 0.85, bump: 1.2 }, wallpaper: { metres: 2.2, rough: 1, bump: 1 }, stucco: { metres: 2.6, free: true, rough: 1, bump: 1.1 },
  panel: { metres: 1.7, rough: 0.8, bump: 1.2, dull: 0.8 }, brick: { metres: 1.9, rough: 1, bump: 1.3 }, oldbrick: { metres: 2.4, rough: 1, bump: 1.3 }, paintbrick: { metres: 2, rough: 0.75, bump: 1.2 }, mossbrick: { metres: 1.9, rough: 0.95, bump: 1.3, dull: 0.5 },
  tile: { metres: 1.9, rough: 0.8, bump: 1 }, checker: { metres: 2.4, rough: 0.75, bump: 1 }, lino: { metres: 2, rough: 0.7, bump: 1 }, ward: { metres: 1.7, rough: 0.7, bump: 0.9 },
  concrete: { metres: 3, free: true, rough: 1, bump: 1 }, garage: { metres: 3.2, free: true, rough: 0.85, bump: 1.1, wet: 0.35 }, boards: { metres: 2, rough: 0.9, bump: 1.1 }, parquet: { metres: 1.8, rough: 0.8, bump: 1 },
  wood: { metres: 1.2, rough: 0.9, bump: 1 }, paintwood: { metres: 1.4, rough: 0.9, bump: 1.1 },
  drawn: { metres: 1.2, rough: 1, bump: 0 },
  metal: { metres: 1.6, free: true, rough: 1.15, metal: 0.15, bump: 0.8 }, rust: { metres: 1.4, free: true, rough: 1, metal: 0.1, bump: 1 }, tread: { metres: 1.2, rough: 0.8, metal: 0.5, bump: 1.3 }, corrugated: { metres: 1.6, rough: 0.8, metal: 0.4, bump: 1.3 },
  fabric: { metres: 0.7, free: true, rough: 1, bump: 1 }, carpet: { metres: 1.6, free: true, rough: 1.1, bump: 1.2 }, leather: { metres: 0.9, free: true, rough: 0.85, bump: 1 },
  earth: { metres: 2.4, free: true, rough: 1, bump: 1.3 }, soil: { metres: 2.6, free: true, rough: 1, bump: 1.4 }, hedge: { metres: 1.1, free: true, rough: 1, bump: 1.6 },
};

export const KINDS = {
  floor: { mat: 'tile', color: 0xb8b2a8, tint: 0.4, edge: 0 },
  wall: { mat: 'plaster', color: 0xc4beb0, tint: 0.8, edge: 0 },
  ceiling: { mat: 'plaster', color: 0x8c8884, tint: 0.5, edge: 0 },
  trim: { mat: 'paintwood', color: 0xa89a88, tint: 0.3, edge: 0.3 },
  skirting: { mat: 'wood', color: 0x8a6e54, tint: 0.2, edge: 0.3 },
  rail: { mat: 'wood', color: 0x9a7a58, tint: 0.1, edge: 0.4 },
  conduit: { mat: 'metal', color: 0x8c9490, tint: 0.1, edge: 0.3 },
  wood: { mat: 'wood', color: 0xa09486, tint: 0.1, edge: 0.4, own },
  crate: { mat: 'wood', color: 0xa49c90, tint: 0.05, edge: 0.5, own },
  metal: { mat: 'metal', color: 0x93a09e, tint: 0.1, edge: 0.5, own },
  fabric: { mat: 'fabric', color: 0x9c5560, tint: 0.1, edge: 0.05, own },
  door: { mat: 'drawn', color: 0x9a6a48, tint: 0.3, edge: 0.7, own },
  // Things to climb: the palest, most worn edges in the building, so they read in the dark.
  ledge: { mat: 'wood', color: 0xd4ccb8, tint: 0.05, edge: 1, own },
  sheet: { mat: 'fabric', color: 0xd8dcd0, tint: 0.1, edge: 0.05, own },
  curtain: { mat: 'fabric', color: 0x86b8a0, tint: 0.1, edge: 0.05, own },
  enamel: { mat: 'metal', color: 0xd4dac8, tint: 0.1, edge: 0.6, own },
  pole: { mat: 'rust', color: 0xd09a48, tint: 0, edge: 0.6, own },
  concrete: { mat: 'concrete', color: 0xb8b4a8, tint: 0.15, edge: 0.5, own },
  sack: { mat: 'fabric', color: 0xc0b08c, tint: 0.05, edge: 0.05, own },
  hazard: { mat: 'metal', color: 0xe8b020, tint: 0, edge: 0.7, own },
  pipe: { mat: 'rust', color: 0x88b498, tint: 0.1, edge: 0.4, own },
  stone: { mat: 'stucco', color: 0xb0b8ae, tint: 0.1, edge: 0.6, own },
  earth: { mat: 'soil', color: 0x9a8060, tint: 0, edge: 0, own },
  bark: { mat: 'wood', color: 0x6a5a48, tint: 0, edge: 0.05, own },
  // Arcade, theatre, museum.
  game: { mat: 'paintwood', color: 0x8c3038, tint: 0.05, edge: 0.7, own }, game2: { mat: 'paintwood', color: 0x385c84, tint: 0.05, edge: 0.7, own }, game3: { mat: 'paintwood', color: 0x6c4c8c, tint: 0.05, edge: 0.7, own },
  marquee: { mat: 'metal', color: 0xe0a848, tint: 0, edge: 0.6, own }, cabinet: { mat: 'wood', color: 0x7c5a3c, tint: 0.05, edge: 0.6, own }, scenery: { mat: 'peeling', color: 0x5c747c, tint: 0, edge: 0.4, own },
  bone: { mat: 'stucco', color: 0x8a7652, tint: 0.05, edge: 0.7, own }, gilt: { mat: 'metal', color: 0xc8963c, tint: 0, edge: 0.8, own }, gilt2: { mat: 'paintwood', color: 0x2c6474, tint: 0, edge: 0.8, own },
  // Only drawn (dressing.js).
  beam: { mat: 'wood', color: 0x5c4634, tint: 0, edge: 0.3, own }, frame: { mat: 'wood', color: 0x7c5a30, tint: 0, edge: 0.8, own }, canvas: { mat: 'fabric', color: 0x3c342a, tint: 0, edge: 0, own }, face: { mat: 'plaster', color: 0x9c8c78, tint: 0, edge: 0, own },
  hole: { mat: 'concrete', color: 0x0a0908, tint: 0, edge: 0, own }, chalk: { mat: 'plaster', color: 0xf4f0e4, tint: 0, edge: 0 }, paper: { mat: 'plaster', color: 0xd8d0b8, tint: 0, edge: 0.3, own }, book: { mat: 'leather', color: 0x7c4038, tint: 0, edge: 0.6, own }, shoe: { mat: 'leather', color: 0x2c2420, tint: 0, edge: 0.4, own },
  band: { mat: 'plaster', color: 0x4c7c6c, tint: 0, edge: 0 }, band2: { mat: 'metal', color: 0x9ca49c, tint: 0, edge: 0 }, stud: { mat: 'wood', color: 0xb89868, tint: 0, edge: 0.3, own }, plastic: { mat: 'metal', color: 0xb4c4c8, tint: 0, edge: 0, own },
  vault: { mat: 'oldbrick', color: 0x6c5a50, tint: 0.1, edge: 0 }, rail2: { mat: 'rust', color: 0x8c7468, tint: 0, edge: 0.8 }, iron: { mat: 'metal', color: 0x2c3030, tint: 0, edge: 0.4 },
};
export const FALLBACK = { mat: 'plaster', color: 0xa09c94, tint: 0.3, edge: 0.3, own };

// Finishes: every room gets one, and never the same as next door. [material, paint, more].
const white = 0xd8d4c8;
export const FINISHES = {
  house: [ // nicotine, old wood, dull red
    { wall: ['wallpaper', 0xa89468], floor: ['boards', 0x94806c], ceiling: ['plaster', 0x8c8068], skirting: ['wood', 0x6a4430] },
    { wall: ['panel', 0x9c8068], floor: ['carpet', 0x7c3434], ceiling: ['stucco', 0x847864], skirting: ['wood', 0x5a3826] },
    { wall: ['wallpaper', 0x84594e], floor: ['parquet', 0x948070], ceiling: ['plaster', 0x8c7c68], skirting: ['wood', 0x5a3826] },
    { wall: ['wallpaper', 0x7c8468], floor: ['boards', 0x84766a], ceiling: ['peeling', 0x8c866c], skirting: ['wood', 0x6a4c34] },
    { wall: ['peeling', 0xb09c74], floor: ['checker', 0xa89c84], ceiling: ['peeling', 0x94886c], skirting: ['paintwood', 0x8c8064] },
  ],
  hospital: [ // bone white and sick green
    { wall: ['ward', 0xc8d4c4], floor: ['lino', 0x94a48c], ceiling: ['plaster', 0xacb0a4] },
    { wall: ['peeling', 0x9cbca4, { dado: 1.28 }], floor: ['tile', 0xa8b0a4], ceiling: ['plaster', 0xa4aca0] },
    { wall: ['paintbrick', 0xb8ccc0, { dado: 1.28 }], floor: ['checker', 0xb4bcb0], ceiling: ['plaster', 0x9ca49c] },
    { wall: ['ward', 0xa4c4b8], floor: ['tile', 0x94a09c], ceiling: ['peeling', 0x9ca4a0] },
  ],
  construction: [ // raw grey and dust
    { wall: ['concrete', 0xb4b0a8], floor: ['garage', 0xa4a098], ceiling: ['boards', 0x8c7c64] },
    { wall: ['stucco', 0xb4aea4], floor: ['concrete', 0xa09c94], ceiling: ['corrugated', 0x848c90] },
    { wall: ['corrugated', 0x94a0a8], floor: ['garage', 0x98948c], ceiling: ['corrugated', 0x808890] },
  ],
  tunnel: [ // soot and wet brick
    { wall: ['oldbrick', 0x74605a], floor: ['earth', 0x5c5048], ceiling: ['oldbrick', 0x4c4040] },
    { wall: ['mossbrick', 0x74746c], floor: ['garage', 0x5c5850], ceiling: ['oldbrick', 0x4c4440] },
    { wall: ['soil', 0x745844], floor: ['earth', 0x60503f], ceiling: ['soil', 0x50402f] },
  ],
  graveyard: [ // moss, stone, moonlight
    { wall: ['hedge', 0x587468], floor: ['earth', 0x6c7c74], ceiling: ['stucco', 0x707c80] },
    { wall: ['concrete', 0x8c9ca4], floor: ['earth', 0x707c70], ceiling: ['stucco', 0x707c80] },
    { wall: ['stucco', 0x8c989c], floor: ['stucco', 0x707c80], ceiling: ['concrete', 0x68747c] },
  ],
  arcade: [ // purple and rust, a carpet that hides everything
    { wall: ['stucco', 0x5a4a70], floor: ['carpet', 0x5a3e74], ceiling: ['plaster', 0x3c3844], skirting: ['wood', 0x3a2430] },
    { wall: ['paintbrick', 0x70505c, { dado: 1.28 }], floor: ['checker', 0xa08c98], ceiling: ['corrugated', 0x504c58], skirting: ['metal', 0x54484c] },
    { wall: ['panel', 0x7c5a4c], floor: ['carpet', 0x6a2c3c], ceiling: ['plaster', 0x443c44], skirting: ['wood', 0x3a2430] },
    { wall: ['stucco', 0x3c5c70], floor: ['lino', 0x70687c], ceiling: ['plaster', 0x3c4048], skirting: ['wood', 0x30303c] },
  ],
  theatre: [ // red velvet, old gold, dust
    { wall: ['wallpaper', 0x8c4038], floor: ['carpet', 0x70242c], ceiling: ['stucco', 0x74664c], skirting: ['wood', 0x4c2c1e] },
    { wall: ['panel', 0x7c5440], floor: ['parquet', 0x84644c], ceiling: ['plaster', 0x6c6050], skirting: ['wood', 0x4c2c1e] },
    { wall: ['brick', 0x70584e], floor: ['boards', 0x6c5c50], ceiling: ['boards', 0x4c4038], skirting: ['wood', 0x3c2820] },
    { wall: ['peeling', 0xa08c68], floor: ['boards', 0x80685a], ceiling: ['plaster', 0x7c7058], skirting: ['paintwood', 0x6c4438] },
  ],
  museum: [ // cold stone, dark green, brass
    { wall: ['stucco', 0x5c7466], floor: ['parquet', 0x846c58], ceiling: ['plaster', 0x9c9c90], skirting: ['wood', 0x4a3426] },
    { wall: ['stucco', 0xa8a490], floor: ['checker', 0xb0aca0], ceiling: ['stucco', 0x94948a], skirting: ['concrete', 0x8c8878] },
    { wall: ['plaster', 0x7c4c44], floor: ['parquet', 0x7c6450], ceiling: ['plaster', 0x949084], skirting: ['wood', 0x4a3426] },
    { wall: ['plaster', 0x54667c], floor: ['tile', 0x9c9c98], ceiling: ['plaster', 0x90949a], skirting: ['concrete', 0x84847c] },
  ],
  hq: [
    { only: ['garage'], wall: ['paintbrick', 0xccccc0, { dado: 1.45 }], floor: ['garage', 0xa8a69c], ceiling: ['corrugated', 0x8c9490] },
    { only: ['changing'], wall: ['ward', 0xb4ccc4], floor: ['checker', 0xc4c0b4], ceiling: ['plaster', 0xa8a89c] },
    { only: ['bay'], wall: ['concrete', 0xa8a49a], floor: ['garage', 0x908e88], ceiling: ['corrugated', 0x848c88] },
  ],
};

// tints: which room colours are used (see TINTS in building-scene.js). fog: how thick. wet: puddles.
// lamp: how strong, candela. fitting: what the lamps look like (fittings.js).
// edging: joinery along every wall, [kind, middle in m (below the ceiling if negative), height, depth].
const SKIRT = ['skirting', 0.07, 0.14, 0.022];
export const PLACES = {
  hq: { stain: 0x7c6c54, ambient: 0.1, lamp: 21, fog: 0.008, tints: [2], wet: 0.5, fitting: 'dish', edging: [['conduit', 2.62, 0.05, 0.05], ['skirting', 0.05, 0.1, 0.02]], kinds: { skirting: { mat: 'concrete', color: 0x6c6c64, tint: 0, edge: 0.3 }, beam: { mat: 'rust', color: 0x7c9088, tint: 0, edge: 0.4, own }, line: { mat: 'garage', color: 0xf0b418, tint: 0, edge: 0 }, rug: { mat: 'carpet', color: 0x9c4438, tint: 0, edge: 0 }, wood: { mat: 'wood', color: 0x9c8468, tint: 0, edge: 0.5, own } } },
  van: { ambient: 1.0, lamp: 9, fog: 0.01, tints: [2], lampColors: [0xffc070], fitting: 'tube', kinds: { floor: { mat: 'tread', color: 0x8c8c88, tint: 0.1, edge: 0 }, wall: { mat: 'metal', color: 0xa8b0a4, tint: 0.2, edge: 0 }, ceiling: { mat: 'metal', color: 0x949a90, tint: 0.2, edge: 0 }, crate: { mat: 'wood', color: 0xb08a58, tint: 0.1, edge: 0.6, own } } },
  house: { stain: 0x8c6c44, lampColors: [0xffa850, 0xffc070], fogColor: 0x050302, ambient: 0.05, lamp: 13, fog: 0.052, tints: [2, 4, 1], fitting: 'shade', edging: [SKIRT, ['skirting', -0.04, 0.08, 0.05]], kinds: {} },
  hospital: { stain: 0x8c8c5c, fogColor: 0x020504,
    ambient: 0.055, lamp: 17, fog: 0.045, tints: [0, 3, 5, 0], lampColors: [0xd9ffe8, 0xc4f0ff], wet: 0.6, fitting: 'tube', edging: [['skirting', 0.06, 0.12, 0.02], ['rail', 0.92, 0.1, 0.035]],
    kinds: { skirting: { mat: 'lino', color: 0x5c7068, tint: 0.1, edge: 0 }, rail: { mat: 'metal', color: 0x9cb0a4, tint: 0.1, edge: 0.5 }, trim: { mat: 'metal', color: 0x9aaaa0, tint: 0.2, edge: 0.4 }, door: { mat: 'drawn', color: 0x8aa294, tint: 0.2, edge: 0.7, own } },
  },
  construction: { stain: 0x7c746c, fogColor: 0x06080c,
    ambient: 0.1, lamp: 26, fog: 0.034, tints: [5, 2], lampColors: [0xffd07a, 0xfff0c0], sky: true, moon: 1, wet: 0.9, fitting: 'cage', edging: [['conduit', 2.3, 0.04, 0.04]],
    kinds: { trim: { mat: 'metal', color: 0xd0a040, tint: 0.05, edge: 0.6 } },
  },
  tunnel: { stain: 0x4c5444, fogColor: 0x010101,
    ambient: 0.03, lamp: 13, fog: 0.075, tints: [4, 2, 3], lampColors: [0xff8a38, 0xffa850], wet: 1, fitting: 'cage', edging: [['conduit', 2.05, 0.06, 0.06], ['conduit', 1.93, 0.04, 0.04]],
    kinds: { conduit: { mat: 'rust', color: 0xa08c78, tint: 0, edge: 0.2 }, trim: { mat: 'concrete', color: 0x68645c, tint: 0.2, edge: 0.4 } },
  },
  arcade: { stain: 0x6c5468, fogColor: 0x050208,
    ambient: 0.06, lamp: 13, fog: 0.046, tints: [1, 4, 5, 3], lampColors: [0xff6ab0, 0x70b8ff, 0xffa85c, 0xc080ff], fitting: 'tube', edging: [SKIRT, ['conduit', -0.12, 0.05, 0.05]],
    kinds: { ledge: { mat: 'wood', color: 0xd0b8c0, tint: 0.05, edge: 1, own }, curtain: { mat: 'fabric', color: 0x8c2c44, tint: 0.05, edge: 0.05, own }, trim: { mat: 'metal', color: 0x74687c, tint: 0.1, edge: 0.5 }, door: { mat: 'drawn', color: 0x8c5a44, tint: 0.2, edge: 0.7, own } },
  },
  theatre: { stain: 0x74503c, fogColor: 0x050202,
    ambient: 0.045, lamp: 14, fog: 0.048, tints: [4, 2, 4, 1], lampColors: [0xffb060, 0xff9a50], fitting: 'shade', edging: [SKIRT, ['frame', 1.02, 0.05, 0.035], ['skirting', -0.05, 0.1, 0.06]],
    kinds: { curtain: { mat: 'fabric', color: 0x8c2028, tint: 0.05, edge: 0.05, own }, fabric: { mat: 'fabric', color: 0x742430, tint: 0.05, edge: 0.1, own }, trim: { mat: 'wood', color: 0x6c3c28, tint: 0.1, edge: 0.6 }, door: { mat: 'drawn', color: 0x84483a, tint: 0.2, edge: 0.7, own } },
  },
  museum: { stain: 0x6c7464, fogColor: 0x020405,
    ambient: 0.055, lamp: 17, fog: 0.04, tints: [5, 3, 2], lampColors: [0xffe0b0, 0xe8f0ff], fitting: 'dish', edging: [['skirting', 0.1, 0.2, 0.025], ['skirting', -0.06, 0.12, 0.07]],
    kinds: { trim: { mat: 'stucco', color: 0xb0ac9c, tint: 0.1, edge: 0.6 }, stone: { mat: 'stucco', color: 0xc4c4b8, tint: 0.05, edge: 0.7, own }, cabinet: { mat: 'wood', color: 0x5c4030, tint: 0.05, edge: 0.6, own } },
  },
  graveyard: { stain: 0x586c50,
    ambient: 0.34, lamp: 16, fog: 0.05, fogColor: 0x0c161c, tints: [5, 3], lampColors: [0xffb05a], sky: true, moon: 2.6, wet: 0.6, fitting: 'lantern',
    kinds: { trim: { mat: 'stucco', color: 0xb0b4a8, tint: 0.1, edge: 0.6 } },
  },
};
