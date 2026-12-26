// Fetches the photographed materials (Poly Haven, CC0) and packs them small, three pictures each:
//   client/public/textures/<name>-c.webp  colour    -n.webp  bumps    -r.webp  shade, roughness, metal
//   node tools/build-textures.mjs [name ...]      Needs ffmpeg and cwebp. Downloads stay in .cache/textures.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { seededRandom } from '../shared/sim/math.js';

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
  snow: ['snow_02', 0.3, 165], ice: ['marble_01', 0.2, 150], rock: ['rock_wall_08', 0.25, 125], straw: ['thatch_roof_angled', 0.6, 130],
};
// Halfway between a photograph and the hand-scratched surfaces the game started with: the fine
// detail is brushed into flat dabs, the tones cut down to a few, the hollows inked, and pen strokes go on top.
const ALONG = new Set(['wood', 'paintwood', 'boards', 'parquet', 'panel']); // strokes follow the grain
const S = 1024, at = (x, y) => ((y + S) % S) * S + ((x + S) % S);
function blur(a, r) { // a box, both ways, over the seam
  for (const across of [true, false]) { const o = new Float32Array(S * S), n = 2 * r + 1; for (let j = 0; j < S; j++) { let t = 0; const g = (i) => a[across ? at(i, j) : at(j, i)]; for (let i = -r; i <= r; i++) t += g(i); for (let i = 0; i < S; i++) { o[across ? at(i, j) : at(j, i)] = t / n; t += g(i + r + 1) - g(i - r); } } a = o; }
  return a;
}
function stylise(rgb, name) {
  const lum = new Float32Array(S * S), ch = [0, 1, 2].map((c) => Float32Array.from({ length: S * S }, (_, i) => rgb[i * 3 + c])), R = 2, out = ch.map(() => new Float32Array(S * S));
  for (let i = 0; i < S * S; i++) lum[i] = 0.3 * ch[0][i] + 0.6 * ch[1][i] + 0.1 * ch[2][i];
  // Dabs of paint: of the four corners round a dot, take the calmest one's average.
  const m = blur(lum, R), v = blur(lum.map((x) => x * x), R).map((x, i) => x - m[i] * m[i]), means = ch.map((c) => blur(c, R));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let best = Infinity, from = 0; for (const [dx, dy] of [[-R, -R], [R, -R], [-R, R], [R, R]]) { const k = at(x + dx, y + dy); if (v[k] < best) { best = v[k]; from = k; } }
    const i = y * S + x; for (let c = 0; c < 3; c++) out[c][i] = means[c][from] * 0.86 + ch[c][i] * 0.14;
  }
  const flat = out[0].map((r, i) => 0.3 * r + 0.6 * out[1][i] + 0.1 * out[2][i]), wide = blur(blur(flat, 7), 7), k = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) { const l = Math.max(1, flat[i]), q = Math.round(l / 26) * 26, hollow = Math.max(0, Math.min(1, (wide[i] - l - 12) / 34)); k[i] = ((l + (q - l) * 0.5) / l) * (1 - 0.5 * hollow); }
  const rnd = seededRandom(name.length * 977 + name.charCodeAt(0)), ink = new Float32Array(S * S).fill(1);
  const strokes = (count, angle, spread, long, deep) => { for (let n = 0; n < count; n++) {
    let a = angle + (rnd() + rnd() - 1) * spread, x = rnd() * S, y = rnd() * S; const l = (0.15 + rnd() * rnd()) * long, wide = 0.7 + rnd() * 1.3, d = deep * (0.4 + 0.6 * rnd()), bend = (rnd() - 0.5) * 0.0016;
    for (let t = 0; t < l; t++, a += bend) { x += Math.cos(a); y += Math.sin(a); const press = Math.min(1, Math.min(t, l - t) / 14); for (let w = -2; w <= 2; w++) { const cover = Math.max(0, Math.min(1, wide - Math.abs(w) + 0.5)); if (cover) { const i = at(Math.round(x - Math.sin(a) * w), Math.round(y + Math.cos(a) * w)); ink[i] = Math.max(0.35, Math.min(1.35, ink[i] * (1 - d * cover * press))); } } }
  } };
  if (ALONG.has(name)) { strokes(520, 0, 0.05, 520, 0.3); strokes(120, 0, 0.06, 300, -0.22); strokes(70, 1.3, 0.6, 60, 0.35); } else { strokes(330, 0.62, 0.2, 260, 0.24); strokes(260, -0.75, 0.2, 260, 0.22); strokes(150, 0.4, 1.4, 90, -0.24); strokes(14, 1.1, 1.5, 380, 0.5); }
  const done = Buffer.alloc(S * S * 3); for (let i = 0; i < S * S; i++) for (let c = 0; c < 3; c++) done[i * 3 + c] = Math.max(0, Math.min(255, out[c][i] * k[i] * ink[i]));
  return done;
}

const CACHE = '.cache/textures', OUT = 'client/public/textures', only = process.argv.slice(2), agent = { headers: { 'User-Agent': 'texture-fetch' } };
mkdirSync(CACHE, { recursive: true }); mkdirSync(OUT, { recursive: true });
const ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]);
for (const [name, [id, keep, bright]] of Object.entries(MATERIALS)) {
  if (only.length && !only.includes(name)) continue;
  const get = async (what, file) => { if (existsSync(file)) return; const all = await (await fetch(`https://api.polyhaven.com/files/${id}`, agent)).json(), pick = what.map((w) => all[w]?.['1k']?.jpg?.url).find(Boolean); if (!pick) throw new Error(`${id} has no ${what}`); writeFileSync(file, Buffer.from(await (await fetch(pick, agent)).arrayBuffer())); };
  const file = (k) => `${CACHE}/${id}-${k}.jpg`;
  await get(['Diffuse', 'diff'], file('c')); await get(['nor_gl'], file('n')); await get(['arm'], file('r'));
  const mean = execFileSync('ffmpeg', ['-v', 'error', '-i', file('c'), '-vf', 'scale=1:1:flags=area,format=gray', '-f', 'rawvideo', '-'])[0], k = Math.min(3.2, bright / mean);
  const turn = name === 'wood' ? 'transpose=1,' : ''; // its grain has to run sideways, like the others
  ff('-i', file('c'), '-vf', `${turn}hue=s=${keep},lutrgb=r='clip(val*${k},0,255)':g='clip(val*${k},0,255)':b='clip(val*${k},0,255)'`, '-s', '1024x1024', `${CACHE}/t.png`);
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', `${CACHE}/t.png`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1e8 });
  writeFileSync(`${CACHE}/t.rgb`, stylise(raw, name)); ff('-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '1024x1024', '-i', `${CACHE}/t.rgb`, `${CACHE}/t.png`);
  ff('-i', file('n'), '-vf', `${turn}gblur=sigma=1.6`, `${CACHE}/n.png`); // softer bumps, to match
  const pack = (from, to, q, size = 1024) => execFileSync('cwebp', ['-quiet', '-q', String(q), '-resize', String(size), String(size), from, '-o', `${OUT}/${name}-${to}.webp`]);
  pack(`${CACHE}/t.png`, 'c', 76); pack(`${CACHE}/n.png`, 'n', 80, 512); ff('-i', file('r'), '-vf', `${turn}null`, `${CACHE}/r.png`); pack(`${CACHE}/r.png`, 'r', 70, 512);
  console.log(name.padEnd(11), id.padEnd(28), `was ${mean}, now about ${Math.round(mean * k)}`);
}
