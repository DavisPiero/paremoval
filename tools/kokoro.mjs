// Natural speech for build-voices.mjs (what the monsters say) and build-sounds.mjs (a child's laugh): Kokoro-82M, a speech model that runs
// on this computer (Apache-2.0, model and voices, so what it says may go with the game). Every voice we use is a blend of several of its
// made-up ones, so it is nobody's. Only used here, never shipped.
// Once: npm install --prefix .cache/kokoro --ignore-scripts kokoro-js     (the first run downloads the model too, 330 MB)
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { outline } from './shape.mjs';

export const R = 24000, HOME = '.cache/kokoro';
export const lib = (p) => import(pathToFileURL(resolve(`${HOME}/node_modules/${p}`)));
const floats = (b) => new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3)));

let tts = null;
async function engine() {
  if (tts) return tts;
  const { env } = await lib('@huggingface/transformers/dist/transformers.node.mjs'); env.cacheDir = resolve(`${HOME}/models`);
  tts = await (await lib('kokoro-js/dist/kokoro.js')).KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });
  return tts;
}
const colour = {}; // the voices of the model, as numbers
const voiceOf = (id) => (colour[id] ||= floats(readFileSync(`${HOME}/node_modules/kokoro-js/voices/${id}.bin`)));
// blend: { voice: share }. pace: 0.8 is slow. Kept on disk, so a second run only does our own part again.
export async function spoken(text, { blend, pace = 1, lead = '' }) {
  const key = createHash('sha1').update(JSON.stringify([text, blend, pace, lead])).digest('hex').slice(0, 16), file = `${HOME}/said/${key}.f32`;
  if (existsSync(file)) return floats(readFileSync(file));
  const t = await engine(), { Tensor } = await lib('@huggingface/transformers/dist/transformers.node.mjs');
  const ids = await new Promise((ok, no) => { const old = t.generate_from_ids; t.generate_from_ids = async (v) => { ok(v); return { audio: [] }; }; t.generate(lead + text, { voice: Object.keys(blend)[0] }).catch(no).finally(() => { t.generate_from_ids = old; }); });
  const at = 256 * Math.min(Math.max(ids.dims.at(-1) - 2, 0), 509), sum = Object.values(blend).reduce((s, v) => s + v, 0), style = new Float32Array(256);
  for (const [id, share] of Object.entries(blend)) { const v = voiceOf(id); for (let i = 0; i < 256; i++) style[i] += (v[at + i] * share) / sum; }
  const { waveform } = await t.model({ input_ids: ids, style: new Tensor('float32', style, [1, 256]), speed: new Tensor('float32', [pace], [1]) });
  let x = Float32Array.from(waveform.data);
  if (lead) x = after(trim(x), trim(await spoken(lead, { blend, pace })).length * 0.9); x = trim(x);
  mkdirSync(`${HOME}/said`, { recursive: true }); writeFileSync(file, Buffer.from(x.buffer)); return x;
}
function trim(x) { const e = outline(x, R, 0.008); let a = 0, z = x.length - 1; while (a < z && e[a] < 0.012) a++; while (z > a && e[z] < 0.012) z--; return x.slice(Math.max(0, a - 480), Math.min(x.length, z + 1200)); }
// One word on its own comes out badly, so it is said after a longer sentence, which is cut off again: at the silence nearest to where
// that sentence ends when it is said alone (a little sooner: with more to come it hurries).
function after(x, ends) { const e = outline(x, R, 0.006), gaps = []; let from = 0; for (let i = 0; i < x.length; i++) if (e[i] > 0.02) { if (i - from > R * 0.12 && from) gaps.push([from, i]); from = i; } if (!gaps.length) throw new Error('no silence to cut at'); return x.slice(gaps.sort((a, b) => Math.abs(a[0] - ends) - Math.abs(b[0] - ends))[0][1] - 700); }
