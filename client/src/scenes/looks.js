// How each kind of box looks, and what changes from place to place and from room to room.
//   mat: material. color: paint. tint: how much of the room's colour it takes (0..1).
//   edge: worn pale edges, 0 = none. Structure has none, or wall joins would show.
//   own: true = the texture is shifted per box, so two crates never match.
//   dado: m, the lower half of a wall in darker gloss paint, up to here.
const own = true;

// Metres covered by one repeat of each material, and how it takes light. rough: on top of what
// the photograph says. metal: there only for real metal. bump: how deep. dull: throws back less.
export const SURFACES = {
  plaster: { metres: 2.8, rough: 1, bump: 1 }, peeling: { metres: 2.2, rough: 0.85, bump: 1.2 }, wallpaper: { metres: 2.2, rough: 1, bump: 1 }, stucco: { metres: 2.6, rough: 1, bump: 1.1 },
  panel: { metres: 1.7, rough: 0.8, bump: 1.2, dull: 0.8 }, brick: { metres: 1.9, rough: 1, bump: 1.3 }, oldbrick: { metres: 2.4, rough: 1, bump: 1.3 }, paintbrick: { metres: 2, rough: 0.75, bump: 1.2 }, mossbrick: { metres: 1.9, rough: 0.95, bump: 1.3, dull: 0.5 },
  tile: { metres: 1.9, rough: 0.8, bump: 1 }, checker: { metres: 2.4, rough: 0.75, bump: 1 }, lino: { metres: 2, rough: 0.7, bump: 1 }, ward: { metres: 1.7, rough: 0.7, bump: 0.9 },
  concrete: { metres: 3, rough: 1, bump: 1 }, garage: { metres: 3.2, rough: 0.85, bump: 1.1, wet: 0.35 }, boards: { metres: 2, rough: 0.9, bump: 1.1 }, parquet: { metres: 1.8, rough: 0.8, bump: 1 },
  wood: { metres: 1.2, rough: 0.9, bump: 1 }, paintwood: { metres: 1.4, rough: 0.9, bump: 1.1 },
  metal: { metres: 1.6, rough: 1.15, metal: 0.15, bump: 0.8 }, rust: { metres: 1.4, rough: 1, metal: 0.1, bump: 1 }, tread: { metres: 1.2, rough: 0.8, metal: 0.5, bump: 1.3 }, corrugated: { metres: 1.6, rough: 0.8, metal: 0.4, bump: 1.3 },
  fabric: { metres: 0.7, rough: 1, bump: 1 }, carpet: { metres: 1.6, rough: 1.1, bump: 1.2 }, leather: { metres: 0.9, rough: 0.85, bump: 1 },
  earth: { metres: 2.4, rough: 1, bump: 1.3 }, soil: { metres: 2.6, rough: 1, bump: 1.4 }, hedge: { metres: 1.1, rough: 1, bump: 1.6 },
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
  crate: { mat: 'wood', color: 0xc0b8ac, tint: 0.05, edge: 0.5, own },
  metal: { mat: 'metal', color: 0x93a09e, tint: 0.1, edge: 0.5, own },
  fabric: { mat: 'fabric', color: 0x9c5560, tint: 0.1, edge: 0.05, own },
  door: { mat: 'paintwood', color: 0xb8a898, tint: 0.2, edge: 0.6, own },
  // Things to climb: the palest, most worn edges in the building, so they read in the dark.
  ledge: { mat: 'wood', color: 0xe8dcc0, tint: 0.05, edge: 1, own },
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
};
export const FALLBACK = { mat: 'plaster', color: 0xa09c94, tint: 0.3, edge: 0.3, own };

// Finishes: every room gets one, and never the same as next door. [material, paint, more].
const white = 0xd8d4c8;
export const FINISHES = {
  house: [
    { wall: ['wallpaper', 0xb8c49c], floor: ['boards', 0xb8a498], ceiling: ['plaster', 0x98948a], skirting: ['wood', 0x8a5e44] },
    { wall: ['panel', 0xb8a08c], floor: ['carpet', 0xa03c40], ceiling: ['plaster', 0x8c8478], skirting: ['wood', 0x6a4430] },
    { wall: ['peeling', 0x8cb4ac, { dado: 1.1 }], floor: ['checker', 0xc8c0b0], ceiling: ['peeling', 0x9ca49a], skirting: ['paintwood', 0xc8c4b4] },
    { wall: ['wallpaper', 0xc89c78], floor: ['parquet', 0xb8a898], ceiling: ['plaster', 0x9a9284], skirting: ['wood', 0x8a5e44] },
    { wall: ['plaster', 0xccb888], floor: ['boards', 0x9c9088], ceiling: ['stucco', 0x948c80], skirting: ['paintwood', 0xa0987c] },
    { wall: ['wallpaper', 0x8c98b8], floor: ['carpet', 0x5c6484], ceiling: ['plaster', 0x8c8c90], skirting: ['paintwood', 0xc0c0bc] },
    { wall: ['ward', 0xc8d0c0], floor: ['tile', 0xa8aca4], ceiling: ['peeling', 0xa0a498], skirting: ['ward', 0x7c9088], only: ['small'] },
  ],
  hospital: [
    { wall: ['ward', 0xd0dcd0], floor: ['lino', 0xb0b8a4], ceiling: ['plaster', 0xa8aca4] },
    { wall: ['peeling', 0xa8c8b4, { dado: 1.35 }], floor: ['tile', 0xb0b4ac], ceiling: ['peeling', 0xa4a89c] },
    { wall: ['paintbrick', 0xbcccc4, { dado: 1.35 }], floor: ['checker', 0xc0c4bc], ceiling: ['plaster', 0x989c98] },
    { wall: ['peeling', 0xc8c49c, { dado: 1.35 }], floor: ['lino', 0xa49c88], ceiling: ['plaster', 0xa09c90] },
    { wall: ['ward', 0xb8ccd8], floor: ['tile', 0x9ca8ac], ceiling: ['peeling', 0x9ca4a8] },
  ],
  construction: [
    { wall: ['concrete', 0xb8b2a6], floor: ['garage', 0xa8a298], ceiling: ['wood', 0x8c7858] },
    { wall: ['brick', 0xc08870], floor: ['garage', 0xb0a898], ceiling: ['wood', 0x8c7858] },
    { wall: ['stucco', 0xbcb4a4], floor: ['boards', 0xa89880], ceiling: ['corrugated', 0x8c9090] },
    { wall: ['corrugated', 0x9ca4a4], floor: ['concrete', 0xa49e92], ceiling: ['corrugated', 0x8c8c88] },
  ],
  tunnel: [
    { wall: ['oldbrick', 0xb08a78], floor: ['earth', 0x8c7e6c], ceiling: ['oldbrick', 0x7c6c60] },
    { wall: ['soil', 0xa48464], floor: ['earth', 0x94806a], ceiling: ['soil', 0x74604c] },
    { wall: ['concrete', 0x98988c], floor: ['garage', 0x888880], ceiling: ['concrete', 0x747470] },
    { wall: ['mossbrick', 0xb0b8a0], floor: ['tread', 0x949088], ceiling: ['oldbrick', 0x706860] },
  ],
  graveyard: [
    { wall: ['hedge', 0x88a070], floor: ['earth', 0x8c9870], ceiling: ['stucco', 0x808480] },
    { wall: ['mossbrick', 0xc8d0b8], floor: ['earth', 0x8c8c70], ceiling: ['stucco', 0x808480] },
    { wall: ['oldbrick', 0x9c9088], floor: ['stucco', 0x808474], ceiling: ['concrete', 0x787c78] },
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
  hq: { ambient: 0.16, lamp: 24, fog: 0.008, tints: [2], wet: 0.5, fitting: 'dish', edging: [['conduit', 2.62, 0.05, 0.05], ['skirting', 0.05, 0.1, 0.02]], kinds: { skirting: { mat: 'concrete', color: 0x6c6c64, tint: 0, edge: 0.3 }, beam: { mat: 'rust', color: 0x7c9088, tint: 0, edge: 0.4, own }, line: { mat: 'garage', color: 0xf0b418, tint: 0, edge: 0 }, rug: { mat: 'carpet', color: 0x9c4438, tint: 0, edge: 0 }, wood: { mat: 'wood', color: 0x9c8468, tint: 0, edge: 0.5, own } } },
  van: { ambient: 1.0, lamp: 9, fog: 0.01, tints: [2], lampColors: [0xffc070], fitting: 'tube', kinds: { floor: { mat: 'tread', color: 0x8c8c88, tint: 0.1, edge: 0 }, wall: { mat: 'metal', color: 0xa8b0a4, tint: 0.2, edge: 0 }, ceiling: { mat: 'metal', color: 0x949a90, tint: 0.2, edge: 0 }, crate: { mat: 'wood', color: 0xb08a58, tint: 0.1, edge: 0.6, own } } },
  house: { ambient: 0.14, lamp: 15, fog: 0.04, tints: [0, 1, 2, 3, 4, 5], fitting: 'shade', edging: [SKIRT, ['skirting', -0.04, 0.08, 0.05]], kinds: {} },
  hospital: {
    ambient: 0.16, lamp: 19, fog: 0.035, tints: [0, 3, 5, 0], lampColors: [0xd9ffe8, 0xc4f0ff], wet: 0.6, fitting: 'tube', edging: [['skirting', 0.06, 0.12, 0.02], ['rail', 0.92, 0.1, 0.035]],
    kinds: { skirting: { mat: 'lino', color: 0x5c7068, tint: 0.1, edge: 0 }, rail: { mat: 'metal', color: 0x9cb0a4, tint: 0.1, edge: 0.5 }, trim: { mat: 'metal', color: 0x9aaaa0, tint: 0.2, edge: 0.4 }, door: { mat: 'metal', color: 0xa8c0b0, tint: 0.1, edge: 0.7, own } },
  },
  construction: {
    ambient: 0.35, lamp: 22, fog: 0.028, tints: [2, 5, 2, 1], lampColors: [0xffd07a, 0xfff0c0], sky: true, moon: 1.6, wet: 0.9, fitting: 'cage', edging: [['conduit', 2.3, 0.04, 0.04]],
    kinds: { trim: { mat: 'metal', color: 0xd0a040, tint: 0.05, edge: 0.6 } },
  },
  tunnel: {
    ambient: 0.1, lamp: 17, fog: 0.055, tints: [3, 0, 4, 2], lampColors: [0xff9a4a, 0xffc46b], wet: 1, fitting: 'cage', edging: [['conduit', 2.05, 0.06, 0.06], ['conduit', 1.93, 0.04, 0.04]],
    kinds: { conduit: { mat: 'rust', color: 0xa08c78, tint: 0, edge: 0.2 }, trim: { mat: 'concrete', color: 0x9a968c, tint: 0.2, edge: 0.4 } },
  },
  graveyard: {
    ambient: 0.9, lamp: 20, fog: 0.03, fogColor: 0x0b1418, tints: [5, 3, 5, 0], lampColors: [0xffb05a], sky: true, moon: 5, wet: 0.6, fitting: 'lantern',
    kinds: { trim: { mat: 'stucco', color: 0xb0b4a8, tint: 0.1, edge: 0.6 } },
  },
};
