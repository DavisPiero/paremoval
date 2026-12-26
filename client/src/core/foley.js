// Decides which sound happens when, from what the game already knows: feet, falls, the beam,
// the cart, the elevator, the van, and above all where the monsters are.
import { CART } from '../../../shared/constants/game.js';
import { clearLine } from '../../../shared/sim/interact.js';

const FEET = { lodger: ['bare', 0.85, 0.8], matron: ['heel', 0.7, 0.7], foreman: ['slab', 1.25, 1], grub: ['squelch', 0.6, 0.75], mourner: ['sob', 6, 0.75] }; // sound, metres between, loudness
const AMBIENT = { house: ['groan', 'creak', 'knock'], hospital: ['drip', 'clang', 'groan'], construction: ['clang', 'groan', 'scrape'], tunnel: ['drip', 'groan', 'knock'], graveyard: ['whisper', 'groan', 'creak'] };
const any = (list) => list[Math.floor(Math.random() * list.length)], vary = (r = 0.08) => 1 + (Math.random() - 0.5) * 2 * r;

export function createFoley(sfx) {
  const beasts = new Map(), friends = new Map(), falls = new Map();
  let last = null, stride = 0, near = 0, beat = 0, ambient = 9, held = null, items = null, puff = 0, awake = null, ear = 0, lift = '';
  return {
    reset() { beasts.clear(); friends.clear(); falls.clear(); last = null; held = null; items = null; awake = null; lift = ''; },
    // One frame. Everything is as drawn, so sound and picture agree.
    update(dt, { sim, view, me, cur, feel, camera, yaw, monsters, others, cartSpeed, cartAt, liftScene, ride, zapping, calm, traps, items: flying = [] }) {
      sfx.listen(camera, yaw);
      const hidden = cur.hide >= 0, speed = Math.hypot(cur.vx, cur.vz), kind = view.stage.kind;

      // ---- You ----
      const foot = Math.floor(feel.stride / Math.PI);
      if (last) {
        if (foot !== stride && cur.grounded && cur.mode === 'walk' && speed > 0.8 && !cur.pushing && !cur.carried) sfx.play(speed > 5 ? 'stepHard' : 'step', { gain: cur.crouched ? 0.12 : speed > 5 ? 0.42 : 0.26, rate: vary(0.12) });
        if (cur.landings !== last.landings && cur.landedSpeed > 2.5) sfx.play('thud', { gain: Math.min(0.8, cur.landedSpeed * 0.07), rate: vary() });
        if (last.grounded && !cur.grounded && cur.vy > 3) sfx.play('jump', { gain: 0.25, rate: vary() });
        if (cur.mode === 'climb' && last.mode !== 'climb') sfx.play('jump', { gain: 0.35, rate: 0.8 });
        if (cur.health < last.health - 1) { sfx.play('hurt', { gain: 0.8 }); sfx.play('sting', { gain: 0.95 }); }
        if (hidden && last.hide < 0) { sfx.play('creak', { gain: 0.4, rate: 1.3 }); setTimeout(() => sfx.play('clang', { gain: 0.4 }), 430); }
        if (!hidden && last.hide >= 0) sfx.play('clang', { gain: 0.5, rate: 1.1 });
        if (cur.pushing !== last.pushing) sfx.play('stow', { gain: 0.25, rate: 0.8 });
      }
      stride = foot;
      if (cur.mode === 'slide' && cur.grounded) sfx.loop('slide', Math.min(0.4, speed * 0.05), { rate: 0.7 + speed * 0.05 });
      if (zapping) sfx.loop('zap', 0.34);
      puff += ((speed > 5.5 ? 1 : 0) - puff) * dt * (speed > 5.5 ? 0.22 : 0.3);

      // ---- Carrying ----
      const mine = view.items.find((i) => i.by === me), now = new Map(view.items.map((i) => [i.id, i]));
      if (mine) sfx.loop('beam', 0.13, { rate: 0.94 + Math.min(0.25, speed * 0.03) });
      if (items) {
        if (mine && held !== mine.id) sfx.play('grab', { gain: 0.4 });
        if (!mine && held !== null && now.get(held)?.slot < 0) sfx.play('drop', { gain: 0.3 });
        for (const [id, i] of now) if (i.slot >= 0 && (items.get(id) ?? i.slot) < 0) sfx.play('stow', { at: [view.cart.x, 0.6, view.cart.z], gain: 0.5, rate: vary() });
      }
      for (const { what, at } of traps?.events || []) {
        if (what === 'throw') sfx.play('jump', { at, gain: 0.4, rate: 1.3 }); else if (what === 'land') sfx.play('clang', { at, gain: 0.5, rate: 1.5 });
        else if (what === 'open') sfx.play('gate', { at, gain: 0.35, rate: 1.9 }); else if (what === 'pull') sfx.play('scream', { at, gain: 0.8, rate: 0.75, reach: 34 });
        else { sfx.play('trap', { at, gain: 0.9 }); sfx.play('clang', { at, gain: 0.8, rate: 0.9 }); }
      }
      for (const t of view.traps) sfx.loop('zap', 0.3, { at: [t.x, 0.5, t.z], rate: 0.6, key: `trap${t.id}` });
      // Thrown things land with a bump.
      for (const i of flying) {
        const f = falls.get(i.id) || { y: i.y, v: 0 }, v = dt > 0 ? (i.y - f.y) / dt : 0;
        if (!i.by && i.slot < 0 && f.v < -2 && v > -0.3) sfx.play('thud', { at: [i.x, i.y, i.z], gain: Math.min(0.7, -f.v * 0.07), rate: vary(0.1) + 0.3 });
        falls.set(i.id, { y: i.y, v });
      }
      if (cur.wind === 0 && last?.wind > 0.02 && held !== null && !mine) sfx.play('jump', { gain: 0.25 + last.wind * 0.3, rate: 1.25 });
      held = mine ? mine.id : null; items = new Map(view.items.map((i) => [i.id, i.slot]));
      if (cartAt && cartSpeed > 0.2) sfx.loop('cart', Math.min(0.5, cartSpeed * 0.12), { at: [cartAt.x, CART.bed, cartAt.z], rate: 0.6 + cartSpeed * 0.1 });

      // ---- Friends ----
      for (const o of others) {
        const s = o.state, f = friends.get(o.id) || { d: 0 }, v = Math.hypot(s.vx, s.vz);
        f.d += v * dt;
        if (f.d > 0.85 + v * 0.1 && s.grounded) { f.d = 0; if (!s.crouched) sfx.play(v > 5 ? 'stepHard' : 'step', { at: [s.x, s.y, s.z], gain: 0.5, rate: vary(0.12), reach: 16 }); }
        if (s.zapping) sfx.loop('zap', 0.5, { at: [s.x, s.y + 1, s.z], key: `zap${o.id}`, reach: 18 });
        friends.set(o.id, f);
      }

      // ---- Them ----
      near = 0;
      ear -= dt;
      const listen = ear <= 0; if (listen) ear = 0.2;
      for (const m of monsters) {
        const b = beasts.get(m.id) || { d: 0, state: m.state, wall: 1, growl: 6 + Math.random() * 8, for: 0 }, at = [m.x, m.y + 1, m.z], d = Math.hypot(m.x - cur.x, m.z - cur.z), [foot_, metres, loud] = FEET[m.kind];
        if (listen) b.wall = clearLine(sim, { x: camera.position.x, y: camera.position.y, z: camera.position.z }, { x: m.x, y: m.y + 1, z: m.z }) ? 0 : 0.75;
        near = Math.max(near, 1 - d / 13);
        b.d += m.speed * dt; b.for += dt;
        if (b.d > metres) { b.d = 0; sfx.play(foot_, { at: [m.x, m.y, m.z], gain: loud * (m.state === 'hunt' ? 1.25 : 0.9), rate: vary(0.1), wall: b.wall, reach: 22 }); }
        if (m.state !== b.state) {
          if (m.state === 'notice') { sfx.play('scream', { at, gain: 1, rate: { grub: 0.8, foreman: 0.55, mourner: 1.2 }[m.kind] || 1, wall: b.wall, reach: 34 }); if (d < 14 && !b.wall) sfx.play('sting', { gain: 0.55 }); }
          if (m.state === 'reach') sfx.play('creak', { at, gain: 0.95, rate: 0.7 });
          if (m.state === 'lurk') sfx.play('scrape', { at, gain: 0.8 });
          if (m.state === 'dazed') sfx.play('growl', { at, gain: 0.9, rate: 0.6 });
          if (m.state === 'reel') sfx.play('scream', { at, gain: 0.8, rate: 1.35 });
          b.state = m.state; b.for = 0;
        }
        if ((b.growl -= dt * (m.state === 'lurk' ? 3 : m.state === 'hunt' ? 1.6 : 1)) < 0 && m.state !== 'dazed') { b.growl = 7 + Math.random() * 12; sfx.play(m.kind === 'mourner' ? 'whisper' : any(['growl', 'growl', 'whisper']), { at, gain: 0.8, rate: vary(0.15), wall: b.wall, reach: 17 }); }
        beasts.set(m.id, b);
      }

      // ---- Your nerves ----
      const fear = Math.max(0, near), hunted = monsters.some((m) => (m.state === 'hunt' || m.state === 'reach' || m.state === 'lurk') && Math.hypot(m.x - cur.x, m.z - cur.z) < 16);
      const breath = Math.max(hidden ? 0.1 + fear * 0.3 : 0, puff * 0.32, fear * 0.2 - 0.05);
      if (breath > 0.02 && !(cur.out > 0)) sfx.loop('breath', breath, { rate: 0.85 + puff * 0.6 + (hunted ? 0.35 : 0) });
      if (fear > 0.25 && (beat -= dt) < 0) { beat = hunted ? 0.52 : 1 - fear * 0.35; sfx.play('heart', { gain: 0.25 + fear * 0.7 }); }

      // ---- The place ----
      if (kind === 'site') {
        sfx.loop('drone', (calm ? 0.1 : 0.17) + fear * 0.12, { rate: 1 - fear * 0.08 });
        if ((ambient -= dt) < 0) {
          ambient = (calm ? 16 : 9) + Math.random() * 18;
          const a = Math.random() * 6.28, far = 9 + Math.random() * 8;
          sfx.play(any(AMBIENT[view.stage.site]), { at: [cur.x + Math.cos(a) * far, 1.5, cur.z + Math.sin(a) * far], gain: 0.7, rate: vary(0.25), wall: 0.5 });
        }
        const s = view.site;
        if (awake === false && s.awake) sfx.play('howl', { gain: 0.75 });
        awake = !!s.awake;
        if (lift && s.lift.phase !== lift && s.lift.phase === 'leaving') sfx.play('buzzer', { gain: 0.5 });
        lift = s.lift.phase;
        const { lever } = sim.level.lift, at = [lever[0] - 1.3, 1.5, lever[2]];
        if (liftScene?.event === 'ding') { sfx.play('ding', { at, gain: 0.7 }); sfx.play('gate', { at, gain: 0.7 }); }
        if (liftScene?.event === 'gate') sfx.play('gate', { at, gain: 0.8 });
        if (liftScene?.moving > 0.05) sfx.loop('lift', 0.32 * liftScene.moving, { rate: 0.6 + 0.4 * liftScene.moving });
        if (lift === 'leaving') { const beep = Math.floor(s.lift.left * 1.5); if (beep !== this.beep) { this.beep = beep; sfx.play('ding', { at, gain: 0.55, rate: 0.72, reach: 40 }); } }
      } else if (kind === 'van') {
        sfx.loop('engine', 0.42);
        if (ride?.bumped) sfx.play('bump', { gain: 0.3 + ride.bumped * 0.35, rate: vary() });
      } else if (kind === 'hq') sfx.loop('drone', 0.035, { rate: 1.5 });
      last = cur;
      return fear;
    },
  };
}
