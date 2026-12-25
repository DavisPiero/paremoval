// PAREMOVAL client start-up: physics, the level, the camera and the loop.
import * as THREE from 'three';
import { config } from './core/config.js';
import { createRenderer } from './core/graphics.js';
import { CameraFeel } from './core/camera-feel.js';
import { createPost } from './core/post.js';
import { startLoop } from './core/loop.js';
import { Input } from './input/input.js';
import { buildBuildingScene } from './scenes/building-scene.js';
import { createFlashlight } from './scenes/flashlight.js';
import { buildLevelScene } from './scenes/test-scene.js';
import { PerfPanel } from './ui/perf.js';
import { loadPhysics } from '../../shared/sim/physics.js';
import { Sim } from '../../shared/sim/sim.js';
import { generateLevel } from '../../shared/levels/generate.js';
import { TEST_YARD } from '../../shared/levels/test-yard.js';

const canvas = document.getElementById('view');
const overlay = document.getElementById('overlay');
const status = document.getElementById('overlay-status');

async function boot() {
  const R = await loadPhysics();
  const yard = config.level === 'yard';
  const level = yard ? TEST_YARD : generateLevel(config.seed);
  document.getElementById('overlay-level').textContent = yard ? 'Test yard' : `Building no. ${config.seed}`;
  const sim = new Sim(R, level);
  const LOCAL = 'local'; // becomes the server-given player id in Phase 3
  sim.addPlayer(LOCAL);

  const { renderer, preset } = createRenderer(canvas, config.graphics);
  const { scene, update: updateScene } = yard
    ? { scene: buildLevelScene(level, preset), update() {} }
    : buildBuildingScene(level, preset);
  const camera = new THREE.PerspectiveCamera(75, 1, 0.05, 200);
  camera.rotation.order = 'YXZ'; // turn left/right first, then look up/down

  const flashlight = createFlashlight(scene, camera, preset);
  const post = createPost(renderer, preset);

  const input = new Input(canvas, { requireLock: !config.test });
  input.yaw = level.spawnYaw;
  const perf = new PerfPanel(document.getElementById('perf'), config.debug);

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    post.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  // Pointer lock: click to play, Esc to get the mouse back.
  // There is no pause: in multiplayer the world keeps going, so it does here too.
  overlay.addEventListener('click', () => canvas.requestPointerLock());
  document.addEventListener('pointerlockchange', () => {
    overlay.hidden = input.locked;
    status.textContent = 'Click to continue';
  });
  status.textContent = 'Click to start';
  if (config.test) overlay.hidden = true;

  let prev = sim.playerState(LOCAL);
  let cur = prev;
  let time = 0;
  const feel = new CameraFeel(cur);

  startLoop({
    step() {
      const t0 = performance.now();
      prev = cur;
      sim.setInput(LOCAL, input.sample());
      sim.step();
      cur = sim.playerState(LOCAL);
      perf.addSim(performance.now() - t0);
    },
    render(alpha, dt) {
      // Position is blended between the last two steps; looking is never delayed.
      time += dt;
      const speed = Math.hypot(cur.vx, cur.vz);
      feel.update(cur, input.yaw, dt);
      feel.apply(
        camera,
        prev.x + (cur.x - prev.x) * alpha,
        prev.y + (cur.y - prev.y) * alpha,
        prev.z + (cur.z - prev.z) * alpha,
        input.yaw, input.pitch,
      );
      if (flashlight.on !== cur.light) flashlight.toggle();
      flashlight.update(dt, camera, speed, sim.lookDistance(LOCAL, 5));
      updateScene(dt, camera);
      renderer.info.reset();
      post.render(scene, camera, time);
      perf.frame(dt, renderer,
        `pos     ${cur.x.toFixed(1)} ${cur.y.toFixed(2)} ${cur.z.toFixed(1)}\n` +
        `speed   ${speed.toFixed(1)} m/s  ${cur.crouched && cur.mode === 'walk' ? 'crouch' : cur.mode} ${cur.grounded ? 'ground' : 'air'}\n` +
        `level   ${level.id}\ngfx     ${config.graphics}`);
    },
  });

  if (config.test) {
    window.__game = { state: () => sim.playerState(LOCAL), look: (y, p) => input.look(y, p), fps: () => perf.fps, level };
  }
}

boot().catch((err) => {
  console.error(err);
  status.textContent = `Could not start: ${err.message}`;
});
