// Draws a building from its box list (the same list the physics uses): photographed materials,
// a finish of its own for every room, and a few lamps that still work. Light bounces (gi.js).
// Each room has one mesh per material, and only rooms in view are drawn (visibility.js).
// One plain mesh of the whole building goes first, depth only: it casts every shadow, and
// it means the costly surface shading runs once per pixel, never on something hidden.
import * as THREE from 'three';
import { seededRandom } from '../../../shared/sim/math.js';
import { createDoors, leafBoxes } from './doors.js';
import { buildMarks, dressRoom } from './dressing.js';
import { fittings } from './fittings.js';
import { bounce, lit } from './gi.js';
import { FALLBACK, FINISHES, KINDS, PLACES, SURFACES } from './looks.js';
import { getTextures } from './textures.js';
import { createVisibility } from './visibility.js';

let looks = KINDS; // of the place being built
let finishes = new Map(); // room id -> { wall, floor, ceiling }
const lookOf = (box, room = box.room) => finishes.get(room)?.[box.kind] || looks[box.kind] || FALLBACK;
const LIFT = 1.75; // the pictures are mid-grey; this brings paint back to the brightness of paint

// Room colour casts (linear multipliers around 1).
const TINTS = [
  [0.93, 1.04, 0.84], // sickly green
  [0.98, 0.90, 1.08], // bruised purple
  [1.08, 0.98, 0.82], // dirty amber
  [0.86, 1.00, 0.99], // stagnant teal
  [1.10, 0.90, 0.86], // old blood
  [0.90, 0.95, 1.08], // cold blue
];
const FOG = 0x030205;
// How dark a place is, and how strong its lamps, are in looks.js (ambient, lamp).
const LAMP_COLORS = [0xffc46b, 0xd9ff8a, 0xffa25c, 0xb8ffd0];

// ---- Room colours ----

// Neighbouring rooms (joined by a door) never share a colour. The entrance is always amber.
function pickTints(level) {
  const choice = (PLACES[level.site] || PLACES.house).tints;
  const rnd = seededRandom((level.seed ?? 0) ^ 0x51ed27);
  const rooms = level.rooms || [], index = new Map(), out = new Map();
  for (const r of rooms) {
    const near = new Set();
    for (const d of level.doors || []) {
      if (d.a === r.id) near.add(index.get(d.b));
      if (d.b === r.id) near.add(index.get(d.a));
    }
    let free = choice.filter((i) => !near.has(i));
    if (!free.length) free = choice;
    const i = r.type === 'entrance' ? 2 : free[(rnd() * free.length) | 0];
    index.set(r.id, i);
    const k = 0.92 + rnd() * 0.16;
    out.set(r.id, TINTS[i].map((v) => v * k));
  }
  return out;
}

// A small top-down picture of the floor plan. RGB = room colour, A = distance to the
// nearest wall. Surfaces look themselves up in it, so one wall shared by two rooms
// takes the right colour on each side however the boxes were cut.
function roomMap(level) {
  const rooms = level.rooms || [];
  if (!rooms.length) {
    const t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
    t.needsUpdate = true;
    return { texture: t, rect: new THREE.Vector4(0, 0, 1, 1) };
  }
  const x0 = Math.min(...rooms.map((r) => r.x)) - 1, z0 = Math.min(...rooms.map((r) => r.z)) - 1;
  const w = Math.max(...rooms.map((r) => r.x + r.w)) + 1 - x0, d = Math.max(...rooms.map((r) => r.z + r.d)) + 1 - z0;
  const per = Math.min(5, 640 / Math.max(w, d)); // pixels per metre
  const nx = Math.ceil(w * per), nz = Math.ceil(d * per);
  const tints = pickTints(level), px = new Uint8Array(nx * nz * 4);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + ((i + 0.5) / nx) * w, z = z0 + ((j + 0.5) / nz) * d;
    let best = -Infinity, room = rooms[0];
    for (const r of rooms) {
      const inside = Math.min(x - r.x, r.x + r.w - x, z - r.z, r.z + r.d - z);
      if (inside > best) { best = inside; room = r; }
    }
    const t = tints.get(room.id), o = (j * nx + i) * 4;
    for (let c = 0; c < 3; c++) px[o + c] = Math.min(255, t[c] * 128);
    px[o + 3] = Math.min(1, Math.max(0, best / 1.5)) * 255;
  }
  const texture = new THREE.DataTexture(px, nx, nz);
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return { texture, rect: new THREE.Vector4(x0, z0, 1 / w, 1 / d) };
}

// The locked room (levels/secret.js) looks the same wherever it is: like nowhere else in there.
const SECRET_FINISH = { wall: ['panel', 0x4c8070], floor: ['carpet', 0x6a2f3a], ceiling: ['stucco', 0x6c5c50], trim: ['paintwood', 0xb08a20], skirting: ['wood', 0x4a2c1c] };
// Every room gets a finish that none of its neighbours has.
function pickFinishes(level) {
  const choice = FINISHES[level.site], out = new Map();
  if (!choice) return out;
  const rnd = seededRandom((level.seed ?? 0) ^ 0x2f11), index = new Map();
  for (const r of level.rooms || []) {
    if (r.type === 'secret') continue; // below
    const near = (level.doors || []).flatMap((d) => (d.a === r.id ? [index.get(d.b)] : d.b === r.id ? [index.get(d.a)] : []));
    const fits = choice.map((_, i) => i).filter((i) => !choice[i].only || choice[i].only.includes(r.type) || choice[i].only.includes(r.theme)), fresh = fits.filter((i) => !near.includes(i)), i = (fresh.length ? fresh : fits)[(rnd() * (fresh.length || fits.length)) | 0];
    index.set(r.id, i);
    const f = {};
    for (const kind of ['wall', 'floor', 'ceiling', 'trim', 'skirting']) if (choice[i][kind]) { const [mat, color, extra] = choice[i][kind]; f[kind] = { ...(looks[kind] || KINDS[kind]), mat, color, ...extra }; }
    out.set(r.id, f);
  }
  if (level.secret) out.set(level.secret.room, Object.fromEntries(Object.entries(SECRET_FINISH).map(([kind, [mat, color]]) => [kind, { ...(looks[kind] || KINDS[kind]), mat, color }])));
  return out;
}

// ---- Geometry ----

// Each face: normal axis, sign, then the box axes its texture runs along (u, v).
const FACES = [
  [0, 1, 2, 1], [0, -1, 2, 1], [1, 1, 0, 2], [1, -1, 0, 2], [2, 1, 0, 1], [2, -1, 0, 1],
];
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

// skip(box, axis, sign): true for a face nobody in this room can see.
function buildGeometry(boxes, metres, grain, origin, skip = () => false, room = undefined) {
  const n = boxes.length * 24;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  const col = new Float32Array(n * 3), face = new Float32Array(n * 4), look = new Float32Array(n * 3);
  const index = new Uint32Array(boxes.length * 36);
  const color = new THREE.Color(), p = new THREE.Vector3(), nv = new THREE.Vector3();
  const euler = new THREE.Euler(), rot = new THREE.Matrix4(), side = [new THREE.Vector3(), new THREE.Vector3()];
  let v = 0, t = 0;

  for (const box of boxes) {
    const kind = lookOf(box, room), s = [...box.size];
    // Walls overlap their neighbours by 2 mm, drawing only, so no hairline shows at the join.
    if (box.kind === 'wall') s[s[0] > s[2] ? 0 : 2] += 0.004;
    const turned = !!box.rot && box.rot.some((a) => Math.abs(a) > 1e-6);
    if (turned) rot.makeRotationFromEuler(euler.set(...box.rot, 'XYZ'));
    // Fixed per position, so the same building always looks the same.
    const pick = seededRandom(Math.round((box.pos[0] * 131 + box.pos[1] * 37 + box.pos[2] * 517) * 100));
    const shift = [pick() * 7, pick() * 7], shade = kind.own ? 0.8 + pick() * 0.4 : 1;
    color.set(kind.color).multiplyScalar(shade * LIFT);
    if (kind.own) { color.r *= 0.93 + pick() * 0.14; color.b *= 0.9 + pick() * 0.2; } // no two the same colour

    for (const [axis, sign, ua, va] of FACES) {
      if (skip(box, axis, sign)) continue;
      // Grain runs along the longer side of the face.
      const swap = grain && s[va] > s[ua];
      nv.set(0, 0, 0).setComponent(axis, sign);
      side[0].set(0, 0, 0).setComponent(ua, 1);
      side[1].set(0, 0, 0).setComponent(va, 1);
      const flip = side[0].cross(side[1]).dot(nv) < 0; // keep the triangles facing out
      const base = v;
      if (turned) nv.transformDirection(rot);
      for (const [cu, cv] of CORNERS) {
        p.set(0, 0, 0).setComponent(axis, (sign * s[axis]) / 2).setComponent(ua, (cu * s[ua]) / 2).setComponent(va, (cv * s[va]) / 2);
        // Texture position in metres: along the world for structure, along the box for the rest.
        let a = p.getComponent(ua), b = p.getComponent(va);
        if (kind.own || turned) { a += shift[0]; b += shift[1] + axis * 1.7; } else { a += box.pos[ua] + origin; b += box.pos[va] + origin * 0.7; }
        if (turned) p.applyMatrix4(rot);
        pos[v * 3] = p.x + box.pos[0]; pos[v * 3 + 1] = p.y + box.pos[1]; pos[v * 3 + 2] = p.z + box.pos[2];
        nv.toArray(nor, v * 3);
        uv[v * 2] = (swap ? b : a) / metres; uv[v * 2 + 1] = (swap ? a : b) / metres;
        color.toArray(col, v * 3);
        if (kind.own) { const k = 0.72 + pick() * 0.36; col[v * 3] *= k; col[v * 3 + 1] *= k; col[v * 3 + 2] *= k; } // each corner has had its own life
        face[v * 4] = ((cu + 1) / 2) * s[ua]; face[v * 4 + 1] = ((cv + 1) / 2) * s[va];
        face[v * 4 + 2] = s[ua]; face[v * 4 + 3] = s[va];
        look[v * 3] = kind.tint; look[v * 3 + 1] = kind.edge; look[v * 3 + 2] = kind.dado || 0;
        v++;
      }
      const order = flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
      for (const o of order) index[t++] = base + o;
    }
  }
  const g = new THREE.BufferGeometry();
  const put = (name, array, size) => g.setAttribute(name, new THREE.BufferAttribute(array.slice(0, v * size), size));
  put('position', pos, 3); put('normal', nor, 3); put('uv', uv, 2); put('color', col, 3); put('aFace', face, 4); put('aLook', look, 3);
  g.setIndex(new THREE.BufferAttribute(index.slice(0, t), 1));
  return g;
}

// The joinery along a wall: a skirting board, and whatever else the place has. Thin enough that
// nobody can feel it is not in the physics.
function edging(b, room) {
  const list = looks.edging || [], thin = b.size[0] < b.size[2] ? 0 : 2, long = 2 - thin, out = [];
  const middle = thin === 0 ? room.x + room.w / 2 : room.z + room.d / 2, side = Math.sign(middle - b.pos[thin]), low = b.pos[1] - b.size[1] / 2, high = b.pos[1] + b.size[1] / 2;
  const from = Math.max(b.pos[long] - b.size[long] / 2, long === 0 ? room.x : room.z), to = Math.min(b.pos[long] + b.size[long] / 2, long === 0 ? room.x + room.w : room.z + room.d);
  if (to - from < 0.1) return out;
  for (const [kind, y, h, deep] of list) {
    const at = y < 0 ? room.h + y : y;
    if (at - h / 2 < low - 0.01 || at + h / 2 > high + 0.01) continue;
    const pos = [0, at, 0], size = [0, h, 0];
    pos[thin] = b.pos[thin] + side * (b.size[thin] / 2 + deep / 2); size[thin] = deep; pos[long] = (from + to) / 2; size[long] = to - from;
    out.push({ kind, pos, size, room: room.id, drawn: true });
  }
  return out;
}

// Which boxes each room needs. A wall between two rooms goes to both, and each room gets
// only the side it can see.
function splitByRoom(level) {
  const rooms = level.rooms, sets = new Map(rooms.map((r) => [r.id, []]));
  for (const b of level.boxes) {
    if (b.kind === 'sky') continue; // solid, but nothing to see
    if (b.kind !== 'wall' && b.kind !== 'trim') { sets.get(b.room).push(b); continue; }
    for (const r of rooms) {
      if (level.secret && b.kind === 'wall' && (r.id === level.secret.room) !== (b.room === level.secret.room)) continue; // it has a skin of its own
      const near = Math.abs(b.pos[0] - (r.x + r.w / 2)) < (b.size[0] + r.w) / 2 + 0.15 && Math.abs(b.pos[2] - (r.z + r.d / 2)) < (b.size[2] + r.d) / 2 + 0.15;
      if (near && b.pos[1] - b.size[1] / 2 < r.h) { sets.get(r.id).push(b); if (b.kind === 'wall' && r.type !== 'secret') sets.get(r.id).push(...edging(b, r)); }
    }
  }
  return rooms.map((room) => { const extra = dressRoom(level, room, sets.get(room.id).filter((b) => b.kind === 'wall')); return {
    room, boxes: [...sets.get(room.id), ...extra.boxes], runs: extra.runs,
    skip(box, axis, sign) {
      if (box.kind === 'floor') return axis !== 1 || sign < 0;
      if (box.kind === 'ceiling') return axis !== 1 || sign > 0;
      if (box.kind !== 'wall') return false;
      if (axis === 1) return box.pos[1] - box.size[1] / 2 < 0.5 || sign > 0; // tops, and undersides on the floor
      const thin = box.size[0] < box.size[2] ? 0 : 2;
      if (axis !== thin) return false;
      const middle = axis === 0 ? room.x + room.w / 2 : room.z + room.d / 2;
      return (middle - box.pos[axis]) * sign < 0;
    },
  }; });
}

// ---- Material ----

// Adds to a standard Three.js material: room colour, large grime, dirt towards the floor, worn
// edges, damp, painted lower halves of walls, and bounced light. arm: the picture with shade,
// roughness and metal, read once instead of three times (there are only sixteen places to read from).
function grimy(material, shared, lampCount, maskLamps, { arm = null, rough = 1, wet = 0, metal = 1, free = false } = {}) {
  const own = { tArm: { value: arm }, uRough: { value: rough }, uWet: { value: wet }, uMetal: { value: metal } };
  return lit(material, `grimy-${lampCount}-${maskLamps}-${!!arm}-${free}`, (shader) => {
    for (const [k, v] of Object.entries({ ...shared, ...own })) if (typeof v === 'object') shader.uniforms[k] = v;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 aFace; attribute vec3 aLook;
        varying vec4 vFace; varying vec3 vLook; varying vec3 vWNor;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vFace = aFace; vLook = aLook;
        mat4 toWorld = modelMatrix;
        #ifdef USE_INSTANCING
          toWorld = toWorld * instanceMatrix;
        #endif
        vWNor = mat3(toWorld) * normal;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec4 vFace; varying vec3 vLook; varying vec3 vWNor;
        uniform sampler2D tRooms; uniform vec3 uStain;
        ${arm ? 'uniform sampler2D tArm; uniform float uRough; uniform float uWet; uniform float uMetal; vec3 gArm; float gDamp;' : ''}
        ${maskLamps ? `uniform vec4 uLampRoom[${lampCount}];` : ''}`)
      // Two looks at the same picture, turned and slid, patched together along the grime: no repeat to spot.
      .replace('#include <map_fragment>', `vec4 clouds = texture2D(tStrokes, vMapUv * 0.17 + 0.37);
        vec4 skin = texture2D(map, vMapUv);
        ${free ? 'skin = mix(skin, texture2D(map, mat2(0.8, -0.6, 0.6, 0.8) * vMapUv * 0.83 + 0.41), smoothstep(0.4, 0.6, clouds.a));' : ''}
        diffuseColor *= skin;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 wn = normalize(vWNor);
        vec4 room = texture2D(tRooms, (vGiPos.xz + wn.xz * 0.35 - uPlan.xy) * uPlan.zw);
        diffuseColor.rgb *= mix(vec3(1.0), room.rgb * 1.992, vLook.x * 0.6);
        // Grime clouds bigger than the texture repeat, to hide the repeat.
        float cloud = clouds.b, fine = clouds.a, flat_ = step(0.5, abs(wn.y));
        diffuseColor.rgb *= mix(vec3(0.72, 0.69, 0.68), vec3(1.08), cloud);
        // Damp and filth, placed by where in the building it is, and what has run down the walls.
        float along = abs(wn.x) > 0.5 ? vGiPos.z : vGiPos.x;
        ${arm ? `float damp = texture2D(tStrokes, (flat_ > 0.5 ? vGiPos.xz : vec2(along, vGiPos.y * 1.7)) * 0.043 + 0.13).b, run = texture2D(tStrokes, vec2(along * 0.31, vGiPos.y * 0.03 + 0.6)).a;
        diffuseColor.rgb *= mix(vec3(1.0), uStain, smoothstep(0.46, 0.8, damp + (fine - 0.5) * 0.25) * 0.85);
        diffuseColor.rgb *= 1.0 - 0.5 * (1.0 - flat_) * smoothstep(0.56, 0.82, run) * smoothstep(0.25, 0.6, damp + 0.15);` : 'diffuseColor.rgb *= mix(vec3(1.0), uStain, smoothstep(0.5, 0.9, cloud) * 0.6);'}
        // The lower half of a wall in gloss paint, with a line where the two meet.
        float lower = step(vGiPos.y, vLook.z) * step(0.01, vLook.z) * (1.0 - flat_);
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.34, 0.41, 0.39), lower);
        diffuseColor.rgb *= 1.0 - 0.7 * (1.0 - flat_) * step(abs(vGiPos.y - vLook.z), 0.018) * step(0.01, vLook.z);
        // Dirt creeps up from the floor, and gathers on floors and ceilings along the walls.
        float low = smoothstep(0.0, 0.5 + cloud * 0.6, vGiPos.y + fine * 0.2);
        float nook = smoothstep(0.0, 0.6, room.a + (fine - 0.5) * 0.5);
        diffuseColor.rgb *= mix(mix(vec3(0.55, 0.5, 0.45), vec3(1.0), low), mix(vec3(0.55, 0.52, 0.5), vec3(1.0), nook), flat_);
        // Worn, chipped edges.
        vec2 e2 = min(vFace.xy, vFace.zw - vFace.xy);
        float e = min(e2.x, e2.y) + (fine - 0.5) * 0.05;
        float worn = (1.0 - smoothstep(0.004, 0.016 + fwidth(e), e)) * vLook.y;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.5 + vec3(0.05, 0.045, 0.035), worn * 0.7);
        ${arm ? `gArm = texture2D(tArm, vMapUv).rgb;
        gDamp = uWet * flat_ * step(0.0, wn.y) * smoothstep(0.52, 0.66, cloud * 0.75 + fine * 0.35 - gArm.r * 0.08);
        diffuseColor.rgb *= 1.0 - gDamp * 0.55;
        gArm.g = mix(clamp(gArm.g * uRough * mix(1.12, 0.9, cloud) - lower * 0.35, 0.06, 1.0), 0.05, gDamp);` : ''}`);
    // Edges are rounded off, as if every box had been planed: the surface leans over towards the
    // edge, so light runs along it. Boxes that make up the building itself (edge 0) stay square.
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if ( vLook.y > 0.0 ) {
        vec2 b2 = min( vFace.xy, vFace.zw - vFace.xy ); float wide = min( 0.022, min( vFace.z, vFace.w ) * 0.22 );
        vec2 lean = max( vec2( 0.0 ), 1.0 - b2 / wide ); float h = - dot( lean, lean ) * 0.5 * wide;
        vec3 sx = dFdx( vViewPosition ), sy = dFdy( vViewPosition ), gx = cross( sy, nonPerturbedNormal ), gy = cross( nonPerturbedNormal, sx ); float det = dot( sx, gx );
        vec3 slope = ( dFdx( h ) * gx + dFdy( h ) * gy ) * sign( det ) / max( abs( det ), 1e-9 ); float steep = length( slope );
        normal = normalize( normal - slope * min( 1.0, 1.1 / max( steep, 1e-4 ) ) );
      }`);
    if (arm) {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gArm.g;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness + gArm.b * uMetal;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize( mix( normal, nonPerturbedNormal, gDamp * 0.94 ) );')
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= gArm.r; reflectedLight.indirectSpecular *= gArm.r;');
    }
    // Same light, less work. For a light that can't reach this spot, or is behind the
    // surface, skip the shadow lookup and the shading: they are the costliest part and the
    // answer is zero. On Low, which has no lamp shadows, keep each lamp inside its own room.
    const facing = 'directLight.visible = directLight.visible && dot( geometryNormal, directLight.direction ) > 0.0;';
    const lamp = 'getPointLightInfo( pointLight, geometryPosition, directLight );', torch = 'getSpotLightInfo( spotLight, geometryPosition, directLight );';
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>',
      THREE.ShaderChunk.lights_fragment_begin
        .replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? (.*) : 1\.0;/g, 'if ( directLight.visible && receiveShadow ) { directLight.color *= $1; }')
        .replace(/^(\s*)(RE_Direct\( .*;)$/gm, '$1if ( directLight.visible ) { $2 }')
        .replace(torch, `${torch}\n${facing}`)
        .replace(lamp, `${lamp}\n${facing}
        ${maskLamps ? `#if UNROLLED_LOOP_INDEX < ${lampCount}
        {
          vec4 r = uLampRoom[ i ];
          vec2 o = max( r.xy - vGiPos.xz, vGiPos.xz - r.zw );
          directLight.color *= 1.0 - smoothstep( 0.1, 0.5, max( o.x, o.y ) );
        }
        #endif` : ''}`));
  }, { world: true });
}

// ---- Lamps ----

// Rooms a lamp's light can get into: its own, then on through doorways (or the cracks).
function litRooms(level, lamp, range) {
  const out = new Set([lamp.room]);
  for (const id of out) level.doors.forEach((d) => {
    if ((d.a !== id && d.b !== id) || Math.hypot(d.pos[0] - lamp.pos.x, d.pos[2] - lamp.pos.z) > range) return;
    out.add(d.a === id ? d.b : d.a);
  });
  return out;
}

const RANGE = 13, SWING = 7; // m: how far a lamp reaches, and how near a door must be to redraw its shadow
function buildLamps(level, preset, scene, uniforms, place) {
  const colors = place.lampColors || LAMP_COLORS;
  const lamps = (level.lamps || []).map((l, i) => {
    const rnd = seededRandom(((level.seed ?? 0) * 31 + i * 977) | 0);
    const kind = l.steady ? 1 : rnd();
    return {
      pos: new THREE.Vector3(...l.pos), room: l.room, on: l.on !== false,
      color: new THREE.Color(l.color ?? colors[(rnd() * colors.length) | 0]), power: l.power ?? 1, shape: l.shape || place.fitting || 'tube',
      flicker: kind < 0.25 ? 'failing' : kind < 0.55 ? 'nervous' : 'steady',
      phase: rnd() * 100, level: 1,
    };
  });
  const count = preset.lampLights ?? 3, lights = [];
  const shadowSize = preset.shadows ? preset.lampShadowSize || 0 : 0;
  // A fixed set of real lights. They move between lamps; none is ever added or removed.
  for (let i = 0; i < count; i++) {
    const light = new THREE.PointLight(0xffffff, 0, RANGE, 2);
    light.position.set(0, -50, 0);
    if (shadowSize) {
      light.castShadow = true;
      light.shadow.mapSize.set(shadowSize, shadowSize);
      light.shadow.camera.near = 0.15;
      light.shadow.bias = -0.004;
      light.shadow.normalBias = 0.02;
      // The building never moves, so the shadow is drawn once each time the light moves.
      light.shadow.autoUpdate = false;
      light.shadow.needsUpdate = true;
    }
    scene.add(light);
    lights.push({ light, lamp: null, fade: 0 });
  }
  if (!lamps.length) return { update() {}, out() {}, blaze() {}, lamps };

  const glass = fittings(scene, lamps, lit), c = new THREE.Color();
  const roomOf = new Map((level.rooms || []).map((r) => [r.id, r]));
  const live = lamps.filter((l) => l.on), inRoom = new Map();
  for (const l of live) inRoom.set(l.room, [...(inRoom.get(l.room) || []), l]);
  const near = new Set();
  let time = 0, check = 0, rest = 0;

  const safe = new Set((level.rooms || []).filter((r) => ['entrance', 'lift', 'secret'].includes(r.type)).map((r) => r.id));
  const out = new Map(), sag = new Set(); let blaze = 0; // sag: they only go dim, all at once.
  // rooms where something has put the lamps out, and until when. blaze: every lamp full on until then
  return { lamps, out(room, secs, brown) { out.set(room, time + secs); if (brown) sag.add(room); else sag.delete(room); }, blaze(secs) { blaze = time + secs; }, update(dt, camera, moving, seen, monsters) {
    time += dt;
    for (const [r, until] of out) if (time > until) out.delete(r);
    let changed = false;
    lamps.forEach((l, i) => {
      if (!l.on) return;
      if (time < blaze || l.level > 1.05) { const v = time < blaze ? 1.9 * (blaze - time > 10.4 && Math.sin(time * 51) > 0 ? 0.2 : 1) : 1; if (Math.abs(v - l.level) < 0.01) return; l.level = v; glass.set(i, c.copy(l.color).multiplyScalar(9 * v)); if (uniforms.level) uniforms.level(l.room, v); changed = true; return; }
      // Lamps stutter when one of them is near, and all but die when it stands underneath.
      let near = 99;
      if (!safe.has(l.room)) for (const m of monsters) near = Math.min(near, Math.hypot(m.x - l.pos.x, m.z - l.pos.z));
      if (l.flicker === 'steady' && near > 7 && l.level === 1 && !out.has(l.room)) return;
      const t = time + l.phase;
      let v = l.flicker === 'steady' ? 1 : 0.93 + 0.07 * Math.sin(t * 31);
      if (near < 7) v *= near < 2.6 ? 0.06 + 0.1 * (Math.sin(t * 43) > 0.6) : Math.sin(t * 39) * Math.sin(t * 17.7) > 0.25 - near * 0.05 ? 1 : 0.2;
      if (l.flicker === 'failing') {
        // Mostly fine, then a burst of stutters every few seconds.
        const burst = Math.sin(t * 0.9) + Math.sin(t * 0.37 + 1.3) > 1.05;
        if (burst) v *= Math.sin(t * 47) * Math.sin(t * 29.3) > 0.1 ? 0.12 : 0.85;
      }
      if (out.has(l.room)) { const left = out.get(l.room) - time; v = sag.has(l.room) ? 0.16 + 0.12 * Math.sin(time * 23) : left < 0.5 && Math.sin(t * 61) > 0.3 ? 0.5 : 0; } // stuttering as they come back
      if (Math.abs(v - l.level) < 0.01) return;
      l.level = v;
      glass.set(i, c.copy(l.color).multiplyScalar(9 * v));
      if (uniforms.level) { const all = inRoom.get(l.room); uniforms.level(l.room, all.reduce((n, o) => n + o.level, 0) / all.length); }
      changed = true;
    });
    if (changed) glass.changed();

    check -= dt;
    if (check <= 0) { // which lamps matter changes slowly
      check = 0.2;
      for (const l of live) l.dist = l.pos.distanceToSquared(camera.position);
      live.sort((a, b) => a.dist - b.dist);
      near.clear();
      for (let i = 0; i < Math.min(count, live.length); i++) near.add(live[i]);
    }
    let moved = false; // at most one light moves per frame, to spread the shadow cost
    for (let i = 0; i < lights.length; i++) {
      const s = lights[i];
      if (s.lamp && !near.has(s.lamp)) {
        s.fade = Math.max(0, s.fade - dt * 2.5);
        if (s.fade === 0) s.lamp = null;
      }
      if (!s.lamp && !moved) {
        const next = live.find((l) => near.has(l) && !lights.some((o) => o.lamp === l));
        if (next) {
          moved = true;
          s.lamp = next;
          s.light.position.copy(next.pos); s.light.position.y -= 0.16;
          s.light.color.copy(next.color);
          if (shadowSize) s.light.shadow.needsUpdate = true;
          const r = roomOf.get(next.room);
          if (r) uniforms.uLampRoom.value[i].set(r.x, r.z, r.x + r.w, r.z + r.d);
          else uniforms.uLampRoom.value[i].set(-1e4, -1e4, 1e4, 1e4);
        }
      } else if (s.lamp && near.has(s.lamp)) s.fade = Math.min(1, s.fade + dt * 2.5);
      // Doors swing through the light, so their shadow has to follow.
      if (shadowSize && s.lamp && moving.some((l) => Math.hypot(l.hx - s.light.position.x, l.hz - s.light.position.z) < SWING)) s.stale = true;
      // Nothing this lamp can reach is in view: switch it off and save its shadow lookups.
      if (s.lamp && (!s.reach || s.reach.lamp !== s.lamp)) s.reach = { lamp: s.lamp, rooms: litRooms(level, s.lamp, RANGE) };
      const wanted = s.lamp && [...s.reach.rooms].some((id) => seen.has(id));
      s.light.intensity = wanted ? place.lamp * s.lamp.power * s.fade * s.lamp.level : 0;
    }
    // A lamp's shadow is six pictures. One lamp at a time, the nearest first, and not every frame:
    // redrawing all of them for every step of a door was the stutter you felt walking through it.
    if (shadowSize && (rest -= 1) <= 0) {
      const next = lights.filter((s) => s.stale && s.light.intensity > 0).sort((a, b) => a.light.position.distanceToSquared(camera.position) - b.light.position.distanceToSquared(camera.position))[0];
      if (next) { next.stale = false; next.light.shadow.needsUpdate = true; rest = 3; }
    }
  } };
}

// ---- The scene ----

// Night over the places with no roof: a low moon, thin cloud and a few stars.
function addSky(scene) {
  const dome = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }',
    fragmentShader: `varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec3 d = normalize(vDir); vec2 p = d.xz / max(d.y, 0.08);
        float cloud = noise(p * 1.4) * 0.6 + noise(p * 3.7) * 0.4, moon = dot(d, normalize(vec3(0.45, 0.62, -0.62)));
        vec3 c = mix(vec3(0.010, 0.016, 0.018), vec3(0.030, 0.045, 0.040), cloud);
        c += vec3(0.9, 0.95, 0.7) * smoothstep(0.9965, 0.9975, moon) * (0.35 + 0.65 * (1.0 - cloud)) + vec3(0.10, 0.12, 0.08) * pow(max(moon, 0.0), 40.0);
        c += vec3(0.5) * step(0.9985, hash(floor(d.xz / max(d.y, 0.2) * 90.0))) * (1.0 - cloud);
        gl_FragColor = vec4(c * smoothstep(-0.02, 0.2, d.y), 1.0);
      }`,
  }));
  dome.frustumCulled = false;
  dome.renderOrder = -2;
  scene.add(dome);
}

// Snow coming down, or sparks going up: one draw call that goes wherever you go. Snow stays out of
// rooms with a roof (a small picture of the plan says where they are).
function drifting(level, scene, { color, fall, wind, size, open }) {
  const N = 900, S = 128, place = new Float32Array(N * 3), rnd = seededRandom(91), px = new Uint8Array(S * S * 4), rooms = level.rooms;
  for (let i = 0; i < N * 3; i++) place[i] = rnd();
  const x0 = Math.min(...rooms.map((r) => r.x)), z0 = Math.min(...rooms.map((r) => r.z)), w = Math.max(...rooms.map((r) => r.x + r.w)) - x0, d = Math.max(...rooms.map((r) => r.z + r.d)) - z0;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const x = x0 + ((i + 0.5) / S) * w, z = z0 + ((j + 0.5) / S) * d; if (rooms.some((r) => r.type !== 'lift' && (!open || r.sky) && x > r.x && x < r.x + r.w && z > r.z && z < r.z + r.d)) px[(j * S + i) * 4] = 255; }
  const map = new THREE.DataTexture(px, S, S); map.needsUpdate = true;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(place, 3));
  const u = { uTime: { value: 0 }, uEye: { value: new THREE.Vector3() }, uColor: { value: new THREE.Color(color) }, uMap: { value: map }, uPlace: { value: new THREE.Vector4(x0, z0, 1 / w, 1 / d) } };
  const dots = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false,
    vertexShader: `uniform float uTime; uniform vec3 uEye; uniform sampler2D uMap; uniform vec4 uPlace; varying float vSeen;
      void main() {
        vec3 span = vec3( 16.0, 5.0, 16.0 ), p = position * span; float k = position.x * 40.0;
        p += vec3( ${wind.toFixed(2)} * uTime + sin( uTime * 0.9 + k ) * 0.35, ${(-fall).toFixed(2)} * uTime * ( 0.7 + position.z * 0.6 ), 0.4 * ${wind.toFixed(2)} * uTime + cos( uTime * 0.7 + k ) * 0.35 );
        vec3 from = vec3( uEye.x - 8.0, 0.0, uEye.z - 8.0 ); p = from + mod( p - from, span );
        vec4 at = viewMatrix * vec4( p, 1.0 ); float far = length( at.xyz );
        vSeen = step( 0.5, texture2D( uMap, ( p.xz - uPlace.xy ) * uPlace.zw ).r ) * smoothstep( 0.4, 1.2, far ) * ( 1.0 - smoothstep( 4.5, 8.0, far ) );
        gl_Position = projectionMatrix * at; gl_PointSize = vSeen > 0.0 ? max( 1.5, ${size.toFixed(3)} * 700.0 * ( 0.6 + position.y * 0.8 ) / max( 0.3, far ) ) : 0.0;
      }`,
    fragmentShader: 'uniform vec3 uColor; varying float vSeen; void main() { float r = length( gl_PointCoord - 0.5 ); if ( r > 0.5 || vSeen <= 0.0 ) discard; gl_FragColor = vec4( uColor, vSeen * 0.8 * ( 1.0 - smoothstep( 0.2, 0.5, r ) ) ); }',
  }));
  dots.name = 'drift'; dots.frustumCulled = false; dots.matrixAutoUpdate = false; scene.add(dots);
  return { update(dt, eye) { u.uTime.value = (u.uTime.value + dt) % 3600; u.uEye.value.copy(eye); }, dispose() { map.dispose(); } };
}

const WETTABLE = new Set(['tile', 'concrete', 'garage', 'earth', 'lino', 'checker', 'tread']);
export function buildBuildingScene(plan_, preset, leaves) {
  const level = { ...plan_, boxes: plan_.boxes.filter((b) => b.kind !== 'hidden') }; // solid, and drawn by somebody else (screens.js)
  const place = PLACES[level.site] || PLACES.house, fog = place.fogColor ?? FOG;
  looks = { ...KINDS, ...place.kinds, edging: place.edging };
  finishes = pickFinishes(level);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(fog);
  scene.fog = new THREE.FogExp2(fog, place.fog / (preset.view ?? 1));
  if (place.sky) addSky(scene);

  const textures = getTextures(preset);
  const plan = roomMap(level);
  const lampCount = preset.lampLights ?? 3;
  const maskLamps = !preset.shadows;
  const shared = {
    tRooms: { value: plan.texture }, uStain: { value: new THREE.Color(place.stain ?? 0x8c7c66) },
    uLampRoom: { value: Array.from({ length: lampCount }, () => new THREE.Vector4(-1e4, -1e4, 1e4, 1e4)) },
  };

  // Slides the surfaces along, so two buildings never have the same stains by the front door.
  const origin = Math.floor(seededRandom((level.seed ?? 0) + 5)() * 40) * 0.6; // whole floor tiles

  const materials = {};
  const split = splitByRoom(level), used = new Set([...split.flatMap(({ room, boxes }) => boxes.map((b) => lookOf(b, room.id).mat)), 'wood', lookOf({ kind: 'door' }).mat]);
  const surface = (name) => {
    const s = SURFACES[name]; if (s.glow) { // coals: nearly black crust, and what shows between it
      const m = new THREE.MeshBasicMaterial({ vertexColors: true, map: used.has('rock') ? textures.rock : null });
      if (m.map) { m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'float ash = dot( texture2D( map, vMapUv * 2.3 ).rgb, vec3( 0.333 ) ), crust = smoothstep( 0.15, 0.03, ash ); diffuseColor.rgb = mix( vec3( 0.05, 0.022, 0.018 ) * ( 0.2 + 3.0 * ash ), diffuseColor.rgb * 1.5, crust );'); }; m.customProgramCacheKey = () => 'coals'; }
      return m;
    } const map = textures[name];
    const m = grimy(preset.rich === false
      ? new THREE.MeshLambertMaterial({ map, vertexColors: true })
      : new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 1, metalness: s.metal ?? 0, normalMap: textures.bumps(name), normalScale: new THREE.Vector2(s.bump, s.bump) }), shared, lampCount, maskLamps, preset.rich === false ? {} : { free: !!s.free, arm: textures.shade(name), rough: s.rough, wet: Math.max(s.wet || 0, WETTABLE.has(name) ? place.wet || 0 : 0), metal: s.metal === undefined ? 0 : 1 });
    m.shadowSide = THREE.DoubleSide; // stops lamp light leaking under walls
    return m;
  };
  for (const name of Object.keys(SURFACES)) if (used.has(name)) materials[name] = surface(name);

  // The whole building as bare shapes: depth and shadows.
  const whole = buildGeometry(level.boxes.filter((b) => b.kind !== 'sky'), 1, false, 0);
  for (const name of ['normal', 'uv', 'color', 'aFace', 'aLook']) whole.deleteAttribute(name);
  const solid = new THREE.Mesh(whole, new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2, fog: false, shadowSide: THREE.DoubleSide }));
  solid.name = 'solid';
  solid.renderOrder = -1;
  solid.castShadow = true;
  solid.matrixAutoUpdate = false;
  scene.add(solid);

  const rooms = split.map(({ room, boxes, runs, skip }) => {
    const group = new THREE.Group(), groups = {};
    for (const box of boxes) (groups[lookOf(box, room.id).mat] ||= []).push(box);
    for (const [name, list] of Object.entries(groups)) {
      const mesh = new THREE.Mesh(buildGeometry(list, SURFACES[name].metres, ['wood', 'paintwood', 'drawn'].includes(name), origin, (b, ...of) => !b.drawn && skip(b, ...of), room.id), materials[name]);
      mesh.name = `room-${room.id}-${name}`;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
    }
    const stains = buildMarks(level, room, runs); if (stains) group.add(stains);
    group.userData.room = room.id;
    scene.add(group);
    return { id: room.id, group, room };
  });
  const doors = createDoors(scene, leaves, buildGeometry(leafBoxes, SURFACES[lookOf({ kind: 'door' }).mat].metres, true, 0), surface(lookOf({ kind: 'door' }).mat));

  // Just enough that a doorway a few steps away is a darker shape, not nothing.
  scene.add(new THREE.HemisphereLight(0x9a9cb8, 0x6c6a5a, place.ambient));

  const visibleRooms = createVisibility(level);
  // Under open sky you can see the tower over the walls.
  const towers = place.sky ? level.rooms.filter((r) => r.type === 'shaft').map((r) => r.id) : [];
  const lamps = buildLamps(level, preset, scene, shared, place), c = new THREE.Color();
  // What the lamps throw back off the walls. Extra lamps (spots at headquarters) come with the level.
  const river = (b) => !!level.river && b.kind === 'ember' && b.pos[1] < -0.5 && level.river.rooms.includes(b.room); // the bed of the Styx shines all over
  const light = bounce(level, {
    hot: (b) => (river(b) ? [2.3, 0.56, 0.07] : null),
    sky: place.sky ? [0.05, 0.075, 0.085].map((v) => v * (place.moon ?? 1)) : [0, 0, 0],
    colorOf(b) { const k = lookOf(b); c.set(k.color).multiplyScalar(LIFT * 0.27 * (SURFACES[k.mat]?.dull ?? 1)); return [c.r, c.g, c.b].map((v) => Math.min(0.85, v)); },
    lamps: [...lamps.lamps.filter((l) => l.on).map((l) => ({ x: l.pos.x, y: l.pos.y - 0.2, z: l.pos.z, r: l.color.r, g: l.color.g, b: l.color.b, power: place.lamp * l.power, range: RANGE, decay: 2 })), ...(level.spots3d || []),
      ...(level.site === 'arcade' ? level.screens.map((s, i) => ({ x: s.pos[0] + s.face[0] * 0.25, y: s.pos[1], z: s.pos[2] + s.face[1] * 0.25, r: [0.9, 0.5, 0.7][i % 3], g: [0.45, 0.6, 0.4][i % 3], b: [0.5, 1, 0.95][i % 3], power: 1.1, range: 4.5, decay: 2 })) : []),
      // Fire and glowing machinery light the room they stand in. Only the big pieces.
      ...level.boxes.filter((b) => place.glow?.[b.kind] && !river(b) && (b.size[0] * b.size[2] > 0.3 || b.size[1] > 1.2)).flatMap((b) => { const [r, g, l] = place.glow[b.kind], tall = b.size[1] > 1.2, one = (x, y) => ({ x, y, z: b.pos[2], r, g, b: l, power: tall ? 5 : 7, range: 7, decay: 2 }); return tall ? [one(b.pos[0] - 0.7, b.pos[1]), one(b.pos[0] + 0.7, b.pos[1])] : [one(b.pos[0], b.pos[1] + 0.75)]; })],
  });
  shared.level = light.level;
  const drift = place.drift && drifting(level, scene, place.drift);
  return {
    scene, light,
    dispose() { drift?.dispose(); light.dispose(); plan.texture.dispose(); },
    dark: lamps.out, // (room, seconds, only dim?)
    blaze: lamps.blaze, // (seconds)
    view(k) { scene.fog.density = place.fog / k; },
    // The colour of what stands round about here, for the light your lamp throws back.
    paint(x, z, up, into) { const r = (level.rooms || []).find((o) => x > o.x - 0.2 && x < o.x + o.w + 0.2 && z > o.z - 0.2 && z < o.z + o.d + 0.2), k = lookOf({ kind: up ? 'floor' : 'wall' }, r?.id); return into.set(k.color); },
    // What is underfoot, for the sound of it.
    ground(x, z) { const r = (level.rooms || []).find((o) => x > o.x && x < o.x + o.w && z > o.z && z < o.z + o.d); return lookOf({ kind: 'floor' }, r?.id).mat; },
    update(dt, camera, monsters = []) {
      const moving = doors.update(dt);
      const seen = visibleRooms(camera);
      const far = 2.3 / scene.fog.density, { x, z } = camera.position; // past this the dark has swallowed it
      for (const { id, group, room: r } of rooms) group.visible = (seen.has(id) || towers.includes(id)) && Math.hypot(Math.max(r.x - x, 0, x - r.x - r.w), Math.max(r.z - z, 0, z - r.z - r.d)) < far;
      lamps.update(dt, camera, moving, seen, monsters);
      light.update(dt); drift?.update(dt, camera.position);
      return seen;
    },
  };
}
