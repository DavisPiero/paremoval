// The display on the front of the helmet: a little pixel screen that shows how its owner
// feels, like a virtual pet. pickMood() decides, createFace() draws. Looks only.
import * as THREE from 'three';

const W = 44, H = 26, CELL = 6; // screen pixels, and canvas pixels for each of those
const INK = { calm: '#d8fff0', good: '#a8ff8c', bad: '#ff6a5a', gold: '#ffd84a', cold: '#8fd0ff' };

// Little pictures, one character per pixel. Drawn mirrored for the right eye if `flip`.
const ART = {
  tall: ['.###.', '#####', '#####', '#####', '#####', '#####', '.###.'],
  wide: ['..###..', '.#####.', '#######', '##...##', '##...##', '##...##', '#######', '.#####.', '..###..'],
  shut: ['.......', '.......', '.......', '#######', '.......', '.......', '.......'],
  arc: ['.......', '..###..', '.#####.', '##...##', '#.....#', '.......', '.......'],
  sleep: ['.......', '.......', '#.....#', '##...##', '.#####.', '..###..', '.......'],
  squeeze: ['##.....', '.###...', '...###.', '.....##', '...###.', '.###...', '##.....'],
  cross: ['##...##', '###.###', '.#####.', '..###..', '.#####.', '###.###', '##...##'],
  angry: ['#......', '###....', '#####..', '#######', '#######', '.#####.', '..###..'],
  sly: ['.......', '.......', '#######', '#######', '.####..', '..##...', '.......'],
  sad: ['.....##', '...####', '..#####', '.######', '.######', '.#####.', '..###..'],
  dollar: ['...#...', '.######', '#..#...', '.#####.', '...#..#', '######.', '...#...'],
  swirlA: ['.#####.', '#.....#', '#.###.#', '#.#.#.#', '#.#...#', '#..####', '.#.....'],
  swirlB: ['.....#.', '####..#', '#...#.#', '#.#.#.#', '#.###.#', '#.....#', '.#####.'],
  smile: ['#.......#', '.#.....#.', '..#####..'],
  grin: ['#########', '#########', '.#######.', '..#####..'],
  flat: ['.#######.'],
  wobble: ['.##...##.', '#..#.#..#', '....#....'],
  oh: ['.###.', '#...#', '#...#', '.###.'],
  frown: ['..#####..', '.#.....#.', '#.......#'],
  puff: ['.##.', '#..#', '.##.'],
  z: ['####', '..#.', '.#..', '####'], drop: ['.#.', '.#.', '###', '###', '.#.'],
};

// mood: [ink, eyes, mouth or null]
const MOODS = {
  calm: ['calm', 'tall', null], smile: ['calm', 'tall', 'smile'], happy: ['good', 'arc', 'grin'], scared: ['calm', 'wide', 'wobble'],
  hurt: ['bad', 'squeeze', 'frown'], weak: ['bad', 'sad', 'wobble'], out: ['bad', 'cross', 'flat'], dizzy: ['cold', 'swirlA', 'wobble'],
  greedy: ['gold', 'dollar', 'grin'], asleep: ['cold', 'sleep', null], strain: ['calm', 'squeeze', 'puff'], sneaky: ['calm', 'sly', null],
  angry: ['bad', 'angry', 'flat'], whee: ['good', 'arc', 'oh'], chat: ['calm', 'tall', 'oh'], stern: ['gold', 'sly', 'flat'], tut: ['gold', 'sly', 'oh'], gloom: ['cold', 'sad', 'frown'], moan: ['cold', 'sad', 'oh'], effort: ['calm', 'angry', 'flat'],
};
export const MOOD_NAMES = Object.keys(MOODS);

// The most urgent feeling wins.
export function pickMood(f) {
  if (f.down) return 'out';
  if (f.hurt) return 'hurt';
  if (f.dizzy) return 'dizzy';
  if (f.sucking) return 'strain';
  if (f.zapping) return 'angry';
  if (f.scared) return 'scared';
  if (f.sliding) return 'whee';
  if (f.climbing || f.pushing) return 'effort';
  if (f.holding) return 'greedy';
  if (f.weak) return 'weak';
  if (f.pleased) return 'happy';
  if (f.crouched) return 'sneaky';
  if (f.idle > 25) return 'asleep';
  return f.idle > 2 && f.idle % 11 < 3 ? 'smile' : 'calm';
}

export function createFace() {
  const canvas = document.createElement('canvas');
  canvas.width = W * CELL; canvas.height = H * CELL;
  const g = canvas.getContext('2d'), map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const material = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, color: 0xd8d8d8 });
  let drawn = '', time = 0, blink = 2, shut = 0, nextLook = 1, look = [0, 0], mood = 'calm', since = 0;

  const dot = (x, y) => g.fillRect(x * CELL + 0.5, y * CELL + 0.5, CELL - 1, CELL - 1);
  // Middle of the picture at x, y.
  function stamp(name, x, y, flip = false) {
    const rows = ART[name], w = rows[0].length, left = Math.round(x - w / 2), top = Math.round(y - rows.length / 2);
    rows.forEach((row, j) => { for (let i = 0; i < w; i++) if (row[flip ? w - 1 - i : i] === '#') dot(left + i, top + j); });
  }
  function draw(eye, mouth, ink, dx, dy, extra) {
    g.fillStyle = '#03100c'; g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = '#0a1f18'; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) dot(x, y); // unlit pixels still show a little
    g.fillStyle = INK[ink];
    const high = mouth ? 10 : 13, same = eye === 'dollar' || eye.startsWith('swirl');
    stamp(eye, 14 + dx, high + dy); stamp(eye, 30 + dx, high + dy, !same);
    if (mouth) stamp(mouth, 22 + dx, 19 + Math.min(0, dy));
    if (extra) stamp(...extra);
    map.needsUpdate = true;
  }

  return {
    canvas, material, get mood() { return mood; }, get drawn() { return drawn; },
    // force: show this mood whatever happens (for pictures)
    update(dt, feelings, force = null) {
      time += dt; blink -= dt; nextLook -= dt; since += dt; shut = Math.max(0, shut - dt);
      const next = force || pickMood(feelings);
      // Hold each face a moment, so it never flickers between two.
      if (next !== mood && (since > 0.25 || next === 'hurt' || next === 'out')) { mood = next; since = 0; }
      if (blink < 0) { blink = 1.6 + Math.random() * 3.5; shut = 0.12; }
      if (nextLook < 0) { nextLook = 0.6 + Math.random() * 2; look = Math.random() < 0.45 ? [0, 0] : [Math.round((Math.random() - 0.5) * 6), Math.round((Math.random() - 0.5) * 3)]; }
      const beat = Math.floor(time * 6), [ink, art, mouth] = MOODS[mood];
      let eye = art, [dx, dy] = look, extra = null;
      if (shut > 0 && ['calm', 'smile', 'chat', 'gloom', 'scared', 'sneaky', 'weak'].includes(mood)) eye = 'shut';
      if (mood === 'dizzy') { eye = beat % 2 ? 'swirlA' : 'swirlB'; dx = [0, 1, 0, -1][beat % 4]; dy = 0; }
      if (mood === 'scared') { dx = beat % 2; dy = 0; }
      if (mood === 'hurt' || mood === 'strain') { dx = beat % 2 ? 1 : -1; dy = 0; }
      if (mood === 'sneaky') { dx = [-3, -3, 0, 3, 3, 0][Math.floor(time * 1.4) % 6]; dy = 0; }
      if (mood === 'greedy' || mood === 'happy' || mood === 'whee') { dx = 0; dy = beat % 4 < 2 ? 0 : -1; }
      if (mood === 'out' || mood === 'angry' || mood === 'effort') dx = dy = 0;
      if (mood === 'effort') extra = ['drop', 38, 7 + (beat % 6)];
      if (mood === 'asleep') { dx = dy = 0; extra = ['z', 35 + (beat % 8 > 3 ? 1 : 0), 7 - (beat % 8 > 3 ? 1 : 0)]; }
      const key = `${eye}.${mouth}.${ink}.${dx}.${dy}.${extra}`;
      if (key !== drawn) { drawn = key; draw(eye, mouth, ink, dx, dy, extra); }
    },
    dispose() { map.dispose(); material.dispose(); },
  };
}

// Your own face, for beside your health and on the pause screen. It feels what your friends
// see on your helmet; cur is your player state (see worker.js for theirs).
export function createSelf() {
  const face = createFace(), copied = new Map(); // which face each picture shows
  let dizzy = 0, squeeze = 0, pleased = 0, idle = 0, flung = false, was = null, rich = 0;
  return {
    get mood() { return face.mood; },
    update(dt, cur, { holding, scared, gain }, canvases) {
      if (was) {
        if (cur.landings !== was.landings && cur.landedSpeed > 9.5) dizzy = 1.6;
        if (cur.crouched !== was.crouched) squeeze = 0.32;
      }
      if (gain > rich) pleased = 1.8;
      rich = gain; was = cur;
      if (cur.carried) flung = true; else if (cur.grounded) flung = false;
      idle = Math.hypot(cur.vx, cur.vz) > 0.3 || holding || scared || cur.zapping || cur.crouched ? 0 : idle + dt;
      dizzy = Math.max(0, dizzy - dt); squeeze = Math.max(0, squeeze - dt); pleased = Math.max(0, pleased - dt);
      face.update(dt, { down: cur.out > 0, hurt: cur.hurt, dizzy: dizzy > 0, sucking: squeeze > 0, zapping: cur.zapping, scared, sliding: cur.mode === 'slide' || cur.carried || flung, climbing: cur.mode === 'climb', pushing: cur.pushing, holding, weak: cur.weak, pleased: pleased > 0 || cur.emote > 0, crouched: cur.crouched, idle });
      for (const c of canvases) {
        if (copied.get(c) === face.drawn || !c.clientWidth) continue; // nothing new, or not on screen. In this order: asking for its size makes the browser lay out the page
        if (c.width !== face.canvas.width) { c.width = face.canvas.width; c.height = face.canvas.height; copied.delete(c); }
        copied.set(c, face.drawn); c.getContext('2d').drawImage(face.canvas, 0, 0);
      }
    },
  };
}
