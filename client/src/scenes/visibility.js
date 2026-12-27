// Works out which rooms can be seen from where the camera is: start in its room, look
// through each open doorway, and keep only the part of the picture that doorway covers.
// Rooms round corners are never drawn, and nobody can tell. A shut door still counts as a
// way through: light shows in the cracks round it.
import * as THREE from 'three';

export function createVisibility(level) {
  const rooms = level.rooms || [], all = new Set(rooms.map((r) => r.id));
  const doors = (level.doors || []).map((d) => {
    // see: a wide arch over water. You walk through a part of it (pos), and look through all of it.
    // up: a second doorway straight above this one.
    const half = (d.see ? d.see[1] : d.width) / 2 + 0.05, t = 0.13, low = d.see ? -0.5 : 0, h = d.see ? d.see[2] : (d.up || 0) + d.height + 0.1, corners = [], px = d.see && d.axis === 'z' ? d.see[0] : d.pos[0], pz = d.see && d.axis === 'x' ? d.see[0] : d.pos[2];
    for (const u of [-half, half]) for (const v of [-t, t]) for (const y of [low, h]) {
      corners.push(new THREE.Vector4(px + (d.axis === 'z' ? u : v), y, pz + (d.axis === 'z' ? v : u), 1));
    }
    return { ...d, corners, px, pz, wide: half + 0.45 };
  });
  const byRoom = new Map(rooms.map((r) => [r.id, doors.filter((d) => d.a === r.id || d.b === r.id)]));
  const seen = new Set(), path = new Set(), view = new THREE.Matrix4(), c = new THREE.Vector4();

  // The rectangle of screen this doorway covers, cut down to `clip`. Null if none.
  function cover(door, clip) {
    let x0 = 1, x1 = -1, y0 = 1, y1 = -1, behind = 0;
    for (const p of door.corners) {
      c.copy(p).applyMatrix4(view);
      if (c.w < 0.05) { behind++; continue; }
      x0 = Math.min(x0, c.x / c.w); x1 = Math.max(x1, c.x / c.w);
      y0 = Math.min(y0, c.y / c.w); y1 = Math.max(y1, c.y / c.w);
    }
    if (behind === door.corners.length) return null;
    if (behind) return clip; // partly beside you: assume it fills the view
    const out = [Math.max(x0, clip[0]), Math.min(x1, clip[1]), Math.max(y0, clip[2]), Math.min(y1, clip[3])];
    return out[0] < out[1] && out[2] < out[3] ? out : null;
  }
  function look(id, clip, x, z) {
    seen.add(id);
    path.add(id);
    for (const door of byRoom.get(id)) {
      const next = door.a === id ? door.b : door.a;
      if (path.has(next)) continue;
      const near = Math.hypot(x - door.px, z - door.pz) < door.wide;
      const part = near ? clip : cover(door, clip);
      if (part) look(next, part, x, z);
    }
    path.delete(id);
  }
  return function visibleRooms(camera) {
    const { x, z } = camera.position, home = rooms.find((r) => x >= r.x && x <= r.x + r.w && z >= r.z && z <= r.z + r.d);
    if (!home) return all;
    camera.updateMatrixWorld();
    view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse.copy(camera.matrixWorld).invert());
    seen.clear();
    look(home.id, [-1, 1, -1, 1], x, z);
    return seen;
  };
}
