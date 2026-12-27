// The picture on the main menu: your worker on the job, in a real corridor, and something that
// comes nearer whenever the light goes. He looks round. It is never there.
import * as THREE from 'three';
import { generateLevel } from '../../../shared/levels/generate.js';
import { createLeaves } from '../../../shared/sim/doors.js';
import { createRenderer } from '../core/graphics.js';
import { createPost } from '../core/post.js';
import { settings } from '../core/settings.js';
import { buildBuildingScene } from './building-scene.js';
import { createMonsters } from './monsters.js';
import { createWorker } from './worker.js';

const LOOP = 17; // s
const wrap01 = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))), smooth = (t) => t * t * (3 - 2 * t);

export function createFront(canvas) {
  const { renderer, preset } = createRenderer(canvas, { ...settings.all, features: { ...settings.all.features, lampShadows: false } });
  const post = createPost(renderer, preset, settings.all.mods), level = generateLevel(12, 'hospital');
  const { scene, update } = buildBuildingScene(level, preset, createLeaves(level));
  // The longest corridor there is, looked down from one end.
  const long = level.rooms.filter((r) => !['entrance', 'lift', 'shaft'].includes(r.type)).sort((a, b) => Math.max(b.w, b.d) / Math.min(b.w, b.d) - Math.max(a.w, a.d) / Math.min(a.w, a.d))[0];
  const alongX = long.w > long.d, cx = long.x + long.w / 2, cz = long.z + long.d / 2, half = Math.max(long.w, long.d) / 2;
  const at = (far, side = 0) => (alongX ? [cx - half + far, cz + side] : [cx + side, cz - half + far]); // far: metres from the dark end
  const facing = alongX ? -Math.PI / 2 : Math.PI, camera = new THREE.PerspectiveCamera(46, 1, 0.05, 80);
  const you = createWorker({ outfit: { color: 0, hat: 0 } }, preset), beasts = createMonsters(scene, preset);
  scene.add(you.root);
  const stand = half * 2 - 3.3, [yx, yz] = at(stand), [ex, ez] = at(stand + 2.95), [bx, bz] = at(stand - 1.2);
  const key = new THREE.SpotLight(0xffdca6, 60, 16, 0.6, 0.6, 1.3), rim = new THREE.PointLight(0x66ff8a, 7, 6, 1.5), back = new THREE.PointLight(0xcfffe0, 0, 9, 1.5);
  key.position.set(ex, 2.15, ez); key.target.position.set(yx, 0.8, yz); rim.position.set(bx, 1.9, bz);
  if (preset.shadows) { key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.01; }
  scene.add(key, key.target, rim, back);
  const pose = { x: yx, y: 0, z: yz, vx: 0, vy: 0, vz: 0, yaw: facing, pitch: 0, mode: 'walk', grounded: true, crouched: false, landings: 0, landedSpeed: 0, climb: 0 };

  let running = true, time = 0, last = performance.now(), mood = null, moodFor = 0;
  const stop = settings.watch((s) => post.configure(null, s.mods));
  function size() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    if (canvas.dataset.size === `${w}.${h}`) return;
    canvas.dataset.size = `${w}.${h}`;
    post.setSize(w, h); camera.aspect = w / h;
    // He stands in the right-hand part of the picture; the buttons have the left.
    camera.setViewOffset(w, h, w > 760 && !document.body.classList.contains('mobile') ? -w * 0.09 : 0, 0, w, h);
  }
  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    const dt = Math.min(0.05, (now - last) / 1000), t = (time += dt) % LOOP;
    last = now; size();
    // 5 s: the light stutters, and it is there. 8 s: again, and it is close. 10 s: he has felt it.
    // 11 s: dark; he spins round with it gone. 13.5 s: turns back, very pleased with himself.
    const dark = [[5, 5.35], [8, 8.4], [11, 11.6]].some(([a, b]) => t > a && t < b) ? (Math.sin(now * 0.09) > 0.55 ? 0.7 : 0.04) : 1;
    const away = smooth(wrap01(t, 11.2, 11.7)) - smooth(wrap01(t, 13.4, 14));
    pose.yaw = facing + Math.sin(time * 0.5) * 0.16 + away * Math.PI;
    pose.pitch = 0.02 + Math.sin(time * 0.8) * 0.03;
    moodFor -= dt;
    you.update(pose, dt, { bare: true, mood: moodFor > 0 ? mood : t > 9.6 && t < 13.4 ? 'scared' : t > 13.9 && t < 16 ? 'smile' : null });
    const far = t > 5.2 && t < 8.2 ? 6.2 : t >= 8.2 && t < 11.3 ? 2.3 : 0, [mx, mz] = at(stand - far, far > 3 ? 0.15 : 0.62);
    beasts.update(dt, far ? [{ id: 1, kind: 'lodger', x: mx, y: 0, z: mz, yaw: facing, state: 'stalk', speed: 0, left: 1 }] : []);
    key.intensity = 60 * dark; rim.intensity = 7 * dark;
    back.position.set(mx, 2.2, mz); back.intensity = far ? (far > 3 ? 5 : 1.6) * dark : 0;
    camera.position.set(ex + (alongX ? 0 : Math.sin(time * 0.23) * 0.05), 1.12 + Math.sin(time * 0.31) * 0.02, ez + (alongX ? Math.sin(time * 0.23) * 0.05 : 0));
    camera.lookAt(yx, 0.93, yz); // room above the head for the tallest hat
    update(dt, camera, []);
    renderer.info.reset();
    post.render(scene, camera, time, 0);
  }
  requestAnimationFrame(frame);
  return {
    dress(o) { you.dress(o); pose.landings++; pose.landedSpeed = 4; },
    feel(m) { mood = m; moodFor = 1.6; },
    jump(t) { time = t; }, // for pictures
    // Everything goes, so the game itself has the graphics chip to itself.
    dispose() { running = false; stop(); post.dispose(); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
