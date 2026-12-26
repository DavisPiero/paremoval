// Models here are simple solids merged into one mesh, with painted-on colours.
import * as THREE from 'three';

export function part(geometry, color, pos, rot = [0, 0, 0], scale = [1, 1, 1]) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  g.applyMatrix4(new THREE.Matrix4().compose(
    new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale)));
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, c = new THREE.Color(color);
  const col = new Float32Array(p.count * 3), uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    c.toArray(col, i * 3);
    // Texture laid on along whichever way the surface faces. 25 cm per repeat.
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const u = ax > ay && ax > az ? p.getZ(i) : p.getX(i), v = ay > ax && ay > az ? p.getZ(i) : p.getY(i);
    uv[i * 2] = u * 4; uv[i * 2 + 1] = v * 4;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

// The same, but keeping a curved surface smooth instead of faceted.
export function smooth(geometry, color, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  geometry.applyMatrix4(new THREE.Matrix4().compose(
    new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale)));
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const p = g.attributes.position, n = g.attributes.normal, c = new THREE.Color(color), col = new Float32Array(p.count * 3), uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    c.toArray(col, i * 3);
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    uv[i * 2] = (ax > ay && ax > az ? p.getZ(i) : p.getX(i)) * 4; uv[i * 2 + 1] = (ay > ax && ay > az ? p.getZ(i) : p.getY(i)) * 4;
  }
  for (const name of Object.keys(g.attributes)) if (!['position', 'normal'].includes(name)) g.deleteAttribute(name);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

// A solid with rounded edges, for anything that should not look like a crate.
export function rounded(w, h, d, r = 0.03) {
  const g = new THREE.BoxGeometry(w, h, d, 6, 6, 6), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), q = new THREE.Vector3();
  r = Math.min(r, w / 2, h / 2, d / 2);
  // Pull the points of a finely cut box in to a rounded one, crowding them at the edges.
  const crowd = (x, half) => { const t = x / half, k = Math.sign(t) * Math.min(1, Math.abs(t) ** 0.6); return k * half; };
  for (let i = 0; i < p.count; i++) {
    v.set(crowd(p.getX(i), w / 2), crowd(p.getY(i), h / 2), crowd(p.getZ(i), d / 2));
    q.set(Math.max(-w / 2 + r, Math.min(w / 2 - r, v.x)), Math.max(-h / 2 + r, Math.min(h / 2 - r, v.y)), Math.max(-d / 2 + r, Math.min(d / 2 - r, v.z)));
    v.sub(q);
    if (v.lengthSq() < 1e-10) v.set(n.getX(i), n.getY(i), n.getZ(i));
    v.normalize();
    n.setXYZ(i, v.x, v.y, v.z);
    p.setXYZ(i, q.x + v.x * r, q.y + v.y * r, q.z + v.z * r);
  }
  return g;
}

// A side view cut out of a slab, edges rounded off and worn bare. pts: [forward, up] in metres;
// w: how thick. The way to get a strong outline for few polygons.
export function profile(color, pts, w, { bevel = 0.006, x = 0, worn = 0.4, holes = [] } = {}) {
  const shape = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
  for (const h of holes) shape.holes.push(new THREE.Path(h.map(([a, b]) => new THREE.Vector2(a, b))));
  const b = Math.min(bevel, w / 2 - 0.001), g = new THREE.ExtrudeGeometry(shape, { depth: w - b * 2, bevelEnabled: true, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 1, curveSegments: 6 });
  g.rotateY(Math.PI / 2); g.translate(x - w / 2 + b, 0, 0);
  return wear(smooth(g, color), worn);
}
// Rubs the paint off the edges: wherever a face looks neither up, along nor across.
export function wear(g, much = 0.4) {
  const n = g.attributes.normal, c = g.attributes.color;
  for (let i = 0; i < n.count; i++) {
    const k = Math.max(0, Math.min(1, (Math.abs(Math.abs(n.getX(i)) - 0.7) < 0.3 ? 1 : 0))) * much;
    c.setXYZ(i, c.getX(i) + (0.62 - c.getX(i)) * k, c.getY(i) + (0.6 - c.getY(i)) * k, c.getZ(i) + (0.56 - c.getZ(i)) * k);
  }
  return g;
}
// A front view cut out of a slab: pts [across, up], d deep, its middle at pos. Edges rubbed bare.
export function cut(color, pts, d, pos = [0, 0, 0], { rot = [0, 0, 0], bevel = 0.008, worn = 0.35, holes = [] } = {}) {
  const shape = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))), b = Math.min(bevel, d / 2 - 0.0005);
  for (const h of holes) shape.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ExtrudeGeometry(shape, { depth: d - b * 2, bevelEnabled: true, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 1 });
  g.translate(0, 0, b - d / 2);
  return wear(smooth(g, color, pos, rot), worn);
}
// A box with its edges knocked off. Twenty-eight triangles, where a rounded one takes over four hundred.
export const slab = (color, w, h, d, x = 0, y = 0, z = 0, rot = [0, 0, 0], bevel = 0.01, worn = 0.3) => cut(color, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], d, [x, y, z], { rot, bevel: Math.min(bevel, w / 2.2, h / 2.2), worn });
