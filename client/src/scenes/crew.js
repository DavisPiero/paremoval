// Everyone else in the building: their hazmat men and their torch beams.
import * as THREE from 'three';
import { MAX_PLAYERS } from '../../../shared/net/protocol.js';
import { createHazmat } from './hazmat.js';

const BEAM = 95, RANGE = 20;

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
    return { light, owner: null, level: 0 };
  });
  const dir = new THREE.Vector3();

  return {
    men,
    // others: [{ id, name, color, state }]. reach(state, max): metres until their beam hits something.
    update(dt, others, camera, reach) {
      for (const [id, man] of men) if (!others.some((o) => o.id === id)) { man.dispose(); men.delete(id); }
      for (const o of others) {
        if (!men.has(o.id)) { men.set(o.id, createHazmat(o, preset)); scene.add(men.get(o.id).root); }
        men.get(o.id).update(o.state, dt);
      }
      for (const b of beams) if (b.owner !== null && !men.has(b.owner)) b.owner = null;
      for (const o of others) if (!beams.some((b) => b.owner === o.id)) { const free = beams.find((b) => b.owner === null); if (free) free.owner = o.id; }
      for (const b of beams) {
        const s = others.find((o) => o.id === b.owner)?.state;
        b.level += ((s?.light ? 1 : 0) - b.level) * (1 - Math.exp(-28 * dt));
        if (b.level < 0.01) b.level = 0;
        b.light.intensity = BEAM * b.level;
        if (!s || !b.level) continue;
        const c = Math.cos(s.pitch), low = s.crouched ? 0.5 : 0;
        dir.set(-Math.sin(s.yaw) * c, Math.sin(s.pitch), -Math.cos(s.yaw) * c);
        // From the lamp in his right hand, just in front of the belly.
        b.light.position.set(s.x + Math.cos(s.yaw) * 0.3 + dir.x * 0.34, s.y + 0.72 * (1 - low), s.z - Math.sin(s.yaw) * 0.3 + dir.z * 0.34);
        b.light.target.position.copy(b.light.position).addScaledVector(dir, 5);
        b.light.target.updateMatrixWorld();
        // Without shadows (Low) a beam would shine through walls, so it ends at what it hits.
        if (preset.shadows) b.light.shadow.needsUpdate = b.light.position.distanceTo(camera.position) < 35;
        else b.light.distance = Math.min(RANGE, reach(s, RANGE) * 1.15 + 0.6);
      }
    },
  };
}
