// The game itself, once a session exists: draws it, feeds it your keys, runs the loop.
// It doesn't care whether the session is solo or online. When the crew drives somewhere,
// the old place is thrown away and the new one built behind the driving screen.
import * as THREE from 'three';
import { createAdaptive } from './core/adaptive.js';
import { CameraFeel } from './core/camera-feel.js';
import { config } from './core/config.js';
import { createRenderer } from './core/graphics.js';
import { startLoop } from './core/loop.js';
import { createPost } from './core/post.js';
import { buildBuildingScene } from './scenes/building-scene.js';
import { createCrew } from './scenes/crew.js';
import { createFlashlight } from './scenes/flashlight.js';
import { createGoods } from './scenes/goods.js';
import { createMonsters } from './scenes/monsters.js';
import { createSigns } from './scenes/signs.js';
import { buildLevelScene } from './scenes/test-scene.js';
import { createHud } from './ui/hud.js';
import { PerfPanel } from './ui/perf.js';
import { findTarget } from '../../shared/sim/interact.js';

const DRIVE = config.test ? 0.3 : 3.5; // s the driving screen stays up, at least

export function startGame(session, input, canvas, { onOutfit, onPlace }) {
  const { me } = session;
  const { renderer, preset } = createRenderer(canvas, config.graphics);
  const camera = new THREE.PerspectiveCamera(75, 1, 0.05, 200);
  camera.rotation.order = 'YXZ'; // turn left/right first, then look up/down
  const post = createPost(renderer, preset);
  const adaptive = createAdaptive(post.setPart, !config.fixedRes);
  const perf = new PerfPanel(document.getElementById('perf'), config.debug);
  const hud = createHud();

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
    const { scene, update } = (level.rooms ? buildBuildingScene : buildLevelScene)(level, preset, sim.leaves);
    return {
      level, scene, update,
      flashlight: createFlashlight(scene, camera, preset),
      crew: session.code ? createCrew(scene, preset) : null,
      monsters: createMonsters(scene, preset), goods: createGoods(scene, preset), signs: createSigns(level, scene, preset),
    };
  }
  function clear({ scene }) {
    scene.traverse((o) => {
      o.geometry?.dispose();
      for (const m of [o.material].flat()) m?.dispose();
      if (o.isLight || o.isInstancedMesh) o.dispose();
    });
  }

  let place, cur, prev, feel, time = 0, seen = null, target = null, list = [], scare = 0, driving = 0, moved = false, wasOut = false, wasHid = -1, outfit = '';
  function arrive() {
    if (place) clear(place);
    place = build();
    cur = prev = session.sim.playerState(me);
    input.yaw = session.sim.level.spawnYaw || 0; input.pitch = 0;
    feel = new CameraFeel(cur);
    wasOut = false; wasHid = -1;
    onPlace(hud.placeName(session.view));
  }
  session.onStage = () => { moved = true; }; // may come in the middle of a step
  arrive();

  function step() {
    const t0 = performance.now();
    prev = session.sim.playerState(me); // read again: the server may have moved us since the last step
    session.jump = null;
    session.step(input.sample());
    if (moved) return;
    cur = session.sim.playerState(me);
    if (wasOut && !(cur.out > 0)) { input.yaw = session.sim.level.spawnYaw || 0; input.pitch = 0; prev = cur; } // back at the van
    if (cur.hide !== wasHid) {
      const l = session.sim.level.lockers[cur.hide];
      if (l) { input.yaw = Math.atan2(-l.face[0], -l.face[1]); input.pitch = 0; }
      prev = cur;
      wasHid = cur.hide;
    }
    wasOut = cur.out > 0;
    perf.addSim(performance.now() - t0);
  }

  function render(alpha, dt) {
    time += dt;
    const { sim, view, shift } = session;
    if (moved && !driving) { // cover the screen first, build on a later frame
      driving = DRIVE;
      input.still = true;
      hud.drive(view);
      return;
    }
    if (moved) {
      driving -= dt;
      if (driving > DRIVE - 0.12) return; // long enough for the cover to be on screen
      moved = false;
      arrive();
      renderer.compile(place.scene, camera);
    } else if (driving) {
      driving = Math.max(0, driving - dt);
      if (!driving) { input.still = false; hud.arrived(); }
    }
    if (session.jump) { // corrected between steps
      const j = session.jump;
      prev = { ...prev, x: prev.x + j.x, y: prev.y + j.y, z: prev.z + j.z };
      cur = sim.playerState(me);
      session.jump = null;
    }
    const fade = Math.exp(-11 * dt);
    shift.x *= fade; shift.y *= fade; shift.z *= fade;
    // Position is blended between the last two steps; looking is never delayed.
    const speed = Math.hypot(cur.vx, cur.vz), hidden = cur.hide >= 0, { flashlight, crew } = place;
    feel.update(cur, input.yaw, dt);
    feel.apply(
      camera,
      prev.x + (cur.x - prev.x) * alpha + shift.x,
      prev.y + (cur.y - prev.y) * alpha + shift.y,
      prev.z + (cur.z - prev.z) * alpha + shift.z,
      input.yaw, input.pitch,
    );

    // In a locker your eye is right at the slats, not behind the door panel.
    const l = hidden && sim.level.lockers[cur.hide];
    if (l) { camera.position.x += l.face[0] * 0.42; camera.position.z += l.face[1] * 0.42; }

    list = session.monsters;
    const others = session.others(), mine = view.crew[me]?.outfit;
    if (mine) {
      flashlight.dress(mine.color);
      const now = JSON.stringify(mine);
      if (now !== outfit) { outfit = now; onOutfit(mine); }
    }
    const held = view.items.findLast((i) => i.by === me);
    flashlight.carry(held?.kind);
    flashlight.hide(hidden || cur.out > 0);
    if (flashlight.on !== (cur.light && !(cur.out > 0))) flashlight.toggle();
    // How far to what you look at: walls, or somebody pale standing in the beam.
    let ahead = sim.lookDistance(me, 10), wall = ahead;
    const fx = -Math.sin(input.yaw), fz = -Math.cos(input.yaw), someone = (x, z) => {
      const dx = x - cur.x, dz = z - cur.z, d = Math.hypot(dx, dz);
      if (d < ahead && (dx * fx + dz * fz) / d > 0.93) ahead = Math.max(0.4, d * 0.62);
    };
    for (const m of list) someone(m.x, m.z);
    for (const o of others) someone(o.state.x, o.state.z);
    if (place.level.mannequin) someone(place.level.mannequin[0], place.level.mannequin[2]);
    flashlight.update(dt, camera, feel, ahead, cur, list, wall);
    crew?.update(dt, others, camera, (s, max) => sim.reach(s, max), view.items, list);
    place.monsters.update(dt, list);
    place.goods.update(dt, view.items, others);
    place.signs(dt, view, me);
    seen = place.update(dt, camera);

    // The tape goes bad when one of them is close, and worse when it is after you.
    let near = 0;
    for (const m of list) near = Math.max(near, (1 - Math.hypot(m.x - cur.x, m.z - cur.z) / 14) * (m.state === 'hunt' || m.state === 'notice' ? 1 : 0.45));
    scare += (Math.max(0, near) - scare) * (1 - Math.exp(-5 * dt));
    target = findTarget(sim, view, list, me);
    hud.update(dt, { view, me, cur, target, scare, crew: session.crew });

    // In a locker your eyes get used to the dark, so you can watch what is out there.
    renderer.toneMappingExposure += ((hidden ? 10 : 1) - renderer.toneMappingExposure) * (1 - Math.exp(-(hidden ? 2.5 : 8) * dt));
    renderer.info.reset();
    post.render(place.scene, camera, time, 1 + scare * 1.6 + (cur.out > 0 ? 2.5 : 0) + hud.hurt * 2.5);
    adaptive.frame(dt);
    perf.frame(dt, renderer,
      `pos     ${cur.x.toFixed(1)} ${cur.y.toFixed(2)} ${cur.z.toFixed(1)}\n` +
      `speed   ${speed.toFixed(1)} m/s  ${cur.crouched && cur.mode === 'walk' ? 'crouch' : cur.mode} ${cur.grounded ? 'ground' : 'air'}\n` +
      `level   ${place.level.id}${seen ? `  rooms drawn ${seen.size}` : ''}\n` +
      `gfx     ${config.graphics}  size ${Math.round(adaptive.size * 100)}%` +
      (session.code ? `\ncrew    ${session.code}  corrections ${session.corrections.count}, worst ${(session.corrections.worst * 100).toFixed(0)} cm` : ''));
  }
  startLoop({ step, render });

  if (config.test) {
    window.__game = {
      get level() { return session.sim.level; }, get scene() { return place.scene; }, get crew() { return place.crew; }, get feel() { return feel; }, get target() { return target; }, get busy() { return moved || driving > 0; },
      session, camera, state: () => session.sim.playerState(me), look: (y, p) => input.look(y, p), fps: () => perf.fps,
      doors: () => session.sim.leaves.map((l) => l.angle), draws: () => renderer.info.render.calls, rooms: () => seen?.size, view: () => session.view, monsters: () => session.monsters,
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
        const a = take(), groups = scene.children.filter((o) => o.isGroup && o.name !== 'flashlight' && !o.visible);
        for (const o of groups) o.visible = true;
        const b = take();
        let off = 0;
        for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 12) off++;
        return { off, hidden: groups.length };
      },
      teleport(x, y, z) { const p = session.sim.players.get(me); Object.assign(p.pos, { x, y, z }); p.vel.x = p.vel.y = p.vel.z = 0; },
    };
  }
}
