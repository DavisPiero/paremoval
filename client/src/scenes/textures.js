// Photographed materials, all but the doors (Poly Haven, CC0; packed by tools/build-textures.mjs): colour, bumps,
// and one picture holding shade, roughness and metal. Fetched when a place first asks for them.
// Over all of them lies the pencil hatching, the look of the game: made here, with the grime
// clouds and the lamp's beam. gi.js draws it on everything.
import * as THREE from 'three';
import { GI } from './gi.js';
import { seededRandom } from '../../../shared/sim/math.js';

// Cloudy noise that repeats: 0..1 values in a size x size array.
function clouds(rnd, size, base, octaves) {
  const out = new Float32Array(size * size);
  let amp = 1, total = 0;
  for (let o = 0; o < octaves; o++, amp *= 0.55) {
    const n = base << o;
    const lattice = Float32Array.from({ length: n * n }, () => rnd());
    total += amp;
    for (let y = 0; y < size; y++) {
      const fy = (y / size) * n, y0 = fy | 0, y1 = (y0 + 1) % n;
      let ty = fy - y0; ty = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < size; x++) {
        const fx = (x / size) * n, x0 = fx | 0, x1 = (x0 + 1) % n;
        let tx = fx - x0; tx = tx * tx * (3 - 2 * tx);
        const a = lattice[y0 * n + x0], b = lattice[y0 * n + x1], c = lattice[y1 * n + x0], d = lattice[y1 * n + x1];
        out[y * size + x] += amp * (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty);
      }
    }
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

// One pencil stroke, repeated across the borders it crosses so the picture has no seam.
function stroke(g, x, y, dx, dy, bend) {
  const s = g.canvas.width, xs = [0], ys = [0];
  if (Math.min(x, x + dx) < 4) xs.push(s); if (Math.max(x, x + dx) > s - 4) xs.push(-s);
  if (Math.min(y, y + dy) < 4) ys.push(s); if (Math.max(y, y + dy) > s - 4) ys.push(-s);
  g.beginPath();
  for (const ox of xs) for (const oy of ys) { g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + dx / 2 - dy * bend, y + oy + dy / 2 + dx * bend, x + ox + dx, y + oy + dy); }
  g.stroke();
}
// A sheet of strokes near one angle, as 0 (pencil) to 255 (paper).
function hatching(rnd, size, angle) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); g.lineCap = 'round';
  for (let i = 0; i < 1000; i++) {
    const a = angle + (rnd() + rnd() - 1) * 0.09, l = (0.05 + 0.23 * rnd() * rnd()) * size;
    g.lineWidth = (0.002 + 0.004 * rnd() * rnd()) * size; g.strokeStyle = `rgba(0,0,0,${(0.35 + 0.6 * rnd()).toFixed(2)})`;
    stroke(g, rnd() * size, rnd() * size, Math.cos(a) * l, Math.sin(a) * l, (rnd() - 0.5) * 0.06);
  }
  return g.getImageData(0, 0, size, size).data;
}

const NAMES = ['plaster', 'peeling', 'wallpaper', 'stucco', 'panel', 'brick', 'oldbrick', 'paintbrick', 'mossbrick', 'tile', 'checker', 'lino', 'ward', 'concrete', 'garage', 'boards', 'parquet', 'wood', 'paintwood', 'metal', 'rust', 'tread', 'corrugated', 'fabric', 'carpet', 'leather', 'earth', 'soil', 'hedge', 'snow', 'ice', 'rock', 'straw'];
// The doors are not a photograph: planks drawn by hand, stroke by stroke, with old damp in them.
function drawnWood(size) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true }), rnd = seededRandom(7003), n = 4; g.lineCap = 'round';
  const hatch = (count, angle, spread, len, width, alpha, tones, bend) => { for (let i = 0; i < count; i++) {
    const a = angle + (rnd() + rnd() - 1) * spread, l = (len[0] + (len[1] - len[0]) * rnd() * rnd()) * size;
    g.lineWidth = (width[0] + (width[1] - width[0]) * rnd() * rnd()) * size; g.strokeStyle = `rgba(${tones[(rnd() * tones.length) | 0]},${(alpha[0] + (alpha[1] - alpha[0]) * rnd()).toFixed(3)})`;
    stroke(g, rnd() * size, rnd() * size, Math.cos(a) * l, Math.sin(a) * l, (rnd() - 0.5) * bend * 2);
  } };
  for (let i = 0; i < n; i++) { const v = 165 + rnd() * 60; g.fillStyle = `rgb(${v | 0},${(v * 0.95) | 0},${(v * 0.88) | 0})`; g.fillRect(0, (i * size) / n, size, size / n + 1); }
  hatch(1900, 0, 0.035, [0.05, 0.6], [0.0008, 0.003], [0.08, 0.45], ['40,24,16', '20,16,18', '70,46,30'], 0.04);
  hatch(260, 1.4, 0.7, [0.01, 0.07], [0.0006, 0.002], [0.15, 0.5], ['18,16,22', '34,30,26', '22,28,22', '255,250,232', '236,240,222'], 0.03);
  g.fillStyle = 'rgba(12,9,10,0.9)'; for (let i = 0; i < n; i++) g.fillRect(0, (i * size) / n, size, size * 0.007);
  const damp = clouds(rnd, 512, 4, 5), img = g.getImageData(0, 0, size, size), d = img.data;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { let k = Math.min(1, Math.max(0, (damp[((y * 512 / size) | 0) * 512 + ((x * 512 / size) | 0)] - 0.5) / 0.22)); k = k * k * (3 - 2 * k) * 0.5; const i = (y * size + x) * 4; [60, 46, 52].forEach((v, q) => { d[i + q] *= 1 - k + (k * v) / 255; }); }
  g.putImageData(img, 0, 0);
  return new THREE.CanvasTexture(c);
}
const FLAT = { n: [128, 128, 255, 255], r: [255, 225, 0, 255] }; // no bumps; dull all over
const drawn = (part, size) => { if (part === 'c') return drawnWood(size); const t = new THREE.DataTexture(new Uint8Array(FLAT[part]), 1, 1); t.needsUpdate = true; return t; };
const pictureOf = (name, part) => `${import.meta.env?.BASE_URL ?? '/client/public/'}textures/${name}-${part}.webp`;
const manager = new THREE.LoadingManager();
let waiting = false, asked = 0, came = 0; const queue = [];
manager.onProgress = (url, loaded, total) => { came = loaded; asked = total; };
manager.onStart = () => { waiting = true; }; manager.onLoad = () => { waiting = false; for (const f of queue.splice(0)) f(); };
// Settles once every picture asked for so far is here, or after a while regardless.
export const texturesReady = (most = 6000) => new Promise((done) => { if (!waiting) return done(); queue.push(done); setTimeout(done, most); });

// How much of what was asked for is here, 0..1.
export const texturesLoaded = () => (waiting && asked ? came / asked : waiting ? 0 : 1);
// Fetches every picture there is into the browser's own store, gently, so the next place finds them close by.
let ahead = false;
export async function fetchAhead() {
  if (ahead) return; ahead = true;
  for (const n of NAMES) for (const p of ['c', 'n', 'r']) { try { await (await fetch(pictureOf(n, p), { priority: 'low' })).arrayBuffer(); } catch { /* it is asked for again when it is needed */ } await new Promise((k) => setTimeout(k, 60)); }
}

let cache = null; // one set, shared by every scene built with the same preset

// set.brick is its colour, set.bumps('brick') and set.shade('brick') the other two.
// strokes is data: R = pencil strokes one way, G = across them, B = large grime clouds, A = finer ones.
export function getTextures(preset) {
  const key = `${preset.textureSize}.${preset.anisotropy}`, size = preset.textureSize ?? 1024;
  if (cache?.key === key) return cache.set;
  for (const t of cache?.all() || []) t.dispose(); // the old size goes, or every change would leave a set behind
  const set = {}, made = {};
  const get = (name, part) => (made[name + part] ||= (() => {
    if (name === 'drawn') { const t = drawn(part, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (part === 'c') { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = preset.anisotropy ?? 4; } return t; }
    const t = new THREE.Texture(), px = Math.min(size, part === 'c' ? 1024 : 512); t.flipY = false; // the picture arrives the right way up already
    new THREE.ImageBitmapLoader(manager).setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none', resizeWidth: px, resizeHeight: px, resizeQuality: 'high' })
      .load(pictureOf(name, part), (bitmap) => { t.image = bitmap; t.needsUpdate = true; });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = preset.anisotropy ?? 4;
    if (part === 'c') t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })());
  for (const n of [...NAMES, 'drawn']) Object.defineProperty(set, n, { enumerable: true, get: () => get(n, 'c') });
  set.bumps = (n) => get(n, 'n'); set.shade = (n) => get(n, 'r');

  const S = 512, rnd = seededRandom(9001), grime = clouds(rnd, S, 3, 5), fine = clouds(rnd, S, 9, 5), one = hatching(rnd, S, 0.62), two = hatching(rnd, S, -0.75), px = new Uint8Array(S * S * 4), up = (v) => Math.min(255, Math.max(0, (v - 0.5) * 2.2 + 0.5) * 255);
  for (let i = 0; i < S * S; i++) { px[i * 4] = one[i * 4]; px[i * 4 + 1] = two[i * 4]; px[i * 4 + 3] = up(fine[i]); px[i * 4 + 2] = up(grime[i]); }
  const strokes = new THREE.DataTexture(px, S, S);
  strokes.generateMipmaps = true; strokes.minFilter = THREE.LinearMipmapLinearFilter; strokes.magFilter = THREE.LinearFilter;
  strokes.wrapS = strokes.wrapT = THREE.RepeatWrapping; strokes.anisotropy = preset.anisotropy ?? 4; strokes.needsUpdate = true;
  set.strokes = GI.tStrokes.value = strokes;
  cache = { key, set, all: () => [strokes, ...Object.values(made)] };
  return set;
}

let beam = null; // one for the whole game
// The torch's beam: hot middle, a dirty ring, soft uneven edge.
export function torchCookie() {
  if (beam) return beam;
  const S = 256, px = new Uint8Array(S * S * 4), rnd = seededRandom(4242);
  const n = clouds(rnd, S, 4, 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (x + 0.5) / S - 0.5, dy = (y + 0.5) / S - 0.5;
    const r = Math.hypot(dx, dy) * 2 + (n[y * S + x] - 0.5) * 0.07;
    const smooth = (e0, e1) => { const t = Math.min(1, Math.max(0, (r - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
    let v = 0.34 * (1 - smooth(0.5, 0.94)) + 0.66 * Math.exp(-r * r * 9);
    v += 0.05 * Math.exp(-(((r - 0.55) / 0.05) ** 2));
    v *= 0.86 + n[y * S + x] * 0.28;
    const i = (y * S + x) * 4, k = Math.min(1, v) * 255, edge = Math.min(1, r);
    px[i] = k; px[i + 1] = k * (1 - 0.06 * edge); px[i + 2] = k * (1 - 0.28 * edge); px[i + 3] = 255;
  }
  const t = new THREE.DataTexture(px, S, S);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return (beam = t);
}
