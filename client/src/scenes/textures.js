// Hand-scratched surfaces, all drawn in code when the game starts. No image files.
// Every texture repeats without a seam. Pictures are light and mostly grey: the room
// tint and the material colour do the colouring.
import * as THREE from 'three';
import { seededRandom } from '../../../shared/sim/math.js';

function canvas(size, fill) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = fill;
  g.fillRect(0, 0, size, size);
  g.lineCap = 'round';
  return g;
}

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

// One stroke, repeated across the borders it crosses so the tile stays seamless.
function stroke(g, x, y, dx, dy, bend) {
  const s = g.canvas.width;
  const xs = [0], ys = [0];
  if (Math.min(x, x + dx) < 4) xs.push(s); if (Math.max(x, x + dx) > s - 4) xs.push(-s);
  if (Math.min(y, y + dy) < 4) ys.push(s); if (Math.max(y, y + dy) > s - 4) ys.push(-s);
  g.beginPath();
  for (const ox of xs) for (const oy of ys) {
    g.moveTo(x + ox, y + oy);
    g.quadraticCurveTo(x + ox + dx / 2 - dy * bend, y + oy + dy / 2 + dx * bend, x + ox + dx, y + oy + dy);
  }
  g.stroke();
}

// Many strokes near one angle. tones: list of 'r,g,b'; lengths and widths in fractions of the tile.
function hatch(g, rnd, { count, angle, spread, len, width, alpha, tones, bend = 0.03 }) {
  const s = g.canvas.width;
  for (let i = 0; i < count; i++) {
    const a = angle + (rnd() + rnd() - 1) * spread;
    const l = (len[0] + (len[1] - len[0]) * rnd() * rnd()) * s;
    g.lineWidth = (width[0] + (width[1] - width[0]) * rnd() * rnd()) * s;
    g.strokeStyle = `rgba(${tones[(rnd() * tones.length) | 0]},${(alpha[0] + (alpha[1] - alpha[0]) * rnd()).toFixed(3)})`;
    stroke(g, rnd() * s, rnd() * s, Math.cos(a) * l, Math.sin(a) * l, (rnd() - 0.5) * bend * 2);
  }
}

// Colours the canvas by cloud noise: stains where the noise is high.
function stain(g, noise, n, rgb, from, to, strength) {
  const s = g.canvas.width, img = g.getImageData(0, 0, s, s), d = img.data;
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const v = noise[((y * n / s) | 0) * n + ((x * n / s) | 0)];
    let k = Math.min(1, Math.max(0, (v - from) / (to - from)));
    k = k * k * (3 - 2 * k) * strength;
    const i = (y * s + x) * 4;
    for (let c = 0; c < 3; c++) d[i + c] *= 1 - k + (k * rgb[c]) / 255;
  }
  g.putImageData(img, 0, 0);
}

const DARK = ['18,16,22', '34,30,26', '22,28,22'];
const LIGHT = ['255,250,232', '236,240,222'];

const paint = {
  // Walls: scratched plaster, cross-hatched, with drips.
  plaster(g, rnd, noise) {
    stain(g, noise(), 512, [150, 158, 128], 0.4, 0.75, 0.6);
    stain(g, noise(), 512, [158, 134, 150], 0.4, 0.75, 0.6);
    hatch(g, rnd, { count: 1500, angle: 0.05, spread: 0.12, len: [0.03, 0.3], width: [0.0006, 0.002], alpha: [0.08, 0.42], tones: DARK });
    hatch(g, rnd, { count: 1300, angle: Math.PI / 2 + 0.04, spread: 0.12, len: [0.03, 0.3], width: [0.0006, 0.002], alpha: [0.08, 0.42], tones: DARK });
    hatch(g, rnd, { count: 700, angle: 0.8, spread: 0.5, len: [0.01, 0.08], width: [0.0006, 0.0016], alpha: [0.1, 0.45], tones: LIGHT });
    hatch(g, rnd, { count: 16, angle: Math.PI / 2, spread: 0.02, len: [0.1, 0.45], width: [0.003, 0.011], alpha: [0.08, 0.2], tones: ['40,30,20'] });
    hatch(g, rnd, { count: 14, angle: 1.0, spread: 1.4, len: [0.05, 0.2], width: [0.0015, 0.004], alpha: [0.4, 0.8], tones: DARK, bend: 0.2 });
    stain(g, noise(), 512, [140, 128, 122], 0.5, 0.9, 0.25);
  },
  // Floors: worn tiles, four to a repeat, each slightly different.
  tile(g, rnd, noise) {
    const s = g.canvas.width, n = 4, t = s / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = ((x + y) % 2 ? 150 : 196) + (rnd() - 0.5) * 34;
      g.fillStyle = `rgb(${v | 0},${(v * 0.98) | 0},${(v * 0.92) | 0})`;
      g.fillRect(x * t, y * t, t, t);
    }
    stain(g, noise(), 512, [110, 104, 70], 0.42, 0.72, 0.7);
    hatch(g, rnd, { count: 1100, angle: 0.7, spread: 0.2, len: [0.02, 0.2], width: [0.0006, 0.002], alpha: [0.08, 0.4], tones: DARK });
    hatch(g, rnd, { count: 900, angle: -0.8, spread: 0.2, len: [0.02, 0.2], width: [0.0006, 0.002], alpha: [0.08, 0.36], tones: DARK });
    hatch(g, rnd, { count: 500, angle: 0.2, spread: 1.5, len: [0.01, 0.12], width: [0.0006, 0.002], alpha: [0.1, 0.4], tones: LIGHT, bend: 0.2 });
    g.fillStyle = 'rgba(20,18,20,0.82)';
    for (let i = 0; i < n; i++) { // grout, drawn half on each side of the tile's border
      const w = s * 0.005;
      g.fillRect(i * t, 0, w, s); g.fillRect(0, i * t, s, w);
    }
    hatch(g, rnd, { count: 12, angle: 0.4, spread: 1.6, len: [0.08, 0.3], width: [0.001, 0.003], alpha: [0.5, 0.85], tones: DARK, bend: 0.35 });
    stain(g, noise(), 512, [70, 64, 66], 0.55, 0.78, 0.6);
  },
  // Wood: four planks, grain running along the texture's x.
  wood(g, rnd, noise) {
    const s = g.canvas.width, n = 4;
    for (let i = 0; i < n; i++) {
      const v = 165 + rnd() * 60;
      g.fillStyle = `rgb(${v | 0},${(v * 0.95) | 0},${(v * 0.88) | 0})`;
      g.fillRect(0, (i * s) / n, s, s / n + 1);
    }
    hatch(g, rnd, { count: 1900, angle: 0, spread: 0.035, len: [0.05, 0.6], width: [0.0008, 0.003], alpha: [0.08, 0.45], tones: ['40,24,16', '20,16,18', '70,46,30'], bend: 0.04 });
    hatch(g, rnd, { count: 260, angle: 1.4, spread: 0.7, len: [0.01, 0.07], width: [0.0006, 0.002], alpha: [0.15, 0.5], tones: [...DARK, ...LIGHT] });
    g.fillStyle = 'rgba(12,9,10,0.9)';
    for (let i = 0; i < n; i++) g.fillRect(0, (i * s) / n, s, s * 0.007);
    stain(g, noise(), 512, [60, 46, 52], 0.5, 0.72, 0.7);
  },
  // Metal: brushed, scuffed, rusting.
  metal(g, rnd, noise) {
    hatch(g, rnd, { count: 1400, angle: Math.PI / 2, spread: 0.05, len: [0.05, 0.5], width: [0.0006, 0.002], alpha: [0.05, 0.28], tones: DARK });
    hatch(g, rnd, { count: 420, angle: 0.4, spread: 1.2, len: [0.02, 0.16], width: [0.0006, 0.002], alpha: [0.2, 0.7], tones: LIGHT });
    hatch(g, rnd, { count: 420, angle: 0.1, spread: 0.4, len: [0.02, 0.14], width: [0.0008, 0.002], alpha: [0.2, 0.5], tones: DARK });
    stain(g, noise(), 512, [190, 98, 48], 0.52, 0.66, 0.85);
    stain(g, noise(), 512, [48, 40, 44], 0.56, 0.72, 0.8);
  },
  // Fabric: tight weave and big damp marks.
  fabric(g, rnd, noise) {
    hatch(g, rnd, { count: 3600, angle: 0.78, spread: 0.08, len: [0.01, 0.07], width: [0.001, 0.0024], alpha: [0.12, 0.5], tones: DARK });
    hatch(g, rnd, { count: 3600, angle: -0.78, spread: 0.08, len: [0.01, 0.07], width: [0.001, 0.0024], alpha: [0.12, 0.45], tones: [...DARK, ...LIGHT] });
    stain(g, noise(), 512, [96, 74, 62], 0.48, 0.68, 0.8);
  },
  // Brick: nine courses, half-bond, dark mortar, soot.
  brick(g, rnd, noise) {
    const s = g.canvas.width, rows = 10, across = 4, h = s / rows, w = s / across, m = s * 0.007;
    g.fillStyle = '#5a544c'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < rows; y++) for (let x = -1; x < across; x++) {
      const v = 140 + rnd() * 70, ox = (y % 2) * w * 0.5;
      g.fillStyle = `rgb(${v | 0},${(v * 0.86) | 0},${(v * 0.78) | 0})`;
      if (x < 0) { if (!(y % 2)) continue; g.fillStyle = 'rgb(170,146,132)'; g.fillRect(0, y * h + m, w * 0.5 - m, h - 2 * m); continue; }
      g.fillRect(x * w + ox + m, y * h + m, w - 2 * m, h - 2 * m);
      if (x === across - 1 && y % 2) { g.fillStyle = 'rgb(170,146,132)'; g.fillRect(x * w + ox + m, y * h + m, w * 0.5 - m, h - 2 * m); }
    }
    hatch(g, rnd, { count: 1700, angle: 0.1, spread: 0.5, len: [0.01, 0.12], width: [0.0006, 0.002], alpha: [0.1, 0.45], tones: DARK });
    hatch(g, rnd, { count: 500, angle: 0.8, spread: 0.6, len: [0.01, 0.06], width: [0.0006, 0.002], alpha: [0.1, 0.4], tones: LIGHT });
    hatch(g, rnd, { count: 18, angle: Math.PI / 2, spread: 0.03, len: [0.1, 0.5], width: [0.004, 0.014], alpha: [0.1, 0.25], tones: ['30,36,26'] });
    stain(g, noise(), 512, [70, 76, 58], 0.5, 0.75, 0.7);
  },
  // Cast concrete: board marks, bolt holes, cracks.
  concrete(g, rnd, noise) {
    const s = g.canvas.width;
    stain(g, noise(), 512, [150, 146, 130], 0.35, 0.75, 0.6);
    g.fillStyle = 'rgba(30,28,26,0.35)';
    for (let i = 0; i < 4; i++) g.fillRect(0, (i * s) / 4, s, s * 0.003);
    g.fillRect(0, 0, s * 0.004, s); g.fillRect(s / 2, 0, s * 0.004, s);
    for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(((i % 4) + 0.5) * s / 4, (Math.floor(i / 4) * 2 + 0.5) * s / 4, s * 0.008, 0, 7); g.fillStyle = 'rgba(20,18,18,0.7)'; g.fill(); }
    hatch(g, rnd, { count: 1300, angle: 0.03, spread: 0.1, len: [0.03, 0.3], width: [0.0006, 0.002], alpha: [0.06, 0.32], tones: DARK });
    hatch(g, rnd, { count: 800, angle: 0.9, spread: 0.8, len: [0.01, 0.08], width: [0.0006, 0.0018], alpha: [0.1, 0.4], tones: [...LIGHT, ...DARK] });
    hatch(g, rnd, { count: 12, angle: 1.1, spread: 1.5, len: [0.08, 0.3], width: [0.0012, 0.003], alpha: [0.5, 0.85], tones: DARK, bend: 0.4 });
    stain(g, noise(), 512, [86, 88, 70], 0.55, 0.8, 0.6);
  },
  // Trodden earth and thin grass.
  earth(g, rnd, noise) {
    stain(g, noise(), 512, [120, 104, 78], 0.3, 0.7, 0.9);
    hatch(g, rnd, { count: 3600, angle: 1.4, spread: 0.8, len: [0.008, 0.045], width: [0.001, 0.003], alpha: [0.2, 0.6], tones: ['50,58,30', '84,92,46', '40,32,22', '120,116,70'], bend: 0.3 });
    hatch(g, rnd, { count: 500, angle: 0, spread: 3, len: [0.003, 0.012], width: [0.003, 0.009], alpha: [0.3, 0.7], tones: ['60,54,46', '150,142,126'] });
    stain(g, noise(), 512, [50, 44, 34], 0.5, 0.75, 0.8);
  },
  // Yew hedge: layer on layer of small leaves.
  hedge(g, rnd, noise) {
    g.fillStyle = '#3c4430'; g.fillRect(0, 0, g.canvas.width, g.canvas.width);
    for (const [tones, alpha] of [[['20,26,16'], [0.4, 0.8]], [['84,100,62', '60,80,46'], [0.4, 0.8]], [['140,156,96', '110,132,80'], [0.4, 0.85]]]) hatch(g, rnd, { count: 3400, angle: 0.8, spread: 2.4, len: [0.008, 0.035], width: [0.002, 0.006], alpha, tones, bend: 0.5 });
    stain(g, noise(), 512, [36, 40, 30], 0.45, 0.7, 0.85);
  },
  // Hospital wall: glazed tiles to shoulder height would need a mesh; small tiles all over do.
  ward(g, rnd, noise) {
    const s = g.canvas.width, n = 12, t = s / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = 196 + rnd() * 30 - (rnd() < 0.05 ? 90 : 0); g.fillStyle = `rgb(${v | 0},${(v * 1.0) | 0},${(v * 0.95) | 0})`; g.fillRect(x * t, y * t, t, t); }
    g.fillStyle = 'rgba(40,42,36,0.7)';
    for (let i = 0; i < n; i++) { g.fillRect(i * t, 0, s * 0.0025, s); g.fillRect(0, i * t, s, s * 0.0025); }
    stain(g, noise(), 512, [150, 140, 90], 0.5, 0.75, 0.6);
    hatch(g, rnd, { count: 1100, angle: 0.4, spread: 0.6, len: [0.01, 0.12], width: [0.0006, 0.0018], alpha: [0.08, 0.35], tones: DARK });
    hatch(g, rnd, { count: 20, angle: Math.PI / 2, spread: 0.02, len: [0.1, 0.5], width: [0.003, 0.01], alpha: [0.12, 0.3], tones: ['70,44,24', '50,30,24'] });
    stain(g, noise(), 512, [80, 70, 60], 0.58, 0.8, 0.6);
  },
};

function finish(tex, preset, colour) {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = preset.anisotropy ?? 4;
  if (colour) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let cache = null; // one set, shared by every scene built with the same preset

// -> { plaster, tile, wood, metal, fabric, brick, concrete, earth, hedge, ward, strokes }
// Each is painted the first time something asks for it, so a place only pays for its own.
// strokes is data, not colour: R = pencil strokes one way, G = the other way, B = large grime clouds.
export function getTextures(preset) {
  const key = `${preset.textureSize}.${preset.anisotropy}`;
  if (cache?.key === key) return cache.set;
  const size = preset.textureSize ?? 1024;
  const set = {};
  Object.entries(paint).forEach(([name, draw], i) => {
    let made = null;
    Object.defineProperty(set, name, { enumerable: true, get() {
      if (made) return made;
      const rnd = seededRandom(7001 + i), g = canvas(size, '#c9c6bc');
      draw(g, rnd, () => clouds(rnd, 512, 4, 5));
      return (made = finish(new THREE.CanvasTexture(g.canvas), preset, true));
    } });
  });

  const S = 512, rnd = seededRandom(9001);
  const layer = (angle) => {
    const g = canvas(S, '#ffffff');
    hatch(g, rnd, { count: 1000, angle, spread: 0.09, len: [0.05, 0.28], width: [0.002, 0.006], alpha: [0.35, 0.95], tones: ['0,0,0'] });
    return g.getImageData(0, 0, S, S).data;
  };
  const a = layer(0.62), b = layer(-0.7), grime = clouds(rnd, S, 3, 5);
  const px = new Uint8Array(S * S * 4);
  for (let i = 0; i < S * S; i++) {
    px[i * 4] = a[i * 4];
    px[i * 4 + 1] = b[i * 4];
    px[i * 4 + 2] = Math.min(255, Math.max(0, (grime[i] - 0.5) * 2.2 + 0.5) * 255);
    px[i * 4 + 3] = 255;
  }
  const strokes = new THREE.DataTexture(px, S, S);
  strokes.generateMipmaps = true;
  strokes.minFilter = THREE.LinearMipmapLinearFilter;
  strokes.magFilter = THREE.LinearFilter;
  strokes.needsUpdate = true;
  set.strokes = finish(strokes, preset, false);
  cache = { key, set };
  return set;
}

// The torch's beam: hot middle, a dirty ring, soft uneven edge.
export function torchCookie() {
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
  return t;
}
