// What you look through while you hide: every kind of hiding place has its own hole, named by the piece
// in the level (shared/constants/lockers.js). The door stays where it is while your eyes move, so the
// hole slides across the picture. The door is painted once, lit by its own hole, and then only moved; behind
// it the far side of the door moves a little less, so that you see how thick it is.
const NS = 'http://www.w3.org/2000/svg'; // one unit is a hundredth of the window's height; 0, 0 is straight out
const box = (x0, y0, x1, y1, r = 1) => `M${x0 + r} ${y0}H${x1 - r}Q${x1} ${y0} ${x1} ${y0 + r}V${y1 - r}Q${x1} ${y1} ${x1 - r} ${y1}H${x0 + r}Q${x0} ${y1} ${x0} ${y1 - r}V${y0 + r}Q${x0} ${y0} ${x0 + r} ${y0}Z`;
const round = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
const line = (d, c, w, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${more}/>`;
const bolt = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#020302" stroke-width="0.8"/><path d="M${x - r * 0.6} ${y - r * 0.2}L${x + r * 0.6} ${y + r * 0.2}" stroke="#020302" stroke-width="0.7"/>`;
const list = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const almond = (s) => `M${s * 4.5} 3Q${s * 17} ${-21} ${s * 35} ${-11}Q${s * 47} ${-4} ${s * 54} 1Q${s * 40} 18 ${s * 23} 16Q${s * 11} 14 ${s * 4.5} 3Z`;

// hole: what you see through. tone: the door inside, almost black. lip: its lit edge. under, over: more of it.
const LOOKS = {
  slats: () => ({ tone: '#080b0b', lip: '#273030', hole: list(6, (i) => box(-58, -40.5 + i * 14, 58, -32 + i * 14, 1.6)), over: list(6, (i) => line(`M-57 ${-31.2 + i * 14}H57`, '#1b2424', 1.6)) + line('M-66 -80V80M66 -80V80', '#141b1b', 1.4) }),
  punched: () => { const at = []; for (let j = -3; j <= 3; j++) for (let i = -4; i <= 4; i++) at.push([i * 14.4 + (j % 2 ? 7.2 : 0), j * 12.6]); return { tone: '#090c0b', lip: '#29322d', hole: at.map(([x, y]) => round(x, y, 6.1)).join(''), over: line('M-76 -80V80M76 -80V80M-76 50H76M-76 -50H76', '#161d1a', 1.4) }; },
  curtain: () => ({ tone: '#12070a', lip: '#34161c', hole: 'M-9 -90C-15 -50 -10 -30 -17 -8C-22 14 -18 30 -27 90L22 90L22 -90Z',
    over: `${line(list(7, (i) => `M${-14 - i * 13} -90C${-22 - i * 13} -40 ${-14 - i * 14} 0 ${-26 - i * 14} 90`), '#060204', 5)}${line(list(7, (i) => `M${-20 - i * 13} -90C${-28 - i * 13} -40 ${-20 - i * 14} 0 ${-33 - i * 14} 90`), '#2a1016', 1.2)}<path d="M22 -90H200V90H22Z" fill="#0a0a0c"/>${line('M25 -90V90', '#2a2a30', 1.4)}${line('M34 -90V90', '#030304', 2)}${list(5, (i) => bolt(29.5, -48 + i * 24, 1.4, '#17171b'))}` }),
  hatch: () => ({ tone: '#0d0a06', lip: '#3a2d15', hole: 'M-40 32V-10A40 32 0 0 1 40 -10V32Z',
    over: `${list(5, (i) => { const x = -26 + i * 13, y = -10 - Math.sqrt(1 - (x / 40) ** 2) * 32; return line(`M${x} ${y}V32`, '#050403', 3.4) + line(`M${x - 0.7} ${y}V32`, '#4a3a1c', 0.8); })}${line('M-40 8H40', '#050403', 2.6)}<path d="M-54 32H54L62 44H-62Z" fill="#171108"/>${line('M-54 32H54', '#4a3a1c', 0.9)}${line('M-47 32V-10A47 39 0 0 1 47 -10V32', '#241b0c', 1.6)}` }),
  keyhole: () => ({ tone: '#100609', lip: '#4a3716', hole: 'M-13 5A21 21 0 1 1 13 5L19 39H-19Z', over: `${line('M-20 8A29 29 0 1 1 20 8L28 47H-28Z', '#2b1f0c', 2)}${line('M-24 9.500A33 33 0 1 1 24 9.500L33 51H-33Z', '#050203', 1.6)}${[[0, -50], [-43, 46], [43, 46]].map(([x, y]) => bolt(x, y, 2.6, '#2b1f0c')).join('')}` }),
  eyes: () => ({ tone: '#0e0a05', lip: '#54401a', hole: almond(-1) + almond(1),
    over: `${line('M-58 -18Q-34 -38 -6 -19M58 -18Q34 -38 6 -19', '#2e220c', 3.2)}${line('M-52 1L-72 9M52 1L72 9', '#2e220c', 2.4)}${line(list(9, (i) => `M-120 ${-78 + i * 7}L-78 ${-72 + i * 6}M120 ${-78 + i * 7}L78 ${-72 + i * 6}`), '#1d1608', 2.2)}${line('M-3 6Q-7 24 -8 34M3 6Q7 24 8 34', '#1d1608', 1.4)}` }),
  plank: () => ({ tone: '#0b0704', lip: '#3a2616', hole: 'M-84 -3L-62 -13L-51 -10L-38 -17L-20 -13L-9 -18L8 -14L22 -19L41 -13L55 -16L80 -8L71 -2L78 3L52 7L44 4L30 12L14 8L-4 14L-19 9L-33 13L-49 6L-60 9L-71 3ZM-30 34L-6 31L22 33L-4 36.500Z',
    over: `${line('M-140 26Q-60 21 0 26T140 24M-140 -34Q-50 -39 10 -34T140 -37M-140 47Q-40 44 40 48T140 46M-140 -56H140', '#1c1109', 1.1)}${line('M-140 21.500H-40Q0 24 40 22L140 21', '#030201', 2)}${line('M-51 -10L-58 -20M22 -19L30 -27M30 12L35 20M-19 9L-25 17', '#2a1a0d', 0.9)}${bolt(-92, 14, 2, '#1d1a17')}${bolt(94, 12, 2, '#1d1a17')}` }),
  ajar: () => ({ tone: '#0a0e10', lip: '#3a484d', hole: 'M-15 -100L-13 100H19L15 -100Z',
    over: `${line('M-20 -100L-18 100', '#151c1f', 7)}${line('M-24.500 -100L-22.500 100', '#2b363a', 0.9)}${line('M21 -100L25 100', '#1b2326', 4)}${line(list(16, (i) => `M${-14.5 + (i % 3)} ${-50 + i * 6.7}l${3 + (i * 7) % 5} ${(i % 2 ? 1 : -1) * 1.6}M${16 + i * 0.12} ${-47 + i * 6.7}l${-2 - (i * 5) % 5} ${i % 2 ? -1.6 : 1.2}`), '#63777c', 0.8)}${line('M40 -14H62V20H40Z', '#1c2528', 1.6)}` }),
  porthole: () => ({ tone: '#070a0e', lip: '#2c3a46', hole: round(0, 0, 41), over: `${line(round(0, 0, 47), '#141c24', 9)}${line(round(0, 0, 52.5), '#2a3742', 0.9)}${list(12, (i) => bolt(Math.cos(i * 0.5236) * 47, Math.sin(i * 0.5236) * 47, 1.9, '#25313b'))}${line('M-34 -23L-17 -12L-20 -1L-6 6M-17 -12L-8 -22M-20 -1L-30 5', 'rgba(150,176,186,0.4)', 0.5)}${line('M-31 -14A34 34 0 0 1 -10 -32.500', 'rgba(150,176,186,0.16)', 3)}` }),
  visor: () => ({ tone: '#0a0807', lip: '#3a2f29', hole: 'M-47 -13L-5 -11V12L-45 13ZM5 -11L47 -13L45 13L5 12Z',
    over: `${[[-38, -21, 1], [-25, -21, 1], [-12, -20, 1], [14, -20, 1], [28, -21, 1], [40, -21, 1], [-32, 21, -1], [-17, 21, -1], [19, 21, -1], [35, 21, -1]].map(([x, y, s]) => `<path d="M${x - 2.6} ${y}L${x} ${y + s * 14.5}L${x + 2.6} ${y}Z" fill="#0d0a09" stroke="#4a3b33" stroke-width="0.6"/>`).join('')}${line('M-90 -26H90M-90 26H90M0 -26V26', '#1c1613', 1.8)}${list(9, (i) => bolt(-64 + i * 16, -32, 1.7, '#231b17') + bolt(-64 + i * 16, 32, 1.7, '#231b17'))}` }),
};

// How far a hole gives way when a hand forces it: how much bigger, and how far down (vh). Narrow ones give more, or you would never see the hand.
const BENT = { eyes: [1.5, 12], visor: [1.7, 12], plank: [1.9, 12], slats: [2.6, 0], punched: [1.3, 0], hatch: [0.6, 6] };

// What the door is made of, and how rough. grain: how much longer than wide its marks are.
const MADE = {
  slats: { color: [92, 108, 106], rough: 0.8, grain: [1, 9], rust: 0.5 }, punched: { color: [98, 110, 98], rough: 0.8, grain: [2, 2], rust: 0.6 }, curtain: { color: [128, 40, 50], rough: 0.5, grain: [9, 1], rust: 0, folds: 13 },
  hatch: { color: [132, 96, 52], rough: 1.3, grain: [1, 14], rust: 0 }, keyhole: { color: [138, 52, 44], rough: 0.9, grain: [2, 3], rust: 0.35 }, eyes: { color: [150, 112, 48], rough: 1.2, grain: [12, 1], rust: 0.2 },
  plank: { color: [112, 78, 50], rough: 1.7, grain: [1, 16], rust: 0 }, ajar: { color: [120, 138, 146], rough: 0.7, grain: [5, 1], rust: 0.25 }, porthole: { color: [96, 114, 132], rough: 0.6, grain: [2, 2], rust: 0.12 }, visor: { color: [92, 80, 72], rough: 1.5, grain: [2, 2], rust: 0.8 },
};
const HALF = [150, 86]; // how much of the door is painted, each way from the middle; past that it is only dark
const N = 256; let noise = null;
// Smooth noise that repeats, as a table: three sizes on top of each other.
function rough() {
  if (noise) return noise;
  let a = 77; const r = () => (a = (a * 16807) % 2147483647) / 2147483647; noise = new Float32Array(N * N);
  for (const [cells, k] of [[16, 0.5], [64, 0.3], [128, 0.2]]) {
    const v = Float32Array.from({ length: cells * cells }, r), step = N / cells;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = Math.floor(x / step), j = Math.floor(y / step), u = x / step - i, w = y / step - j, s = u * u * (3 - 2 * u), t = w * w * (3 - 2 * w), at = (p, q) => v[((j + q) % cells) * cells + ((i + p) % cells)]; noise[y * N + x] += k * ((at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - t) + (at(0, 1) * (1 - s) + at(1, 1) * s) * t); }
  }
  return noise;
}
// Blurs a picture of numbers: a running average along every row, then down every column.
function blur(from, w, h, r) {
  let a = from, b = new Float32Array(w * h);
  for (let y = 0; y < h; y++) { const o = y * w; let sum = a[o] * r; for (let x = 0; x <= r; x++) sum += a[o + Math.min(w - 1, x)]; for (let x = 0; x < w; x++) { b[o + x] = sum / (2 * r + 1); sum += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; } }
  a = b; b = new Float32Array(w * h); const sum = new Float32Array(w);
  for (let x = 0; x < w; x++) { let v = a[x] * r; for (let y = 0; y <= r; y++) v += a[Math.min(h - 1, y) * w + x]; sum[x] = v; }
  for (let y = 0; y < h; y++) { const o = y * w, add = Math.min(h - 1, y + r + 1) * w, off = Math.max(0, y - r) * w; for (let x = 0; x < w; x++) { b[o + x] = sum[x] / (2 * r + 1); sum[x] += a[add + x] - a[off + x]; } }
  return b;
}
const pause = () => new Promise((k) => setTimeout(k, 0));
// The inside of the door as a photograph of it would be: the drawing above is pressed into it as relief,
// and the only light there is comes in through the hole. px: dots to a unit.
async function paint(kind, px) {
  const { hole, over = '', tone } = LOOKS[kind](), { color, rough: deep, grain: [gx, gy], rust, folds = 0 } = MADE[kind], w = Math.round(HALF[0] * 2 * px), h = Math.round(HALF[1] * 2 * px), n = w * h, tiny = rough();
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; const g = canvas.getContext('2d', { willReadFrequently: true }), path = new Path2D(hole);
  const read = (channel) => { const d = g.getImageData(0, 0, w, h).data, out = new Float32Array(n); for (let i = 0; i < n; i++) out[i] = d[i * 4 + channel] / 255; return out; };
  // The relief: brighter lines stand out, darker ones are cut in.
  const art = new Image(); art.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="${NS}" width="${w}" height="${h}" viewBox="${-HALF[0]} ${-HALF[1]} ${HALF[0] * 2} ${HALF[1] * 2}"><rect x="-200" y="-100" width="400" height="200" fill="${tone}"/>${over}</svg>`)}`;
  await art.decode().catch(() => {}); g.fillStyle = tone; g.fillRect(0, 0, w, h); if (art.naturalWidth) g.drawImage(art, 0, 0); const base = read(1), flat = base[0]; await pause();
  g.setTransform(px, 0, 0, px, w / 2, h / 2); g.clearRect(-HALF[0], -HALF[1], HALF[0] * 2, HALF[1] * 2); g.fillStyle = '#fff'; g.fill(path); const open = read(3); g.setTransform(1, 0, 0, 1, 0, 0); await pause();
  const lip = blur(blur(open, w, h, Math.round(1.1 * px)), w, h, Math.round(0.8 * px)); await pause();
  const glow = blur(blur(open, w, h, Math.round(9 * px)), w, h, Math.round(7 * px)), wide = blur(blur(open, w, h, Math.round(30 * px)), w, h, Math.round(22 * px)); await pause();
  const press = blur(base, w, h, Math.max(1, Math.round(0.35 * px))), high = new Float32Array(n), k = 5 / px;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, fine = tiny[(Math.floor((y * k) * gy) % N) * N + (Math.floor((x * k) * gx) % N)], slow = tiny[(Math.floor(y * k * 0.31) % N) * N + (Math.floor(x * k * 0.31) % N)];
    high[i] = (press[i] - flat) * 26 - lip[i] * 5 + (fine * 1.5 + slow * 3) * deep + (folds ? Math.sin((x / px + Math.sin(y / px * 0.045) * 5) / folds * 6.283) * 9 : 0);
  }
  await pause();
  const out = g.createImageData(w, h), d = out.data, reach = Math.max(2, Math.round(6 * px));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, l = x ? i - 1 : i, r = x < w - 1 ? i + 1 : i, u = y ? i - w : i, b = y < h - 1 ? i + w : i, nx = (high[l] - high[r]) * 0.16 * px, ny = (high[u] - high[b]) * 0.16 * px, nl = 1 / Math.sqrt(nx * nx + ny * ny + 1);
    // Towards the light: up the slope of how much of the hole is near.
    let lx = wide[Math.min(n - 1, y * w + Math.min(w - 1, x + reach))] - wide[y * w + Math.max(0, x - reach)], ly = wide[Math.min(h - 1, y + reach) * w + x] - wide[Math.max(0, y - reach) * w + x]; const ll = Math.sqrt(lx * lx + ly * ly) + 0.004; lx /= ll; ly /= ll;
    const face = Math.max(0, (nx * lx + ny * ly + 0.55) * nl), shine = face ** 7 * 0.5 * glow[i], old = tiny[(Math.floor(y * k * 0.7) % N) * N + (Math.floor(x * k * 0.7 + 91) % N)], worn = rust * Math.max(0, Math.min(1, (old - 0.52) * 7));
    const stroke = ((x + y * 0.8) * k) % 7 < 1.1 && tiny[(Math.floor(y * k * 0.5) % N) * N + (Math.floor(x * k * 0.5 + 40) % N)] > 0.5 ? 0.72 : 1; // the pencil, as everywhere
    const light = (0.035 + (glow[i] * 0.95 + wide[i] * 0.5) * face) * stroke * (0.75 + 0.5 * tiny[(Math.floor(y * k * gy) % N) * N + (Math.floor(x * k * gx) % N)]), o = i * 4;
    d[o] = Math.min(255, (color[0] * (1 - worn) + 104 * worn) * light + 130 * shine); d[o + 1] = Math.min(255, (color[1] * (1 - worn) + 52 * worn) * light + 126 * shine); d[o + 2] = Math.min(255, (color[2] * (1 - worn) + 26 * worn) * light + 112 * shine); d[o + 3] = 255;
  }
  g.putImageData(out, 0, 0); g.setTransform(px, 0, 0, px, w / 2, h / 2); g.globalCompositeOperation = 'destination-out'; g.fill(path); // and the hole itself, with a soft edge
  return canvas;
}

export function createGaps(root) {
  const made = {}, busy = {}; let now = null, forced = 0;
  function make(kind) {
    const { lip, hole } = LOOKS[kind](), all = document.createElement('div'), svg = document.createElementNS(NS, 'svg');
    // The far side of the door, a hand's breadth on: between the two you see how thick it is.
    svg.setAttribute('viewBox', '-200 -100 400 200'); svg.setAttribute('aria-hidden', 'true'); const door = `M-400 -300H400V300H-400Z${hole}`, [r, g, b] = MADE[kind].color.map((v) => Math.round(v * 0.42));
    svg.innerHTML = `<path fill="rgb(${r},${g},${b})" fill-rule="evenodd" d="${door}"/>${line(hole, 'rgba(0,0,0,0.5)', 3.4)}${line(hole, lip, 1.3)}${line(hole, `rgb(${r * 2},${g * 2},${b * 2})`, 0.5)}`;
    all.append(svg); all.far = svg; all.style.display = 'none'; root.append(all);
    busy[kind] = paint(kind, innerHeight < 500 ? 3 : 5).then((canvas) => { all.append(canvas); all.near = canvas; });
    return all;
  }
  return {
    // Paints the doors of this building while the loading screen is up.
    async warm(kinds) { for (const kind of new Set(kinds)) { made[kind] ||= make(kind); await busy[kind]; } },
    // kind: which hole, or null when you are not in one. yaw, pitch: how far you have turned from straight out. reach: something is forcing its way in.
    update(dt, kind, yaw = 0, pitch = 0, reach = false) {
      if (kind !== now) { if (now) made[now].style.display = 'none'; if (kind) (made[kind] ||= make(kind)).style.display = ''; now = kind; root.hidden = !kind; forced = 0; }
      if (!kind) return;
      forced += ((reach ? 1 : 0) - forced) * (1 - Math.exp(-3 * dt));
      const x = Math.tan(yaw) * 38, y = Math.tan(pitch) * 38, [grow, sink] = BENT[kind] || [0.55, 0], k = 1 + forced * grow, shake = forced * 0.5, sx = (Math.random() - 0.5) * shake, sy = (Math.random() - 0.5) * shake;
      for (const [layer, far] of [[made[kind].far, 0.94], [made[kind].near, 1]]) if (layer) layer.style.transform = `translate3d(${((x + sx) * far).toFixed(2)}vh, ${((y + forced * sink + sy) * far).toFixed(2)}vh, 0) scale(${(k * far).toFixed(3)})`;
    },
  };
}
