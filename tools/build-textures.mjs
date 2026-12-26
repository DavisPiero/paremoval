// Fetches the photographed materials (Poly Haven, CC0) and packs them small, three pictures each:
//   client/public/textures/<name>-c.webp  colour    -n.webp  bumps    -r.webp  shade, roughness, metal
//   node tools/build-textures.mjs [name ...]      Needs ffmpeg and cwebp. Downloads stay in .cache/textures.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

// name: [Poly Haven id, how much of its own colour it keeps, brightness it is levelled to (0 to 255)]
const MATERIALS = {
  plaster: ['worn_plaster_wall', 0.35, 150], peeling: ['peeling_painted_wall', 0.15, 150], wallpaper: ['decrepit_wallpaper', 0.5, 140], stucco: ['rough_plaster_brick_04', 0.4, 140],
  panel: ['wooden_panels', 0.8, 110], brick: ['factory_brick', 0.8, 125], oldbrick: ['castle_brick_broken_06', 0.7, 120], paintbrick: ['painted_worn_brick', 0.15, 160], mossbrick: ['mossy_brick', 0.9, 105],
  tile: ['worn_tile_floor', 0.6, 130], checker: ['checkered_pavement_tiles', 0.6, 130], lino: ['old_linoleum_flooring_01', 0.45, 140], ward: ['long_white_tiles', 0.5, 180],
  concrete: ['concrete_wall_006', 0.5, 140], garage: ['garage_floor', 0.5, 140], boards: ['wood_floor_worn', 0.65, 115], parquet: ['herringbone_parquet', 0.65, 120],
  wood: ['wood_cabinet_worn_long', 0.45, 130], paintwood: ['wood_peeling_paint_weathered', 0.5, 120],
  metal: ['blue_metal_plate', 0, 165], rust: ['rusty_metal_02', 0.6, 145], tread: ['metal_plate', 0.3, 130], corrugated: ['corrugated_iron_02', 0.3, 145],
  fabric: ['hessian_230', 0.1, 160], carpet: ['dirty_carpet', 0.3, 130], leather: ['brown_leather', 0.3, 140],
  earth: ['brown_mud_leaves_01', 0.9, 120], soil: ['excavated_soil_wall', 0.8, 125], hedge: ['forest_leaves_03', 0.9, 110],
};
const CACHE = '.cache/textures', OUT = 'client/public/textures', only = process.argv.slice(2), agent = { headers: { 'User-Agent': 'texture-fetch' } };
mkdirSync(CACHE, { recursive: true }); mkdirSync(OUT, { recursive: true });
const ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]);
for (const [name, [id, keep, bright]] of Object.entries(MATERIALS)) {
  if (only.length && !only.includes(name)) continue;
  const get = async (what, file) => { if (existsSync(file)) return; const all = await (await fetch(`https://api.polyhaven.com/files/${id}`, agent)).json(), pick = what.map((w) => all[w]?.['1k']?.jpg?.url).find(Boolean); if (!pick) throw new Error(`${id} has no ${what}`); writeFileSync(file, Buffer.from(await (await fetch(pick, agent)).arrayBuffer())); };
  const file = (k) => `${CACHE}/${id}-${k}.jpg`;
  await get(['Diffuse', 'diff'], file('c')); await get(['nor_gl'], file('n')); await get(['arm'], file('r'));
  const mean = execFileSync('ffmpeg', ['-v', 'error', '-i', file('c'), '-vf', 'scale=1:1:flags=area,format=gray', '-f', 'rawvideo', '-'])[0], k = Math.min(3.2, bright / mean);
  ff('-i', file('c'), '-vf', `hue=s=${keep},lutrgb=r='clip(val*${k},0,255)':g='clip(val*${k},0,255)':b='clip(val*${k},0,255)'`, `${CACHE}/t.png`);
  const pack = (from, to, q, size = 1024) => execFileSync('cwebp', ['-quiet', '-q', String(q), '-resize', String(size), String(size), from, '-o', `${OUT}/${name}-${to}.webp`]);
  pack(`${CACHE}/t.png`, 'c', 76); pack(file('n'), 'n', 82); pack(file('r'), 'r', 70, 512);
  console.log(name.padEnd(11), id.padEnd(28), `was ${mean}, now about ${Math.round(mean * k)}`);
}
