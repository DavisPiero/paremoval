// The wall of posters at headquarters: know your monster, before it knows you. The figures are our own
// models drawn over in ink (tools/ink-art.mjs); everything round them is painted here, once.
// The same figures, on cardboard, stand in the training room (training.js).
import { MONSTERS } from '../../../shared/constants/goods.js';
import { device } from '../core/device.js';
import { BOLD, sheet, write } from './panel.js';

const INK = '#17100d', pictures = {}, base = `${import.meta.env?.BASE_URL ?? '/client/public/'}ink/`;
export function inkOf(kind) { return (pictures[kind] ||= new Promise((done) => { const i = new Image(); i.onload = () => { i.ready = true; done(i); }; i.onerror = () => { delete pictures[kind]; done(null); }; i.src = `${base}${kind}.webp`; })); }

// [paper, second colour, what is behind it, the big line, the small line]
export const POSTERS = {
  lodger: ['#c9a14a', '#7d2f1f', 'moon', 'LOUD MEANS FAR', 'Faint? Run.'], matron: ['#9fb39a', '#7c2622', 'cross', 'NO SICK NOTES', 'Her wounds stay open.'], nun: ['#a89bb0', '#4b3a5c', 'arch', 'VEIL ON: TIPTOE', 'Veil off: run.'],
  foghorn: ['#c77a35', '#6d2c18', 'rings', 'DEAF, NOT BLIND', 'He sees for miles.'], grub: ['#8f9a62', '#3f4a26', 'rays', 'SHOW IT A LIGHT', 'Never your back.'], mascot: ['#b98a4a', '#6a2a2c', 'stripes', 'KEEP LOOKING', 'He moves if you blink.'],
  rerun: ['#8aa0a4', '#26343c', 'screen', 'DO NOT TUNE IN', 'If it hisses, get out.'], exhibit: ['#b8a878', '#5c4a2a', 'rays', 'BAD AT CORNERS', 'Let it hit the wall.'], dweller: ['#7c8078', '#2a2422', 'eyes', 'DO NOT WAVE', 'It likes a long stare.'],
  wendigo: ['#a3a68c', '#4a4d3a', 'trees', 'NO BLEEDING', 'It smells the hurt.'], clown: ['#cfa53c', '#8c2424', 'stripes', 'LOCKER TAKEN', 'A tune? Back away.'], yeti: ['#8fa8b8', '#33506a', 'steps', 'WIPE YOUR FEET', 'It follows prints.'],
  stowaway: ['#93a08a', '#26302a', 'rings', 'SHHHHHHH', 'Blind. Hears it all.'], landlord: ['#c2703c', '#5e1c14', 'flames', 'RENT IS DUE', 'A full cart calls him.'],
};

// What is behind the figure, in one flat colour.
const BEHIND = {
  rays(g, W, H) { for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; g.moveTo(W / 2, H * 0.47); g.lineTo(W / 2 + Math.cos(a) * W, H * 0.47 + Math.sin(a) * W); g.lineTo(W / 2 + Math.cos(a + 0.17) * W, H * 0.47 + Math.sin(a + 0.17) * W); g.closePath(); } g.fill(); },
  moon(g, W, H) { g.arc(W * 0.56, H * 0.4, W * 0.37, 0, 7); g.fill(); g.fillRect(0, H * 0.7, W, H * 0.3); },
  cross(g, W, H) { g.fillRect(W * 0.36, H * 0.17, W * 0.28, H * 0.6); g.fillRect(W * 0.08, H * 0.33, W * 0.84, H * 0.2); },
  arch(g, W, H) { g.moveTo(W * 0.14, H); g.lineTo(W * 0.14, H * 0.5); g.quadraticCurveTo(W * 0.16, H * 0.28, W * 0.5, H * 0.15); g.quadraticCurveTo(W * 0.84, H * 0.28, W * 0.86, H * 0.5); g.lineTo(W * 0.86, H); g.fill(); },
  rings(g, W, H) { g.lineWidth = W * 0.05; for (let i = 1; i < 7; i++) { g.beginPath(); g.arc(W * 0.5, H * 0.42, i * W * 0.115, 0, 7); g.stroke(); } },
  stripes(g, W, H) { for (let i = 0; i < 8; i++) { g.moveTo(W * 0.5, H * 0.08); g.lineTo(W * (i * 0.3 - 0.6), H); g.lineTo(W * (i * 0.3 - 0.45), H); g.closePath(); } g.fill(); },
  screen(g, W, H) { g.roundRect(W * 0.08, H * 0.2, W * 0.84, H * 0.5, W * 0.08); g.fill(); g.fillRect(W * 0.2, H * 0.7, W * 0.05, H * 0.1); g.fillRect(W * 0.75, H * 0.7, W * 0.05, H * 0.1); },
  eyes(g, W, H) { g.fillRect(0, H * 0.15, W, H); },
  trees(g, W, H) { for (let i = 0; i < 9; i++) { const x = W * (0.02 + i * 0.12), k = 0.6 + ((i * 7) % 5) * 0.12; g.fillRect(x, H * 0.14, W * 0.035 * k, H * 0.75); for (let j = 0; j < 4; j++) { g.moveTo(x, H * (0.24 + j * 0.12)); g.lineTo(x + W * 0.1 * (j % 2 ? 1 : -1), H * (0.17 + j * 0.12)); g.lineTo(x, H * (0.215 + j * 0.12)); } } g.fill(); },
  steps(g, W, H) { g.fillRect(0, H * 0.62, W, H * 0.4); g.moveTo(0, H * 0.64); for (const [x, y] of [[0.2, 0.32], [0.36, 0.47], [0.6, 0.22], [0.82, 0.45], [1, 0.34]]) g.lineTo(W * x, H * y); g.lineTo(W, H * 0.7); g.lineTo(0, H * 0.7); g.fill(); },
  flames(g, W, H) { g.moveTo(0, H * 0.8); for (let i = 0; i <= 8; i++) { g.quadraticCurveTo(W * (i / 8 - 0.02), H * (0.5 - (i % 2) * 0.1), W * (i / 8 + 0.03), H * (i % 2 ? 0.16 : 0.3)); g.quadraticCurveTo(W * (i / 8 + 0.02), H * 0.52, W * (i / 8 + 0.09), H * 0.62); } g.lineTo(W, H); g.lineTo(0, H); g.fill(); },
};
const rough = (n) => { const k = Math.sin(n * 127.1) * 43758.5453; return k - Math.floor(k); };

export function drawPoster(g, W, H, kind, art) {
  const [paper, second, behind, big, small] = POSTERS[kind], name = MONSTERS[kind].name.replace('The ', '').toUpperCase();
  g.fillStyle = '#cfc09a'; g.fillRect(0, 0, W, H); g.save(); g.beginPath(); g.rect(W * 0.035, W * 0.035, W * 0.93, H - W * 0.07); g.clip();
  const back = g.createLinearGradient(0, 0, 0, H); back.addColorStop(0, paper); back.addColorStop(1, second); g.fillStyle = paper; g.fillRect(0, 0, W, H); g.globalAlpha = 0.4; g.fillStyle = back; g.fillRect(0, 0, W, H);
  g.globalAlpha = 0.72; g.fillStyle = g.strokeStyle = second; g.beginPath(); BEHIND[behind](g, W, H); g.globalAlpha = 1;
  if (behind === 'eyes') { g.fillStyle = '#d8301c'; for (const [x, y, r] of [[0.17, 0.27, 0.016], [0.23, 0.27, 0.016], [0.79, 0.2, 0.009], [0.825, 0.2, 0.009], [0.84, 0.52, 0.012], [0.885, 0.52, 0.012]]) { g.beginPath(); g.arc(W * x, H * y, W * r, 0, 7); g.fill(); } }
  // Printed in dots, coarser towards the bottom, and hatched by hand in the corners.
  g.fillStyle = INK; const dot = W / 46; for (let y = 0; y * dot < H; y++) for (let x = 0; x * dot < W; x++) { const k = Math.max(0, (y * dot) / H - 0.42) * 0.55; if (k > 0.02) { g.beginPath(); g.arc((x + (y % 2) * 0.5) * dot, y * dot, dot * k, 0, 7); g.fill(); } }
  g.strokeStyle = INK; g.lineWidth = Math.max(1, W * 0.0035); g.globalAlpha = 0.6; g.beginPath(); for (let i = 0; i < 90; i++) { const c = i % 4, x = c % 2 ? W : 0, y = c > 1 ? H * 0.78 : H * 0.16, d = (0.02 + (i / 90) * 0.24) * W, s = c % 2 ? -1 : 1, t = c > 1 ? -1 : 1; g.moveTo(x + s * d * (0.9 + rough(i) * 0.3), y); g.lineTo(x, y + t * d * (0.9 + rough(i + 50) * 0.4)); } g.stroke(); g.globalAlpha = 1;
  if (art) { // a pale edge round the figure, then the figure
    const k = Math.min((W * 0.93) / art.width, (H * 0.6) / art.height), w = art.width * k, h = art.height * k, x = (W - w) / 2, y = H * 0.455 - h / 2;
    const white = document.createElement('canvas'); white.width = Math.ceil(w); white.height = Math.ceil(h); const c = white.getContext('2d'); c.drawImage(art, 0, 0, w, h); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#e6d8ae'; c.fillRect(0, 0, w, h);
    const r = W * 0.011; for (let i = 0; i < 12; i++) g.drawImage(white, x + Math.cos(i * 0.524) * r, y + Math.sin(i * 0.524) * r); g.drawImage(art, x, y, w, h);
  }
  // The name over the top of it, the warning in a band below.
  g.fillStyle = INK; g.fillRect(0, 0, W, H * 0.165); write(g, name, W / 2, H * 0.1, H * 0.15, '#ecd9a4', { font: BOLD, most: W * 0.88 });
  g.save(); g.translate(W / 2, H * 0.792); g.rotate(-0.014); g.fillStyle = INK; g.fillRect(-W, -H * 0.068, W * 2, H * 0.136); g.fillStyle = second; g.fillRect(-W, H * 0.068, W * 2, H * 0.009); write(g, big, 0, H * 0.006, H * 0.125, '#f0c848', { font: BOLD, most: W * 0.89 }); g.restore();
  g.fillStyle = '#c2b388'; g.fillRect(0, H * 0.874, W, H * 0.13); write(g, small, W / 2, H * 0.925, H * 0.082, '#4c1410', { font: BOLD, most: W * 0.88 });
  g.restore();
  // Folded once in four, and pinned up by somebody in a hurry.
  g.globalAlpha = 0.16; for (const [x, y, w, h] of [[0, H * 0.5, W, 2], [W * 0.5, 0, 2, H]]) { g.fillStyle = '#fff4d0'; g.fillRect(x, y, w, h); g.fillStyle = INK; g.fillRect(x + (w === 2 ? 2 : 0), y + (h === 2 ? 2 : 0), w, h); } g.globalAlpha = 1;
}

// All of them on one sheet. spots(i): where the i-th hangs. files resolves when the figures are in.
export function createPosters(w, h, spots) {
  const art = {}, kinds = Object.keys(POSTERS), all = sheet(kinds.map((kind, i) => ({ w, h, ...spots(i), draw: (g, W, H) => drawPoster(g, W, H, kind, art[kind]) })), device.mobile ? 340 : 580, { most: device.mobile ? 2048 : 4096, glow: 0.1 }); all.mesh.material.color.setHex(0xbab2a4); // the lamp over them is strong
  return { mesh: all.mesh, files: Promise.all(kinds.map(async (k) => { art[k] = await inkOf(k); })).then(() => all.draw()) };
}
