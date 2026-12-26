// Everyone else in the building: their suits, their lamps, their zappers and beams.
import * as THREE from 'three';
import { GOODS } from '../../../shared/constants/goods.js';
import { sizeOf } from '../../../shared/sim/carry.js';
import { MAX_PLAYERS } from '../../../shared/net/protocol.js';
import { JOB, MATE } from '../../../shared/constants/game.js';
import { createBeam } from './beam.js';
import { boltEnd, createBolt } from './bolt.js';
import { createWorker } from './worker.js';

const LAMP = 95, RANGE = 20;

export function createCrew(scene, preset) {
  const men = new Map();
  // One light per possible friend, made now: adding a light later would make the game stutter.
  const beams = Array.from({ length: MAX_PLAYERS - 1 }, () => {
    const light = new THREE.SpotLight(0xffdca6, 0, RANGE, 0.5, 0.6, 1.1);
    if (preset.shadows) {
      light.castShadow = true;
      light.shadow.mapSize.set(preset.shadowSize / 2, preset.shadowSize / 2);
      light.shadow.camera.near = 0.1;
      light.shadow.bias = -0.0008;
      light.shadow.normalBias = 0.01;
      light.shadow.autoUpdate = false;
      light.shadow.needsUpdate = true;
    }
    scene.add(light, light.target);
    return { light, owner: null, level: 0, bolt: createBolt(scene), rope: createBeam(scene) };
  });
  let time = 0;
  const dir = new THREE.Vector3(), from = new THREE.Vector3(), to = new THREE.Vector3();

  // Who somebody is carrying: the nearest one in a beam. you: { x, y, z, carried }.
  const mateOf = (s, others, you) => [...others.map((o) => o.state), you].filter((o) => o?.carried).sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0];
  return {
    men,
    // others: [{ id, name, outfit, state }]. items: loot, monsters: where they are. reach(state, max): metres until their beam hits something.
    update(dt, others, camera, reach, items, monsters, you) {
      time += dt;
      for (const [id, man] of men) if (!others.some((o) => o.id === id)) { man.dispose(); men.delete(id); }
      for (const o of others) {
        if (!men.has(o.id)) { men.set(o.id, createWorker(o, preset)); scene.add(men.get(o.id).root); }
        const man = men.get(o.id), s = o.state;
        if (o.outfit) man.dress(o.outfit);
        man.update(s, dt, {
          beam: s.carrying || items.some((i) => i.by === o.id),
          scare: monsters.some((m) => Math.hypot(m.x - s.x, m.z - s.z) < 9) ? 1 : 0,
        });
      }
      for (const b of beams) if (b.owner !== null && !men.has(b.owner)) b.owner = null;
      for (const o of others) if (!beams.some((b) => b.owner === o.id)) { const free = beams.find((b) => b.owner === null); if (free) free.owner = o.id; }
      for (const b of beams) {
        const s = others.find((o) => o.id === b.owner)?.state, held = s && !s.hidden && items.find((i) => i.by === b.owner), mate = s?.carrying && mateOf(s, others, you);
        if (s) { const c = Math.cos(s.pitch); dir.set(-Math.sin(s.yaw) * c, Math.sin(s.pitch), -Math.cos(s.yaw) * c); from.copy(men.get(b.owner).tip); }
        if (held) b.rope.show(from, dir, to.set(held.x, held.y + sizeOf(GOODS[held.kind].weight), held.z), camera, time); else if (mate) b.rope.show(from, dir, to.set(mate.x, mate.y + MATE.middle, mate.z), camera, time); else b.rope.hide();
        if (s?.zapping) {
          b.bolt.show(from, boltEnd(to, from, dir, monsters, reach(s, JOB.zapRange), JOB.zapRange), camera);
        } else b.bolt.hide();
        b.level += ((s && !s.hidden ? 1 : 0) - b.level) * (1 - Math.exp(-28 * dt));
        if (b.level < 0.01) b.level = 0;
        b.light.intensity = LAMP * b.level;
        if (!s || !b.level) continue;
        // From the brow of the helmet, wherever that is just now.
        b.light.position.set(s.x + dir.x * 0.46, s.y + men.get(b.owner).eyeHeight + 0.12, s.z + dir.z * 0.46);
        b.light.target.position.copy(b.light.position).addScaledVector(dir, 5);
        b.light.target.updateMatrixWorld();
        // Without shadows (Low) a beam would shine through walls, so it ends at what it hits.
        if (preset.shadows) b.light.shadow.needsUpdate = b.light.position.distanceTo(camera.position) < 35;
        else b.light.distance = Math.min(RANGE, reach(s, RANGE) * 1.15 + 0.6);
      }
    },
  };
}
