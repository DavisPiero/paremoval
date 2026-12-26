// The game itself, once a session exists: draws it, feeds it your keys, runs the loop.
// It doesn't care whether the session is solo or online. When the crew drives somewhere,
// the screen fades to black, the old place is thrown away and the new one built.
import * as THREE from 'three';
import { createAdaptive } from './core/adaptive.js';
import { CameraFeel } from './core/camera-feel.js';
import { config } from './core/config.js';
import { createRenderer, presetFor, structureOf } from './core/graphics.js';
import { startLoop } from './core/loop.js';
import { createPost } from './core/post.js';
import { createFoley } from './core/foley.js';
import { settings } from './core/settings.js';
import { getSound } from './core/sound.js';
import { buildBuildingScene } from './scenes/building-scene.js';
import { createCart } from './scenes/cart.js';
import { createCrew } from './scenes/crew.js';
import { createSelf } from './scenes/face.js';
import { GI } from './scenes/gi.js';
import { createGoods } from './scenes/goods.js';
import { createGrab } from './scenes/grab.js';
import { createHands } from './scenes/hands.js';
import { createHq } from './scenes/hq.js';
import { createLift } from './scenes/lift.js';
import { createMonsters } from './scenes/monsters.js';
import { createRide } from './scenes/ride.js';
import { buildLevelScene } from './scenes/test-scene.js';
import { createTraps } from './scenes/trap.js';
import { createHud } from './ui/hud.js';
import { PerfPanel } from './ui/perf.js';
import { createStations } from './ui/stations.js';
import { MATE } from '../../shared/constants/game.js';
import { findTarget } from '../../shared/sim/interact.js';

const FADE = config.test ? 0.05 : 0.32; // s to black, and from black, when the place changes
const GLIDE = { in: 0.6, out: 0.36 };   // s to get into a locker, and out
const clamp01 = (v) => Math.max(0, Math.min(1, v)), smooth = (t) => t * t * (3 - 2 * t);
const turn = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k; // the short way round

export function startGame(session, input, canvas, { onOutfit, onPlace, say, onUnlocked }) {
  const { me } = session;
  const { renderer, preset } = createRenderer(canvas, settings.all);
  const camera = new THREE.PerspectiveCamera(75, 1, 0.05, 200);
  camera.rotation.order = 'YXZ'; // turn left/right first, then look up/down
  const post = createPost(renderer, preset, settings.all.mods);
  const adaptive = createAdaptive(post.setPart, () => preset.features.auto && !config.fixedRes);
  const perf = new PerfPanel(document.getElementById('perf'), config.debug);
  const hud = createHud(), sfx = getSound(config.muted), foley = createFoley(sfx), self = createSelf(), faces = [document.getElementById('hud-face'), document.getElementById('pause-face')];
  const stations = createStations({
    order: (o) => session.order(o), sfx,
    onClose() { input.still = !!fading; input.forget(); if (!config.test) canvas.requestPointerLock()?.catch?.(() => onUnlocked()); },
  });
  addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat && (input.active || stations.kind)) say(sfx.toggle() ? 'Sound off' : 'Sound on'); });

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    post.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  // Everything that belongs to one place.
  function build() {
    const { sim } = session, { level } = sim;
    const { scene, update, dispose, ground, paint, view } = (level.rooms ? buildBuildingScene : buildLevelScene)(level, preset, sim.leaves);
    return {
      level, scene, update, dispose, ground, paint, view,
      hands: createHands(scene, camera, preset),
      crew: session.code ? createCrew(scene, preset) : null,
      monsters: createMonsters(scene, preset), goods: createGoods(scene, preset), traps: createTraps(scene), cart: createCart(scene, preset),
      grab: level.lockers.length ? createGrab(scene, camera) : null,
      hq: level.id === 'hq' ? createHq(level, scene, preset) : null,
      lift: level.lift ? createLift(level, scene) : null,
      ride: level.id === 'van' ? createRide(level, scene) : null,
    };
  }
  function clear({ scene, dispose }) {
    dispose?.();
    scene.traverse((o) => {
      o.geometry?.dispose();
      o.skeleton?.dispose();
      for (const m of [o.material].flat()) if (m) { // signs and screens are drawn for one place; the photographed surfaces are shared, and stay
        for (const k of ['map', 'emissiveMap']) if (m[k]?.isCanvasTexture || m[k]?.isDataTexture) m[k].dispose();
        m.dispose();
      }
      if (o.isLight || o.isInstancedMesh) o.dispose();
    });
  }

  let place, cur, prev, feel, time = 0, seen = null, target = null, list = [], scare = 0, moved = false, wasOut = false, wasHid = -1, outfit = '';
  let fading = 0;            // s left of the black screen
  let health = 0;
  let near = 0;              // 0..1 how far the camera is over at a station
  let glide = null;          // getting into or out of a locker: { x, y, z, yaw, pitch, time, long }
  let grabbed = -1;          // s since an arm started coming in at your locker, or -1
  let face = null;           // what just hit you: { id, time }, and you look at it
  let before = new Map();    // where things were a step ago, to draw between steps
  const spot = new THREE.Vector3();
  const over = { pos: new THREE.Vector3(), yaw: 0, pitch: 0, fov: 60 };
  function arrive() {
    if (place) clear(place);
    place = build();
    cur = prev = session.sim.playerState(me);
    input.yaw = session.sim.level.spawnYaw || 0; input.pitch = 0;
    feel = new CameraFeel(cur);
    wasOut = false; wasHid = -1; glide = face = null; health = cur.health; grabbed = -1; near = 0; before.clear(); foley.reset();
    onPlace(hud.placeName(session.view));
  }
  session.onStage = () => { moved = true; }; // may come in the middle of a step
  arrive();

  // The settings screen. Most things change at once; some need the place built again.
  settings.watch((s) => {
    const next = presetFor(s), was = structureOf(preset);
    sfx.volume = s.volume / 100; sfx.musicVolume = s.music / 100;
    input.sensitivity = 0.0022 * (s.mouse / 100);
    Object.assign(preset, next);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, preset.pixelRatio));
    renderer.shadowMap.enabled = preset.shadows;
    post.configure(preset, s.mods);
    GI.uHatch.value.set(preset.hatch, preset.fine ? 1 : 0); place.view?.(preset.view);
    resize();
    if (structureOf(preset) !== was && !moved) { clear(place); place = build(); }
  });

  // Alone, everything moves in whole steps; note where it was. (Online the session blends.)
  function remember() {
    if (session.code) return;
    before.clear();
    const { view } = session;
    for (const i of view.items) if (i.slot < 0) before.set(i.id, { x: i.x, y: i.y, z: i.z });
    if (view.cart) before.set('cart', { ...view.cart });
    for (const m of session.monsters) before.set(`m${m.id}`, m);
  }
  function between(o, key, alpha) {
    const b = before.get(key);
    if (!b || Math.hypot(o.x - b.x, o.z - b.z) > 1) return o; // a jump, not a movement
    const n = { ...o, x: b.x + (o.x - b.x) * alpha, z: b.z + (o.z - b.z) * alpha };
    if (o.y !== undefined) n.y = b.y + (o.y - b.y) * alpha;
    if (o.yaw !== undefined) n.yaw = turn(b.yaw, o.yaw, alpha);
    return n;
  }

  function step() {
    const t0 = performance.now();
    prev = session.sim.playerState(me); // read again: the server may have moved us since the last step
    session.jump = null;
    remember();
    const cmd = input.sample();
    if (cmd.use && target?.id.startsWith('open:') && !stations.kind) {
      input.still = true; input.down.clear(); input.firing = false;
      stations.open(target.id.slice(5), place.hq);
      if (input.locked) document.exitPointerLock();
    }
    session.step(cmd);
    if (moved) return;
    cur = session.sim.playerState(me);
    if (cur.pushing && !prev.pushing && !session.code) { // step up to the handle instead of appearing at it
      for (const k of ['x', 'y', 'z']) session.shift[k] += prev[k] - cur[k];
      prev = cur;
    }
    if (wasOut && !(cur.out > 0)) { input.yaw = session.sim.level.spawnYaw || 0; input.pitch = 0; prev = cur; } // back at the elevator
    if (cur.hide !== wasHid) {
      const l = session.sim.level.lockers[cur.hide], { position: p, rotation: a } = camera;
      if (!(cur.out > 0)) glide = { x: p.x, y: p.y, z: p.z, yaw: a.y, pitch: a.x, time: 0, long: l ? GLIDE.in : GLIDE.out, into: !!l };
      if (l) { input.yaw = Math.atan2(-l.face[0], -l.face[1]); input.pitch = 0; }
      prev = cur;
      wasHid = cur.hide;
    }
    if (cur.health < health - 1) { // (online it changes between steps, so compare with the last one we saw)
      const by = session.monsters.filter((m) => Math.hypot(m.x - cur.x, m.z - cur.z) < 3.5).sort((a, b) => Math.hypot(a.x - cur.x, a.z - cur.z) - Math.hypot(b.x - cur.x, b.z - cur.z))[0];
      if (by) face = { id: by.id, time: 0, long: cur.out > 0 ? 1.4 : 0.7 };
    }
    health = cur.health;
    wasOut = cur.out > 0;
    perf.addSim(performance.now() - t0);
  }

  // The camera, once CameraFeel has put it at your eyes: lockers, rides, being hit, stations.
  function moveCamera(dt) {
    const { sim } = session, { position: p, rotation: a } = camera, hidden = cur.hide >= 0, l = hidden && sim.level.lockers[cur.hide];
    // In a locker your eye is right at the slats, not behind the door panel.
    if (l) { p.x += l.face[0] * 0.42; p.z += l.face[1] * 0.42; }
    if (glide && (glide.time += dt) < glide.long) {
      const t = glide.time / glide.long, go = smooth(clamp01(glide.into ? t / 0.7 : t)), look = smooth(clamp01(glide.into ? (t - 0.35) / 0.65 : t)); // step in, then turn round
      p.set(glide.x + (p.x - glide.x) * go, glide.y + (p.y - glide.y) * go - Math.sin(t * Math.PI) * 0.09, glide.z + (p.z - glide.z) * go);
      a.y = turn(glide.yaw, a.y, look); a.x = glide.pitch + (a.x - glide.pitch) * look; a.z += Math.sin(t * Math.PI) * (glide.into ? 0.1 : -0.05);
    } else glide = null;

    const { ride, lift } = place;
    if (ride) { ride.update(dt); p.x += ride.kick.x; p.y += ride.kick.y; a.z += ride.kick.roll; a.x += ride.kick.pitch; }
    if (lift) {
      lift.update(dt, session.view);
      const inside = cur.z > place.level.lift.z0 - 0.5 && cur.z < place.level.lift.z1 + 0.5 && Math.abs(cur.x - place.level.lift.lever[0]) < 3;
      if (inside && lift.shake) { const k = lift.shake * 0.008; p.y += Math.sin(time * 47) * k; a.z += Math.sin(time * 31) * k * 0.4; a.x += Math.sin(time * 39) * k * 0.3; }
    }

    // Something is coming in through the door.
    const arm = hidden && list.some((m) => m.state === 'reach' && Math.hypot(m.x - l.pos[0], m.z - l.pos[2]) < 2.2);
    grabbed = arm ? (grabbed < 0 ? 0 : grabbed + dt) : -1;
    if (arm) { const k = Math.min(1, grabbed / 2) * 0.012; p.x += (Math.random() - 0.5) * k; p.y += (Math.random() - 0.5) * k; a.z += (Math.random() - 0.5) * k; }

    // Hit: for a moment you can't look anywhere else.
    const m = face && list.find((x) => x.id === face.id);
    if (m && (face.time += dt) < face.long) {
      const k = Math.sin(clamp01(face.time / face.long) ** 0.6 * Math.PI) * 0.92, d = Math.hypot(m.x - p.x, m.z - p.z), high = { grub: 0.5, foreman: 2 }[m.kind] || 1.75;
      a.y = turn(a.y, Math.atan2(-(m.x - p.x), -(m.z - p.z)), k); a.x += (Math.atan2(m.y + high - p.y, Math.max(0.4, d)) - a.x) * k;
      a.z += (Math.random() - 0.5) * 0.09 * k; p.y += (Math.random() - 0.5) * 0.03 * k;
      camera.fov -= 20 * k; camera.updateProjectionMatrix();
    } else face = null;

    const v = stations.view;
    if (v) { over.pos.fromArray(v[0]); over.yaw = v[1]; over.pitch = v[2]; over.fov = v[3]; }
    near = clamp01(near + (v ? dt : -dt) / (v ? 0.5 : 0.32));
    if (near) { const k = smooth(near); p.lerp(over.pos, k); a.y = turn(a.y, over.yaw, k); a.x += (over.pitch - a.x) * k; a.z *= 1 - k; camera.fov += (over.fov - camera.fov) * k; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
  }

  function render(alpha, dt) {
    time += dt;
    if (moved && !fading) { // to black first, build once nothing can be seen
      fading = FADE; stations.close(); input.still = true; hud.cover(true);
    }
    if (moved) {
      if ((fading -= dt) > 0) return;
      moved = false; arrive();
      renderer.compile(place.scene, camera);
      fading = FADE; hud.cover(false);
    } else if (fading && !(fading = Math.max(0, fading - dt))) input.still = !!stations.kind;
    session.refresh();
    const { sim, view, shift } = session;
    if (session.jump) { // corrected between steps
      const j = session.jump;
      prev = { ...prev, x: prev.x + j.x, y: prev.y + j.y, z: prev.z + j.z };
      cur = sim.playerState(me);
      session.jump = null;
    }
    const fade = Math.exp(-11 * dt);
    shift.x *= fade; shift.y *= fade; shift.z *= fade;
    // Position is blended between the last two steps; looking is never delayed.
    const speed = Math.hypot(cur.vx, cur.vz), hidden = cur.hide >= 0, out = cur.out > 0, { hands, crew } = place;
    list = session.monsters.map((m) => between(m, `m${m.id}`, alpha));
    const items = view.items.map((i) => (i.slot < 0 ? between(i, i.id, alpha) : i)), cart = view.cart && between(view.cart, 'cart', alpha);
    feel.update(cur, input.yaw, dt);
    feel.apply(
      camera,
      prev.x + (cur.x - prev.x) * alpha + shift.x,
      prev.y + (cur.y - prev.y) * alpha + shift.y,
      prev.z + (cur.z - prev.z) * alpha + shift.z,
      input.yaw, input.pitch,
    );
    moveCamera(dt);
    stations.update(view, me, camera);

    const others = session.others(), mine = view.crew[me]?.outfit, ownCart = cart?.by === me ? cart : null, near_ = (o) => Math.hypot(o.state.x - cur.x, o.state.z - cur.z);
    const mate = cur.carrying && others.filter((o) => o.state.carried).sort((a, b) => near_(a) - near_(b))[0]?.state;
    const held = items.find((i) => i.by === me) || (mate && { x: mate.x, y: mate.y + MATE.middle, z: mate.z });
    if (mine) {
      hands.dress(mine.color);
      const now = JSON.stringify(mine);
      if (now !== outfit) { outfit = now; onOutfit(mine); }
    }
    hands.hide(hidden || out || near > 0.05 || !!glide);
    if (hands.on !== (!hidden && (!out || !!face) && near < 0.5)) hands.toggle(); // a station has its own lamp
    // How far to what you look at: walls, or somebody pale standing in the beam.
    let ahead = sim.lookDistance(me, 10);
    const wall = ahead, fx = -Math.sin(input.yaw), fz = -Math.cos(input.yaw), someone = (x, z) => {
      const dx = x - cur.x, dz = z - cur.z, d = Math.hypot(dx, dz);
      if (d < ahead && (dx * fx + dz * fz) / d > 0.93) ahead = Math.max(0.4, d * 0.62);
    };
    for (const m of list) someone(m.x, m.z);
    for (const o of others) someone(o.state.x, o.state.z);
    hands.update(dt, camera, feel, { ahead, s: cur, monsters: list, wall, held, cart: ownCart, lob: place.traps.lob(me), paint: place.paint });
    crew?.update(dt, others, camera, (s, max) => sim.reach(s, max), items, list, { x: cur.x, y: cur.y, z: cur.z, carried: cur.carried });
    place.traps.update(dt, view.traps, (id) => { // out of your left hand, or theirs
      const man = place.crew?.men.get(id);
      return man ? spot.copy(man.root.position).setY(man.root.position.y + 0.8) : spot.set(-0.24, -0.2, -0.6).applyQuaternion(camera.quaternion).add(camera.position);
    }, hands.bounce);
    place.monsters.update(dt, list, (id) => place.traps.pull(id));
    place.goods.update(dt, items, cart);
    place.cart.update(dt, cart);
    place.grab?.update(grabbed);
    place.hq?.update(dt, view, me, camera);
    seen = place.update(dt, camera, list);

    const fear = foley.update(dt, { sim, view, me, cur, feel, camera, yaw: camera.rotation.y, monsters: list, others, cartSpeed: Math.abs(place.cart.speed || 0), cartAt: cart, liftScene: place.lift, ride: place.ride, zapping: cur.zapping, calm: view.site && !view.site.awake, traps: place.traps, items, ground: place.ground });
    const hunted = list.some((m) => m.state === 'hunt' || m.state === 'notice' || m.state === 'reach');
    scare += (Math.max(fear * (hunted ? 1 : 0.4), grabbed >= 0 ? 1 : 0) - scare) * (1 - Math.exp(-5 * dt));
    target = findTarget(sim, view, list, me, others.map((o) => ({ id: o.id, name: o.name, x: o.state.x, y: o.state.y, z: o.state.z, free: !['hidden', 'down', 'pushing', 'carried', 'carrying'].some((k) => o.state[k]) && o.state.mode !== 'climb' })));
    self.update(dt, cur, { holding: !!held, scared: list.some((m) => m.state !== 'trapped' && Math.hypot(m.x - cur.x, m.z - cur.z) < 9), gain: hud.money }, faces);
    hud.update(dt, { view, me, cur, target, mate: cur.carrying ? others.filter((o) => o.state.carried).sort((a, b) => near_(a) - near_(b))[0]?.name : '', crew: session.crew, level: sim.level, off: !!stations.kind, reach: grabbed >= 0, slats: hidden && !glide, camera });

    // In a locker your eyes get used to the dark, so you can watch what is out there.
    renderer.toneMappingExposure += ((grabbed >= 0 ? 3 : hidden && !glide ? 32 : 1) - renderer.toneMappingExposure) * (1 - Math.exp(-(hidden && grabbed < 0 ? 2.5 : 8) * dt));
    renderer.info.reset();
    post.render(place.scene, camera, time, Math.max(scare, hud.hurt, out ? 0.8 : 0));
    adaptive.frame(dt);
    perf.frame(dt, renderer,
      `pos     ${cur.x.toFixed(1)} ${cur.y.toFixed(2)} ${cur.z.toFixed(1)}\n` +
      `speed   ${speed.toFixed(1)} m/s  ${cur.crouched && cur.mode === 'walk' ? 'crouch' : cur.mode} ${cur.grounded ? 'ground' : 'air'}\n` +
      `level   ${place.level.id}${seen ? `  rooms drawn ${seen.size}` : ''}\n` +
      `gfx     ${settings.all.quality}  size ${Math.round(adaptive.size * 100)}%` +
      (session.code ? `\ncrew    ${session.code}  corrections ${session.corrections.count}, worst ${(session.corrections.worst * 100).toFixed(0)} cm` : ''));
  }
  startLoop({ step, render });

  if (config.test) {
    window.__game = {
      get level() { return session.sim.level; }, get scene() { return place.scene; }, get crew() { return place.crew; }, get feel() { return feel; }, get target() { return target; }, get busy() { return moved || fading > 0; }, get station() { return stations.kind; }, get place() { return place; }, sfx, stations,
      session, camera, settings, self, state: () => session.sim.playerState(me), look: (y, p) => input.look(y, p), fps: () => perf.fps,
      doors: () => session.sim.leaves.map((l) => l.angle), draws: () => renderer.info.render.calls, memory: () => ({ ...renderer.info.memory }), rooms: () => seen?.size, view: () => session.view, monsters: () => session.monsters,
      // Draws this view n times and waits for the graphics chip to finish. Milliseconds per frame.
      measure(n) {
        const gl = renderer.getContext(), px = new Uint8Array(4), wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), { scene } = place;
        place.update(0.016, camera); post.render(scene, camera, time); wait();
        const t = performance.now();
        for (let i = 0; i < n; i++) { place.update(0.016, camera); post.render(scene, camera, time); }
        wait();
        return (performance.now() - t) / n;
      },
      // How many pixels differ between drawing only the rooms in view and drawing them all.
      hiddenRoomErrors() {
        const gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, { scene } = place;
        const take = () => { const px = new Uint8Array(w * h * 4); post.render(scene, camera, 1); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; };
        place.update(1, camera); place.update(0, camera);
        const a = take(), groups = scene.children.filter((o) => o.userData.room !== undefined && !o.visible);
        for (const o of groups) o.visible = true;
        const b = take();
        let off = 0;
        for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 12) off++;
        return { off, hidden: groups.length };
      },
      teleport(x, y, z) { const p = session.sim.players.get(me); Object.assign(p.pos, { x, y, z }); p.vel.x = p.vel.y = p.vel.z = 0; },
    };
  }
  return { get station() { return stations.kind; } };
}
