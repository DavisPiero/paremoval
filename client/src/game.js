// The game itself, once a session exists: draws it, feeds it your keys, runs the loop.
// It doesn't care whether the session is solo or online.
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
import { buildLevelScene } from './scenes/test-scene.js';
import { PerfPanel } from './ui/perf.js';

export function startGame(session, input, canvas) {
  const { sim, me } = session, level = sim.level;
  const { renderer, preset } = createRenderer(canvas, config.graphics);
  const { scene, update: updateScene } = (level.rooms ? buildBuildingScene : buildLevelScene)(level, preset, sim.leaves);
  const camera = new THREE.PerspectiveCamera(75, 1, 0.05, 200);
  camera.rotation.order = 'YXZ'; // turn left/right first, then look up/down
  const flashlight = createFlashlight(scene, camera, preset);
  const crew = session.code ? createCrew(scene, preset) : null;
  const post = createPost(renderer, preset);
  const adaptive = createAdaptive(post.setPart, !config.fixedRes);
  const perf = new PerfPanel(document.getElementById('perf'), config.debug);

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    post.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  let cur = sim.playerState(me), prev = cur, time = 0, seen = null;
  input.yaw = cur.yaw;
  const feel = new CameraFeel(cur), { shift } = session;

  startLoop({
    step() {
      const t0 = performance.now();
      prev = sim.playerState(me); // read again: the server may have moved us since the last step
      session.jump = null;
      session.step(input.sample());
      cur = sim.playerState(me);
      perf.addSim(performance.now() - t0);
    },
    render(alpha, dt) {
      time += dt;
      if (session.jump) { // corrected between steps
        const j = session.jump;
        prev = { ...prev, x: prev.x + j.x, y: prev.y + j.y, z: prev.z + j.z };
        cur = sim.playerState(me);
        session.jump = null;
      }
      const fade = Math.exp(-11 * dt);
      shift.x *= fade; shift.y *= fade; shift.z *= fade;
      // Position is blended between the last two steps; looking is never delayed.
      const speed = Math.hypot(cur.vx, cur.vz);
      feel.update(cur, input.yaw, dt);
      feel.apply(
        camera,
        prev.x + (cur.x - prev.x) * alpha + shift.x,
        prev.y + (cur.y - prev.y) * alpha + shift.y,
        prev.z + (cur.z - prev.z) * alpha + shift.z,
        input.yaw, input.pitch,
      );
      if (flashlight.on !== cur.light) flashlight.toggle();
      flashlight.update(dt, camera, feel, sim.lookDistance(me, 5));
      crew?.update(dt, session.others(), camera, (s, max) => sim.reach(s, max));
      seen = updateScene(dt, camera);
      renderer.info.reset();
      post.render(scene, camera, time);
      adaptive.frame(dt);
      perf.frame(dt, renderer,
        `pos     ${cur.x.toFixed(1)} ${cur.y.toFixed(2)} ${cur.z.toFixed(1)}\n` +
        `speed   ${speed.toFixed(1)} m/s  ${cur.crouched && cur.mode === 'walk' ? 'crouch' : cur.mode} ${cur.grounded ? 'ground' : 'air'}\n` +
        `level   ${level.id}${seen ? `  rooms drawn ${seen.size}` : ''}\n` +
        `gfx     ${config.graphics}  size ${Math.round(adaptive.size * 100)}%` +
        (session.code ? `\ncrew    ${session.code}  corrections ${session.corrections.count}, worst ${(session.corrections.worst * 100).toFixed(0)} cm` : ''));
    },
  });

  if (config.test) {
    window.__game = {
      level, session, camera, state: () => sim.playerState(me), look: (y, p) => input.look(y, p), fps: () => perf.fps,
      doors: () => sim.leaves.map((l) => l.angle), draws: () => renderer.info.render.calls, rooms: () => seen?.size, crew, feel, scene,
      // Draws this view n times and waits for the graphics chip to finish. Milliseconds per frame.
      measure(n) {
        const gl = renderer.getContext(), px = new Uint8Array(4), wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        updateScene(0.016, camera); post.render(scene, camera, time); wait();
        const t = performance.now();
        for (let i = 0; i < n; i++) { updateScene(0.016, camera); post.render(scene, camera, time); }
        wait();
        return (performance.now() - t) / n;
      },
      // How many pixels differ between drawing only the rooms in view and drawing them all.
      hiddenRoomErrors() {
        const gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
        const take = () => { const px = new Uint8Array(w * h * 4); post.render(scene, camera, 1); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; };
        updateScene(1, camera); updateScene(0, camera);
        const a = take(), groups = scene.children.filter((o) => o.isGroup && o.name !== 'flashlight' && !o.visible);
        for (const o of groups) o.visible = true;
        const b = take();
        let off = 0;
        for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 12) off++;
        return { off, hidden: groups.length };
      },
      teleport(x, y, z) { const p = sim.players.get(me); Object.assign(p.pos, { x, y, z }); p.vel.x = p.vel.y = p.vel.z = 0; },
    };
  }
}
