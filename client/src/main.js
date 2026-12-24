// PAREMOVAL client start-up: physics, the test level, the camera and the loop.
import * as THREE from 'three';
import { config } from './core/config.js';
import { createRenderer } from './core/graphics.js';
import { startLoop } from './core/loop.js';
import { Input } from './input/input.js';
import { buildLevelScene } from './scenes/test-scene.js';
import { PerfPanel } from './ui/perf.js';
import { loadPhysics } from '../../shared/sim/physics.js';
import { Sim } from '../../shared/sim/sim.js';
import { PLAYER } from '../../shared/constants/game.js';
import { TEST_YARD } from '../../shared/levels/test-yard.js';

const canvas = document.getElementById('view');
const overlay = document.getElementById('overlay');
const status = document.getElementById('overlay-status');

async function boot() {
  const R = await loadPhysics();
  const level = TEST_YARD;
  const sim = new Sim(R, level);
  const LOCAL = 'local'; // becomes the server-given player id in Phase 3
  sim.addPlayer(LOCAL);

  const { renderer, preset } = createRenderer(canvas, config.graphics);
  const scene = buildLevelScene(level, preset);
  const camera = new THREE.PerspectiveCamera(75, 1, 0.05, 200);
  camera.rotation.order = 'YXZ'; // turn left/right first, then look up/down

  const input = new Input(canvas, { requireLock: !config.test });
  input.yaw = level.spawnYaw;
  const perf = new PerfPanel(document.getElementById('perf'), config.debug);

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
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
      camera.position.set(
        prev.x + (cur.x - prev.x) * alpha,
        prev.y + (cur.y - prev.y) * alpha + PLAYER.eyeHeight,
        prev.z + (cur.z - prev.z) * alpha,
      );
      camera.rotation.set(input.pitch, input.yaw, 0);
      renderer.info.reset();
      renderer.render(scene, camera);
      const speed = Math.hypot(cur.vx, cur.vz);
      perf.frame(dt, renderer,
        `pos     ${cur.x.toFixed(1)} ${cur.y.toFixed(2)} ${cur.z.toFixed(1)}\n` +
        `speed   ${speed.toFixed(1)} m/s  ${cur.grounded ? 'ground' : 'air'}\n` +
        `gfx     ${config.graphics}`);
    },
  });

  if (config.test) {
    window.__game = { state: () => sim.playerState(LOCAL), look: (y, p) => input.look(y, p), fps: () => perf.fps };
  }
}

boot().catch((err) => {
  console.error(err);
  status.textContent = `Could not start: ${err.message}`;
});
