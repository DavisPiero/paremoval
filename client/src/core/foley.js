// Decides which sound happens when, from what the game already knows: feet, falls, the beam,
// the cart, the elevator, the van, and above all where the monsters are. What a building does when
// nobody is there is in unease.js.
import { CART } from '../../../shared/constants/game.js';
import { MONSTERS } from '../../../shared/constants/goods.js';
import { VOICES, voiceFile } from '../../../shared/constants/voices.js';
import { clearLine } from '../../../shared/sim/interact.js';
import { SOUNDS } from './sounds.js';
import { createUnease } from './unease.js';

// Their steps: sound, metres between two of them walking, loudness, metres running. The metres are half a round of the walk and run in
// client/public/monsters, so you hear a foot when you see it land.
const FEET = { lodger: ['lodgerStep', 0.87, 0.85, 1.8], matron: ['matronStep', 0.57, 0.9, 1.5], nun: ['nunStep', 0.9, 0.75, 1.9], foghorn: ['foghornStep', 0.67, 1.3, 1.56], mascot: ['mascotStep', 0.46, 1, 1.25], rerun: ['rerunStep', 0.47, 0.85, 1.25], exhibit: ['exhibitStep', 0.65, 1.05, 1.5], grub: ['grubStep', 0.4, 0.75, 0.8], dweller: ['dwellerStep', 0.49, 0.9, 1.3], wendigo: ['wendigoStep', 0.75, 1.05, 1.75], clown: ['clownStep', 0.55, 0.95, 1.15], yeti: ['yetiStep', 0.77, 1.25, 1.7], stowaway: ['stowawayStep', 0.42, 0.75, 0.8], landlord: ['landlordStep', 0.67, 1.2, 1.45] };
const SAY = { dark: [1.4, 60], noise: [1.4, 40], lost: [1.3, 40], locker: [1.6, 28] }; // what it says: how loud, how far (m); anything else 1.5, 34
const AIR = { house: 'airHouse', hospital: 'airHospital', construction: 'airConstruction', tunnel: 'airTunnel', graveyard: 'airGraveyard', arcade: 'airArcade', theatre: 'airTheatre', museum: 'airMuseum', fair: 'airFair', snow: 'airSnow', ship: 'airShip', underworld: 'airUnderworld' };
const ECHO = { house: 0.07, hospital: 0.22, construction: 0.16, tunnel: 0.34, graveyard: 0.04, arcade: 0.12, theatre: 0.24, museum: 0.3, fair: 0.08, snow: 0.06, ship: 0.26, underworld: 0.36, hq: 0.13, van: 0.02 };
// What your boots sound like on each material. Everything else is hard floor.
const STEP = { boards: 'stepWood', parquet: 'stepWood', wood: 'stepWood', carpet: 'stepWood', earth: 'stepGravel', soil: 'stepGravel', rock: 'stepGravel', snow: 'stepSnow' };
const TRAP = { throw: ['jump', 0.4, 1.3], land: ['trapSet', 0.75, 1], snap: ['trapSnap', 1, 1], morph: ['trapMorph', 0.9, 1], close: ['trapMorph', 0.7, 1.35], pull: ['trapSuck', 0.9, 1], shut: ['trapShut', 1, 1] };
// Each weapon as it goes off: sound, how loud in your own hands, how far friends hear it (m).
const SHOT = { pistol: ['gunPistol', 0.85, 44], smg: ['gunSmg', 0.62, 44], rifle: ['gunRifle', 0.72, 52], minigun: ['gunMinigun', 0.56, 54], shotgun: ['gunShotgun', 1.25, 62], deagle: ['gunDeagle', 1.2, 62], sniper: ['gunSniper', 1.35, 90], taser: ['gunTaser', 0.95, 32], foam: ['gunFoam', 0.95, 28], staff: ['staffShot', 0.95, 40], nail: ['nailShot', 0.95, 34], launcher: ['launch', 1.1, 50] };
const DUCK = { shotgun: 0.7, deagle: 0.65, sniper: 0.85, launcher: 0.6, pistol: 0.25, rifle: 0.2 }; // how much a bang drowns out everything else for a moment
const HEARD = { hit: ['boltHit', 0.8, 30], thump: ['boneHit', 1.1, 32], boom: ['staffBoom', 1.5, 70], nail: ['nailIn', 1.1, 40], slam: ['slam', 1, 45],
  taserHit: ['taserHit', 1.1, 32], foamSet: ['foamSet', 0.9, 24], foamRip: ['foamSet', 1.2, 30], mineSet: ['mineSet', 0.8, 16], mineClick: ['mineClick', 0.7, 14], mineBang: ['mineBang', 2.2, 130], lure: ['lure', 1.5, 46], scoop: ['scoop', 0.6, 14], wallkick: ['wallkick', 0.7, 22], tock: ['tock', 0.7, 24] };
// Place things: sound, gain, how far (m), rate.
const GEAR = { lure: ['lure', 1.5, 46], sit: ['stow', 0.4, 8, 0.8], boot: ['breaker', 0.7, 14, 1.5], fault: ['static', 1, 16], no: ['no', 0.7, 14], shutter: ['gate', 1.4, 40, 1.2], unshut: ['gate', 0.9, 28, 1.5], bang: ['clang', 1.5, 40, 0.6], key: ['tick', 0.9, 10, 0.7], vault: ['gate', 1.3, 30, 0.75], wrong: ['buzzer', 1.6, 60, 0.7], fuse: ['breaker', 1.4, 60], dead: ['brown', 1.5, 70, 0.7], read: ['ding', 0.45, 8, 1.4], scoop: ['scoop', 0.6, 14], tock: ['tock', 0.7, 24], secret: ['gate', 1.2, 26, 1.15], wheel: ['stow', 0.7, 16], vent: ['locker', 0.8, 14, 1.2], ventback: ['clang', 0.5, 14], skitter: ['stowawayTalk', 1.4, 20, 1.3], breaker: ['breaker', 1.4, 60], desk: ['lampOut', 1.2, 30, 0.6], bell: ['bigBell', 1.8, 120], glass: ['glass', 1.4, 45], board: ['scrape', 0.4, 12, 1.5], ferrybell: ['ding', 1, 50, 0.55], charon: ['charon', 1.5, 22], ball: ['jump', 0.5, 14, 1.3], splat: ['splat', 0.9, 26], burn: ['burn', 1.5, 55], hands: ['hands', 0.9, 18],
  shove: ['stow', 1, 20, 0.7], bonk: ['clang', 0.35, 20, 0.8], crash: ['clang', 1.2, 48, 0.62], ram: ['bump', 1.3, 32, 0.8] };
const any = (list) => list[Math.floor(Math.random() * list.length)], vary = (r = 0.08) => 1 + (Math.random() - 0.5) * 2 * r;

export function createFoley(sfx) {
  const unease = createUnease(sfx, FEET), beasts = new Map(), friends = new Map(), falls = new Map();
  let elbow = 0, last = null, stride = 0, near = 0, beat = 0, held = null, items = null, ear = 0, lift = '', alarm = 0, squeak = 3, inHand = null, flat = false, chimed = false, swings = new Map(), quiet = 0, shock = 0, tuned = false, duck = 0, talk = 0, kinds = '', wasHunted = false, wasNear = 0, spin = 0;
  // It has seen you. A door slammed on your nerves if you can tell, and then the roar, which goes where it goes.
  function roar(id, kind, at, { near = false, wall = 0 } = {}) {
    const b = beasts.get(id) || {}; if (b.roared > 0) return; b.roared = 4;
    if (near && shock <= 0) { shock = 7; sfx.play('sting', { gain: 1.15, over: true }); }
    setTimeout(() => sfx.speak(id, `${kind}Roar`, { at, gain: 1.9, rate: vary(0.03), wall: wall * 0.7, reach: 64 }), near ? 110 : 0);
  }
  return {
    reset() { beasts.clear(); friends.clear(); falls.clear(); last = null; held = null; items = null; lift = ''; alarm = null; chimed = false; inHand = null; swings.clear(); quiet = shock = spin = wasNear = 0; wasHunted = tuned = false; talk = 0; kinds = ''; unease.reset(); },
    unease,
    // One frame. Everything is as drawn, so sound and picture agree.
    update(dt, { sim, view, me, cur, feel, camera, yaw, monsters, inside, others, cartSpeed, cartAt, liftScene, ride, gear, calm, traps, items: thrown = [], news = [], shots, arm, ground = () => '' }) {
      sfx.listen(camera, yaw);
      const hidden = cur.hide >= 0, speed = Math.hypot(cur.vx, cur.vz), kind = view.stage.kind, soft = (x, z) => (kind === 'site' && view.stage.site === 'graveyard' ? 'stepGrass' : STEP[ground(x, z)]);
      sfx.echo = ECHO[kind === 'site' ? view.stage.site : kind] || 0.1;

      // ---- What they do to you, and what the building does by itself (unease.js) ----
      const walking = cur.grounded && speed > 0.8 && !hidden;
      if (unease.hear(news, { sim, me, cur, yaw })) shock = 9;
      unease.update(dt, { sim, cur, yaw, site: kind === 'site' ? view.stage.site : null, walking, hunted: wasHunted, calm, fear: wasNear, step: soft(cur.x, cur.z) || 'step', airs: AIR[view.stage.site] });
      const mute = unease.mute;

      // ---- You ----
      const foot = Math.floor(feel.stride / Math.PI);
      if (last) {
        if (foot !== stride && cur.grounded && cur.mode === 'walk' && speed > 0.8 && !cur.pushing && !cur.carried) { sfx.play(soft(cur.x, cur.z) || (speed > 5 ? 'stepHard' : 'step'), { gain: cur.crouched ? 0.12 : speed > 5 ? 0.45 : 0.28, rate: vary(0.12), over: mute }); unease.stepped(); }
        if (cur.landings !== last.landings && cur.landedSpeed > 2.5) sfx.play('thud', { gain: Math.min(0.8, cur.landedSpeed * 0.07), rate: vary() });
        if (last.grounded && !cur.grounded && cur.vy > 3) sfx.play('jump', { gain: 0.25, rate: vary() });
        if (cur.mode === 'climb' && last.mode !== 'climb') sfx.play('jump', { gain: 0.35, rate: 0.8 });
        if (cur.health < last.health - 1) { sfx.play('hurt', { gain: 0.8 }); sfx.play('sting', { gain: 1.1, over: true }); }
        if (hidden && last.hide < 0) { sfx.play('creak', { gain: 0.4, rate: 1.3 }); setTimeout(() => sfx.play('locker', { gain: 0.5 }), 430); }
        if (!hidden && last.hide >= 0) sfx.play('locker', { gain: 0.6, rate: 1.1 });
        if (cur.pushing !== last.pushing) sfx.play('stow', { gain: 0.3, rate: 0.85 });
        if (cur.health > last.health + 8) sfx.play('heal', { gain: 0.5 });
      }
      stride = foot;
      if (cur.mode === 'slide' && cur.grounded) sfx.loop('slide', Math.min(0.4, speed * 0.05), { rate: 0.7 + speed * 0.05 });

      // ---- Weapons: yours in your head, everybody else's where they stand ----
      if (arm !== inHand && inHand !== null && arm) sfx.play('gunDraw', { gain: 0.22, rate: vary() });
      inHand = arm || '';
      if (cur.flat && !flat && arm !== 'mask') sfx.play('gunEmpty', { gain: 0.45 });
      flat = cur.flat;
      if (cur.spin > 0.02) sfx.loop('spin', 0.05 + cur.spin * 0.13, { rate: 0.5 + cur.spin * 0.7 });
      if (cur.dig && !cur.dig.vent) sfx.loop('drill', 0.4, { rate: 0.8 });
      if (cur.dig?.vent && (elbow -= dt) < 0) { elbow = 0.34 + Math.random() * 0.1; sfx.play('duct', { gain: 0.4, rate: vary(0.12) }); }
      // What the place itself is doing (scenes/gear.js, shared/sim/places.js).
      for (const [what, name, ...e] of news) if (what === 'gear' && GEAR[name]) { const [sound, gain, reach, rate = 1] = GEAR[name]; sfx.play(sound, { at: [e[0], e[1] + 0.3, e[2]], gain, reach, rate: name === 'charon' ? 1 : vary(0.06) * rate, take: name === 'charon' ? e[3] : undefined, over: reach > 60 }); }
      for (const o of gear?.heard || []) { const at = o.near ? o.near(cur) : o.at; sfx.loop(o.name, o.gain * (cur.ride ? 1.2 : 1), { at, reach: o.reach, key: `${o.name}${at.map(Math.round)}`.slice(0, o.near ? o.name.length : 40) }); }
      if (cur.ride?.going && (elbow -= dt) < 0) { elbow = 1.5; sfx.play('oar', { gain: 0.6, rate: vary() }); }
      for (const [what, ...e] of news) {
        const own = e[0] === me, who = own ? null : others.find((o) => o.id === e[0])?.state, at = who ? [who.x, who.y + 1.2, who.z] : null;
        if (what === 'shot') { const s = SHOT[e[1]], eye = e[3]; if (s) sfx.play(s[0], { at: own ? null : [eye.x, eye.y, eye.z], gain: own ? s[1] : s[1] * 1.4, rate: vary(0.05), reach: s[2], over: own }); if (own && DUCK[e[1]]) duck = Math.max(duck, DUCK[e[1]]); }
        else if (own || who) { if (what === 'swing') sfx.play(e[1] === 'horn' ? 'hornSwing' : 'swing', { at, gain: e[1] === 'horn' ? 1 : 0.7, rate: vary() }); else if (what === 'mask') sfx.play('maskOn', { at, gain: 0.6 }); else if (what === 'dig' || what === 'rise') sfx.play('scrape', { at, gain: 0.6, rate: 0.7 }); }
        else if (HEARD[what]) { const [name, gain, reach] = HEARD[what], horn = what === 'thump' && e[0] === 'horn'; sfx.play(horn ? 'hornHit' : name, { at: e.slice(1, 4), gain: horn ? 2 : gain, rate: vary(horn ? 0.04 : 0.08) * (what === 'foamRip' ? 1.5 : 1), reach: horn ? 120 : reach, over: horn || what === 'mineBang' }); if ((horn || what === 'mineBang') && Math.hypot(e[1] - cur.x, e[3] - cur.z) < 14) duck = 1; if (what === 'boom' && Math.hypot(e[1] - cur.x, e[3] - cur.z) < 9) duck = Math.max(duck, 0.8); }
      }
      for (const [name, gain, at] of shots?.heard || []) sfx.play(name, { at, gain, rate: vary(0.15), reach: name === 'casing' ? 9 : 24 });
      if (duck > 0.02) { sfx.hush(1 - duck * 0.8); duck *= Math.exp(-4.5 * dt); } else duck = 0;
      if (!chimed && view.ancient === 'hidden' && view.site?.lift.phase === 'open') { chimed = true; sfx.play('ancient', { gain: 0.7 }); }

      // ---- Carrying ----
      const mine = view.items.find((i) => i.by === me), now = new Map(view.items.map((i) => [i.id, i]));
      if (mine) sfx.loop('beam', 0.13, { rate: 0.94 + Math.min(0.25, speed * 0.03) });
      if (items) {
        if (mine && held !== mine.id) sfx.play('grab', { gain: 0.4 });
        if (!mine && held !== null && now.get(held)?.slot < 0) sfx.play('drop', { gain: 0.3 });
        for (const [id, i] of now) if (i.slot >= 0 && (items.get(id) ?? i.slot) < 0) sfx.play('stow', { at: [view.cart.x, 0.6, view.cart.z], gain: 0.5, rate: vary() });
      }
      for (const { what, at } of traps?.events || []) { const [name, gain, rate] = TRAP[what]; sfx.play(name, { at, gain, rate, reach: what === 'snap' ? 40 : 26 }); }
      for (const t of view.traps) if (t.state === 'sprung') sfx.loop('zap', 0.45, { at: [t.x, 0.5, t.z], rate: 0.7, key: `trap${t.id}` });
      // A trap went off somewhere: everybody hears it, and from which side.
      const rang = view.alarm?.n || 0;
      if (alarm !== null && rang > alarm) sfx.play('trapAlarm', { at: [view.alarm.x, 1, view.alarm.z], gain: 0.9, reach: 90 });
      alarm = rang;
      // Thrown things land with a bump.
      for (const i of thrown) {
        const f = falls.get(i.id) || { y: i.y, v: 0 }, v = dt > 0 ? (i.y - f.y) / dt : 0;
        if (!i.by && i.slot < 0 && f.v < -2 && v > -0.3) sfx.play('thud', { at: [i.x, i.y, i.z], gain: Math.min(0.7, -f.v * 0.07), rate: vary(0.1) + 0.3 });
        // Somebody in a can is waking up: it knocks, and faster, until it is out.
        let knock = f.knock ?? 0; if (i.burst > 0 && i.burst < 40 && (knock -= dt) < 0) { const k = i.burst / 40; knock = 0.13 + 1.9 * k * k * vary(0.4); sfx.play('canRattle', { at: [i.x, i.y, i.z], gain: 1.1 - 0.7 * k, rate: vary(0.08), reach: 20 }); }
        falls.set(i.id, { y: i.y, v, knock });
      }
      if (cur.wind === 0 && last?.wind > 0.02 && held !== null && !mine) sfx.play('jump', { gain: 0.25 + last.wind * 0.3, rate: 1.25 });
      held = mine ? mine.id : null; items = new Map(view.items.map((i) => [i.id, i.slot]));
      if (cartAt && cartSpeed > 0.15) {
        const at = [cartAt.x, CART.bed, cartAt.z], load = view.items.filter((i) => i.slot >= 0).length;
        sfx.loop('cart', Math.min(0.42, 0.08 + cartSpeed * 0.085), { at, rate: 0.72 + cartSpeed * 0.07 });
        if (load) sfx.loop('basket', Math.min(0.3, cartSpeed * 0.03 * (1 + load * 0.25)), { at, rate: 0.85 + cartSpeed * 0.04 });
        if ((squeak -= dt * cartSpeed) < 0) { squeak = 7 + Math.random() * 16; sfx.play('wheel', { at, gain: 0.16, rate: vary(0.1) }); } // now and then, not with every turn
      }
      // Doors: a creak as one swings, a knock as it falls shut.
      for (const l of sim.leaves || []) {
        const w = swings.get(l), v = w === undefined ? 0 : (l.angle - w.angle) / Math.max(dt, 0.001), quiet = w?.quiet > 0 ? w.quiet - dt : 0;
        if (w && w.angle === l.angle && !quiet) { w.quiet = 0; continue; } // most doors, most of the time
        const at = [l.hx, 1.2, l.hz]; let next = quiet;
        if (w && w.angle === 0 && l.angle !== 0) { sfx.play(Math.abs(v) > 3 ? 'doorSlam' : 'door', { at, gain: 0.5, rate: vary(), reach: 18 }); next = 0.8; }
        else if (w && w.angle !== 0 && l.angle === 0) { sfx.play('door', { at, gain: 0.45, rate: 0.9, reach: 18 }); next = 0.8; }
        else if (!quiet && Math.abs(v) > 0.4 && Math.abs(v) < 2.5) { sfx.play('creak', { at, gain: 0.3, rate: vary(0.15), reach: 14 }); next = 2.5; }
        if (w) { w.angle = l.angle; w.quiet = next; } else swings.set(l, { angle: l.angle, quiet: next });
      }

      // ---- Friends ----
      for (const o of others) {
        const s = o.state, f = friends.get(o.id) || { d: 0 }, v = Math.hypot(s.vx, s.vz);
        f.d += v * dt;
        if (f.d > 0.85 + v * 0.1 && s.grounded) { f.d = 0; if (!s.crouched) sfx.play(soft(s.x, s.z) || (v > 5 ? 'stepHard' : 'step'), { at: [s.x, s.y, s.z], gain: 0.5, rate: vary(0.12), reach: 16 }); }
        if (s.dig && !s.dig.vent) sfx.loop('drill', 0.5, { at: [s.x, s.y + 0.5, s.z], key: `drill${o.id}`, reach: 22 });
        friends.set(o.id, f);
      }

      // ---- Them ----
      near = 0;
      shock -= dt; let creeping = false;
      ear -= dt;
      const listen = ear <= 0; if (listen) ear = 0.2;
      // Whoever is about has its own sounds (sound.js): fetched for the building, and for anybody who turns up later.
      const about = [...new Set(monsters.map((m) => m.kind))].sort().join(); if (about && about !== kinds) { kinds = about; sfx.cast(about.split(','), true); }
      for (const [what, id, kind, ...e] of news) {
        const m = monsters.find((o) => o.id === id), b = beasts.get(id); if (m?.ghost) continue;
        if (what === 'roar') roar(id, kind, e.slice(0, 3), { near: Math.hypot(e[0] - cur.x, e[2] - cur.z) < 18 && (!b?.wall || ['notice', 'hunt'].includes(m?.state)), wall: b?.wall });
        else if (what === 'say' && VOICES[kind]) { const line = { name: voiceFile(kind, e[0], e[1]), at: e.slice(2, 5), moment: e[0], left: 7 }; if (b) b.line = line; else sfx.speak(id, line.name, { at: line.at, gain: 1.6, reach: 40, wall: 0.4 }); }
      }
      talk = 0;
      for (const m of monsters) {
        const b = beasts.get(m.id) || { d: 0, state: m.state, wall: 1, growl: 6 + Math.random() * 8, snarl: 1.2, for: 0 }, at = [m.x, m.y + 1, m.z], d = Math.hypot(m.x - cur.x, m.z - cur.z), [foot_, walks, loud, runs] = FEET[m.kind], is = MONSTERS[m.kind];
        // A sighting (m.ghost) makes next to no sound, and nothing in you answers to it.
        const ghost = !!m.ghost, down = m.state === 'fake' || m.state === 'dazed', metres = walks + (runs - walks) * Math.min(1, Math.max(0, (m.speed - is.walk) / Math.max(0.5, is.run - is.walk)));
        if (listen) b.wall = clearLine(sim, { x: camera.position.x, y: camera.position.y, z: camera.position.z }, { x: m.x, y: m.y + 1, z: m.z }) ? 0 : 0.75;
        const still = m.state === 'boo' || m.state === 'scare', after = ['notice', 'hunt', 'reach', 'lurk', 'windup', 'charge', 'emerge', 'gloat'].includes(m.state);
        // Your heart does not know more than you do: one that you cannot see and that is not after you hardly counts, and one that stands behind you not at all.
        const ahead = !b.wall && (m.x - cur.x) * -Math.sin(yaw) + (m.z - cur.z) * -Math.cos(yaw) > d * 0.35;
        if (!ghost && !down && (!still || m.state === 'scare')) near = Math.max(near, (1 - d / 13) * (after || ahead || m.state === 'scare' ? 1 : 0.35));
        b.d += m.speed * dt; b.for += dt;
        // Creeping up on you it makes no sound at all, and neither does anything else.
        const creep = m.state === 'creep'; if (creep && d < 14) creeping = true;
        if (foot_ && (creep || still || down || m.speed < 0.05)) b.d = 0;
        if (foot_ && b.d > metres) { // left, right, each from its own side, never the same one twice running. After you: harder, and heard from much further.
          b.d = 0; b.foot = b.foot ? 0 : 1; const chase = !ghost && (m.state === 'hunt' || m.state === 'charge'), side = (b.foot ? 0.24 : -0.24) * (is.heavy ? 1.4 : 1), n = b.takes ||= [-1, -1], pick = (n[b.foot] + 1 + Math.floor(Math.random() * 3)) % 5; n[b.foot] = pick;
          sfx.play(foot_, { at: [m.x + side * Math.cos(m.yaw || 0), m.y, m.z - side * Math.sin(m.yaw || 0)], take: pick * 2 + b.foot, gain: loud * (ghost ? 0.3 : chase ? 1.5 : 0.95), rate: vary(0.06) * (chase ? 0.95 : 1), wall: b.wall, reach: ghost ? 13 : chase ? 38 : 24 });
        }
        if (ghost) { b.state = m.state; beasts.set(m.id, b); continue; }
        // What it says: one thing at a time, out of its mouth, wherever that is by now. A roar is finished first.
        b.roared -= dt; const loudly = sfx.mouth(m.id, at, b.wall * 0.7);
        if (down && loudly) sfx.shut(m.id);
        if (b.line && (b.line.left -= dt) < 0) b.line = null;
        if (b.line && !down && (loudly ? b.roared > 0 && b.roared < 1.2 : !(b.roared > 3.5))) { const [gain, reach] = SAY[b.line.moment] || [1.5, 34]; sfx.speak(m.id, b.line.name, { at, gain, reach, wall: b.wall * 0.7, die: loudly > 0 }); b.line = null; b.spoke = 3; b.growl = Math.max(b.growl, 5); }
        const speaking = (b.spoke = (b.spoke || 0) - dt) > 0 || loudly > 0; let humming = 0; if (speaking) talk = Math.max(talk, loudly);
        if (m.state !== b.state) {
          if (m.state === 'notice') {
            // Foghorn's siren is heard in the whole building. Anybody close gets the shock as well.
            if (m.kind === 'foghorn') sfx.play('siren', { at: d < 18 ? null : at, gain: d < 18 ? 1.5 - d * 0.04 : 1.3, reach: 110, over: true });
            beasts.set(m.id, b); roar(m.id, m.kind, at, { near: d < 18 && (!b.wall || d < 9), wall: b.wall }); // (nothing happens if it has just told us itself)
            if ((m.kind === 'matron' || m.kind === 'nun') && !b.bare) { b.bare = true; setTimeout(() => sfx.play('rip', { at, gain: 1.1, reach: 24 }), 320); }
          }
          if (m.state === 'emerge') { sfx.play(m.kind === 'clown' ? 'spring' : 'emerge', { at, gain: 1.3, reach: 34, over: true }); beasts.set(m.id, b); roar(m.id, m.kind, at, { near: d < 12 }); }
          if (m.state === 'windup') { sfx.play('scrape', { at, gain: 1, rate: 1.2, reach: 30 }); sfx.play(`${m.kind}Talk`, { at, gain: 1.2, rate: 1.1, reach: 30 }); }
          if (m.state === 'charge') sfx.speak(m.id, `${m.kind}Call`, { at, gain: 1.3, rate: 1.15, reach: 38, over: true });
          if (m.state === 'reach') sfx.play('creak', { at, gain: 0.95, rate: 0.7 });
          if (m.state === 'lurk') sfx.play('scrape', { at, gain: 0.8 });
          if (m.state === 'snared') sfx.speak(m.id, `${m.kind}Call`, { at, gain: 1.4, rate: 1.05, wall: b.wall, reach: 45 });
          // Really out, or only making you think so: it sounds the same, or you would know.
          if (down && !['fake', 'dazed'].includes(b.state)) sfx.play('collapse', { at, gain: 1.1, rate: vary(0.05) * (is.heavy ? 0.85 : 1), wall: b.wall, reach: 26 });
          if (m.state === 'reel') sfx.play(`${m.kind}Call`, { at, gain: 0.8, rate: 1.2 });
          b.state = m.state; b.for = 0;
        }
        // El Sibone's humming lies about how far he is, never about where: loud and dry at your ear when he
        // is at the other end of the building, faint and far off when he is upon you.
        if (m.kind === 'lodger' && m.state === 'snared') sfx.shut(`hum${m.id}`);
        if (m.kind === 'lodger' && m.state !== 'snared') {
          const hum = `hum${m.id}`, seems = Math.min(27, Math.max(1.5, 29 - d)) / Math.max(d, 0.5), lie = [cur.x + (m.x - cur.x) * seems, at[1], cur.z + (m.z - cur.z) * seems]; humming = sfx.mouth(hum, lie, b.humWall);
          if (humming && (speaking || still || down || ['reel', 'taunt', 'reach'].includes(m.state))) { sfx.shut(hum); humming = 0; } // he cannot do two things with one mouth
          if ((b.growl -= dt * (m.state === 'hunt' || m.state === 'lurk' ? 1.7 : 1)) < 0 && !still && !mute && !['reel', 'taunt', 'reach', 'snared'].includes(m.state) && !down && !speaking) {
            const list = SOUNDS.lodgerHum.at, close = d < 14, take = b.tune = ((b.tune ?? Math.floor(Math.random() * list.length)) + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length; // any but the last one
            b.humWall = close ? 0.6 : 0; b.growl = list[take][1] + 4 + Math.random() * 5; sfx.speak(hum, close ? 'lodgerHumFar' : 'lodgerHum', { at: lie, gain: 1.1, rate: vary(0.02), wall: b.humWall, reach: 40, over: !close, take });
          }
        } else if ((b.growl -= dt * (m.state === 'snared' ? 5 : m.state === 'lurk' ? 3 : m.state === 'hunt' ? 0.5 : 1)) < 0 && !down && !speaking && !creep && !still && !mute && m.state !== 'taunt') { b.growl = (VOICES[m.kind] ? 11 : 7) + Math.random() * 12; sfx.play(`${m.kind}Talk`, { at, gain: 0.8, rate: vary(0.15), wall: b.wall, reach: 17 }); }
        // While it is after you it does not mutter, it pants and snarls, more the closer it gets.
        if ((m.state === 'hunt' || m.state === 'charge') && (b.snarl -= dt) < 0) { b.snarl = 1.3 + Math.random() * 1.8 + Math.min(1.5, d * 0.08); if (b.for > 0.8 && !speaking && !humming) sfx.play(`${m.kind}Hunt`, { at, gain: 1.15, rate: vary(0.08), wall: b.wall, reach: 30, over: d < 8 }); }
        beasts.set(m.id, b);
      }

      if (talk > 0.05) sfx.hush(1 - 0.45 * Math.min(1, talk * 1.6)); // you hold your breath to hear what it says

      // ---- Your nerves ----
      // Before something happens it goes quiet: that is how you know.
      quiet += ((creeping ? 1 : 0) - quiet) * Math.min(1, dt * (creeping ? 1.2 : 6));
      if (quiet > 0.02) sfx.hush(1 - quiet * 0.92);
      // A television finding its picture.
      if (inside?.kind === 'clown') { // or a locker playing a tune
        if (!tuned) sfx.play('windup', { at: [inside.x, 1.2, inside.z], gain: 1.4, reach: 26 });
      } else if (inside) {
        const at = [inside.x, 1.2, inside.z];
        if (!tuned) sfx.play('sweep', { at, gain: 1, reach: 30 });
        sfx.loop('static', 0.9, { at, reach: 24 });
      }
      tuned = !!inside;
      const fear = Math.max(0, near), hunted = monsters.some((m) => !m.ghost && (m.state === 'hunt' || m.state === 'reach' || m.state === 'lurk' || m.state === 'charge') && Math.hypot(m.x - cur.x, m.z - cur.z) < 16);
      if (hunted) sfx.loop('dread', 0.45); else if (fear > 0.1) sfx.loop('tape', fear * 0.22);
      if (fear > 0.25 && (beat -= dt) < 0) { beat = hunted ? 0.52 : 1 - fear * 0.35; sfx.play('heart', { gain: 0.25 + fear * 0.7, over: mute }); }
      else if (mute && (beat -= dt) < 0) { beat = 1.05; sfx.play('heart', { gain: 0.3, over: true }); }

      // ---- The place ----
      if (kind === 'site') {
        const s = view.site;
        const { lever } = sim.level.lift, at = [lever[0] - 1.3, 1.5, lever[2]];
        // The lever: iron you feel in your teeth, wherever you are. Then the siren winds up, and everybody in the building knows.
        if (lift && s.lift.phase !== lift && s.lift.phase === 'leaving') { sfx.play('lever', { at, gain: 3.2, reach: 140, over: true }); sfx.play('buzzer', { at, gain: 1.4, reach: 60, over: true }); duck = 0.7; }
        lift = s.lift.phase;
        spin += ((lift === 'leaving' ? 1 : 0) - spin) * Math.min(1, dt * (lift === 'leaving' ? 1.5 : 0.7));
        if (spin > 0.03) sfx.loop('liftSiren', 0.85 * spin, { at, reach: 130, rate: 0.22 + 0.78 * spin, over: true });
        if (liftScene?.event === 'ding') { sfx.play('ding', { at, gain: 0.7 }); sfx.play('gate', { at, gain: 0.7 }); }
        if (liftScene?.event === 'gate') sfx.play('gate', { at, gain: 0.8 });
        if (liftScene?.moving > 0.05) sfx.loop('lift', 0.32 * liftScene.moving, { rate: 0.6 + 0.4 * liftScene.moving });
        if (lift === 'leaving') { const beep = Math.floor(s.lift.left * 1.5); if (beep !== this.beep) { this.beep = beep; sfx.play('ding', { at, gain: 0.55, rate: 0.72, reach: 40 }); } }
      } else if (kind === 'van') {
        sfx.loop('engine', 0.42);
        if (ride?.bumped) sfx.play('bump', { gain: 0.3 + ride.bumped * 0.35, rate: vary() });
      } else if (kind === 'hq') sfx.loop('airHq', 0.12);
      // The theme: lobby music at headquarters, a radio up front in the van, not at all on the job.
      sfx.music(kind === 'van' ? 0.16 : 0, kind === 'van' ? 0.75 : 0); if (kind === 'hq') sfx.lobby(0.85);
      wasHunted = hunted; wasNear = fear; last = cur;
      return fear;
    },
  };
}
