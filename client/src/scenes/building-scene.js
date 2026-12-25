// Draws a building from its box list (the same list the physics uses): scratched,
// grimy, almost dark, with a colour cast per room and a few lamps that still work.
// All boxes of one material become one mesh, so ~900 boxes cost about five draw calls.
import * as THREE from 'three';
import { seededRandom } from '../../../shared/sim/math.js';
import { getTextures } from './textures.js';

// How each kind of box looks.
//   mat: texture. color: paint. tint: how much of the room's colour it takes (0..1).
//   edge: worn pale edges, 0 = none. Structure has none, or wall joins would show.
//   own: true = the texture is shifted per box, so two crates never match.
const KINDS = {
  floor: { mat: 'tile', color: 0x9a948c, tint: 0.5, edge: 0 },
  wall: { mat: 'plaster', color: 0xb4aea2, tint: 1, edge: 0 },
  ceiling: { mat: 'plaster', color: 0x6c6868, tint: 0.7, edge: 0 },
  trim: { mat: 'wood', color: 0x77685c, tint: 0.45, edge: 0.25 },
  wood: { mat: 'wood', color: 0xa87a52, tint: 0.15, edge: 0.45, own: true },
  crate: { mat: 'wood', color: 0xb8925a, tint: 0.1, edge: 0.6, own: true },
  metal: { mat: 'metal', color: 0x7f9290, tint: 0.2, edge: 0.5, own: true },
  fabric: { mat: 'fabric', color: 0x8d5560, tint: 0.2, edge: 0.15, own: true },
  // Things to climb: the palest, most worn edges in the building, so they read in the dark.
  ledge: { mat: 'wood', color: 0xc0a468, tint: 0.1, edge: 1, own: true },
  step: { mat: 'metal', color: 0x8a9690, tint: 0.2, edge: 0.7, own: true },
  ramp: { mat: 'metal', color: 0x8a9690, tint: 0.2, edge: 0.7, own: true },
};
const FALLBACK = { mat: 'plaster', color: 0x8c8880, tint: 0.3, edge: 0.4, own: true };

// Metres covered by one repeat of each texture, and how it takes light.
const SURFACES = {
  plaster: { metres: 2.6, roughness: 0.95, metalness: 0, bump: 1.2 },
  tile: { metres: 2.4, roughness: 0.62, metalness: 0, bump: 0.8 },
  wood: { metres: 1.3, roughness: 0.8, metalness: 0, bump: 1.2 },
  metal: { metres: 1.5, roughness: 0.48, metalness: 0.35, bump: 0.8 },
  fabric: { metres: 0.9, roughness: 1, metalness: 0, bump: 1.5 },
};

// Room colour casts (linear multipliers around 1).
const TINTS = [
  [0.84, 1.08, 0.60], // sickly green
  [0.96, 0.74, 1.22], // bruised purple
  [1.24, 0.96, 0.58], // dirty amber
  [0.60, 1.00, 0.96], // stagnant teal
  [1.28, 0.74, 0.64], // old blood
  [0.72, 0.84, 1.24], // cold blue
];
const FOG = 0x0d0b12;
const LAMP_COLORS = [0xffc46b, 0xd9ff8a, 0xffa25c, 0xb8ffd0];

// ---- Room colours ----

// Neighbouring rooms (joined by a door) never share a colour. The entrance is always amber.
function pickTints(level) {
  const rnd = seededRandom((level.seed ?? 0) ^ 0x51ed27);
  const rooms = level.rooms || [], index = new Map(), out = new Map();
  for (const r of rooms) {
    const near = new Set();
    for (const d of level.doors || []) {
      if (d.a === r.id) near.add(index.get(d.b));
      if (d.b === r.id) near.add(index.get(d.a));
    }
    let free = TINTS.map((_, i) => i).filter((i) => !near.has(i));
    if (!free.length) free = [0, 1, 2, 3, 4, 5];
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

// ---- Geometry ----

// Each face: normal axis, sign, then the box axes its texture runs along (u, v).
const FACES = [
  [0, 1, 2, 1], [0, -1, 2, 1], [1, 1, 0, 2], [1, -1, 0, 2], [2, 1, 0, 1], [2, -1, 0, 1],
];
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

function buildGeometry(boxes, metres, grain, origin) {
  const n = boxes.length * 24;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  const col = new Float32Array(n * 3), face = new Float32Array(n * 4), look = new Float32Array(n * 2);
  const index = new Uint32Array(boxes.length * 36);
  const color = new THREE.Color(), p = new THREE.Vector3(), nv = new THREE.Vector3();
  const euler = new THREE.Euler(), rot = new THREE.Matrix4(), side = [new THREE.Vector3(), new THREE.Vector3()];
  let v = 0, t = 0;

  for (const box of boxes) {
    const kind = KINDS[box.kind] || FALLBACK, s = [...box.size];
    // Walls overlap their neighbours by 2 mm, drawing only, so no hairline shows at the join.
    if (box.kind === 'wall') s[s[0] > s[2] ? 0 : 2] += 0.004;
    const turned = !!box.rot && box.rot.some((a) => Math.abs(a) > 1e-6);
    if (turned) rot.makeRotationFromEuler(euler.set(...box.rot, 'XYZ'));
    // Fixed per position, so the same building always looks the same.
    const pick = seededRandom(Math.round((box.pos[0] * 131 + box.pos[1] * 37 + box.pos[2] * 517) * 100));
    const shift = [pick() * 7, pick() * 7], shade = kind.own ? 0.8 + pick() * 0.4 : 1;
    color.set(kind.color).multiplyScalar(shade);

    for (const [axis, sign, ua, va] of FACES) {
      // Grain runs along the longer side of the face.
      const swap = grain && s[va] > s[ua];
      nv.set(0, 0, 0).setComponent(axis, sign);
      side[0].set(0, 0, 0).setComponent(ua, 1);
      side[1].set(0, 0, 0).setComponent(va, 1);
      const flip = side[0].cross(side[1]).dot(nv) < 0; // keep the triangles facing out
      // Slightly different brightness per direction, so corners read in flat light.
      const facing = axis === 0 ? 1 : axis === 2 ? 0.84 : 0.95;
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
        col[v * 3] = color.r * facing; col[v * 3 + 1] = color.g * facing; col[v * 3 + 2] = color.b * facing;
        face[v * 4] = ((cu + 1) / 2) * s[ua]; face[v * 4 + 1] = ((cv + 1) / 2) * s[va];
        face[v * 4 + 2] = s[ua]; face[v * 4 + 3] = s[va];
        look[v * 2] = kind.tint; look[v * 2 + 1] = kind.edge;
        v++;
      }
      const order = flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
      for (const o of order) index[t++] = base + o;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aFace', new THREE.BufferAttribute(face, 4));
  g.setAttribute('aLook', new THREE.BufferAttribute(look, 2));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  return g;
}

// ---- Material ----

// Adds to a standard Three.js material: room colour, large grime, dirt towards the
// floor, worn edges, and pencil strokes that thicken as the light falls off.
function grimy(material, shared, lampCount, maskLamps) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 aFace; attribute vec2 aLook;
        varying vec4 vFace; varying vec2 vLook; varying vec3 vWPos; varying vec3 vWNor;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vFace = aFace; vLook = aLook; vWPos = position; vWNor = normal;`); // already in world space
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec4 vFace; varying vec2 vLook; varying vec3 vWPos; varying vec3 vWNor;
        uniform sampler2D tStrokes; uniform sampler2D tRooms; uniform vec4 uPlan;
        ${maskLamps ? `uniform vec4 uLampRoom[${lampCount}];` : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 wn = normalize(vWNor);
        vec4 room = texture2D(tRooms, (vWPos.xz + wn.xz * 0.35 - uPlan.xy) * uPlan.zw);
        diffuseColor.rgb *= mix(vec3(1.0), room.rgb * 1.992, vLook.x);
        // Grime clouds bigger than the texture repeat, to hide the repeat.
        float cloud = texture2D(tStrokes, vMapUv * 0.23 + 0.37).b;
        diffuseColor.rgb *= mix(vec3(0.56, 0.52, 0.58), vec3(1.14, 1.14, 1.08), cloud);
        // Dirt creeps up from the floor, and gathers on floors and ceilings along the walls.
        float flat_ = abs(wn.y);
        float low = smoothstep(0.0, 0.55 + cloud * 0.5, vWPos.y);
        float nook = smoothstep(0.0, 0.55, room.a + cloud * 0.12);
        diffuseColor.rgb *= mix(mix(0.5, 1.0, low), mix(0.5, 1.0, nook), step(0.5, flat_));
        // Worn, chipped edges.
        vec2 e2 = min(vFace.xy, vFace.zw - vFace.xy);
        float e = min(e2.x, e2.y) + (texture2D(tStrokes, vMapUv * 1.7).g - 0.6) * 0.05 + cloud * 0.012;
        float aa = fwidth(e) + 0.004;
        float worn = (1.0 - smoothstep(0.016, 0.016 + aa * 1.5, e)) * vLook.y;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.5 + vec3(0.16, 0.14, 0.09), worn * 0.9);`)
      .replace('#include <opaque_fragment>', `
        // Pencil shading: one set of strokes in half light, a second across it in the dark.
        float lum = dot(outgoingLight, vec3(0.3, 0.6, 0.1));
        vec2 strokes = texture2D(tStrokes, vMapUv * 1.9).rg;
        outgoingLight *= mix(1.0, 0.45 + 0.65 * strokes.r, 1.0 - smoothstep(0.02, 0.42, lum));
        outgoingLight *= mix(1.0, 0.45 + 0.65 * strokes.g, 1.0 - smoothstep(0.0, 0.10, lum));
        #include <opaque_fragment>`);
    // Two changes to the lamp-light loop: don't look up shadows for surfaces facing away
    // from the lamp (they are dark anyway, and the lookup is the costliest part), and on
    // Low, which has no lamp shadows, keep each lamp's light inside its own room.
    const line = 'getPointLightInfo( pointLight, geometryPosition, directLight );';
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>',
      THREE.ShaderChunk.lights_fragment_begin.replace(line, `${line}
        directLight.visible = directLight.visible && dot( geometryNormal, directLight.direction ) > 0.0;
        ${maskLamps ? `#if UNROLLED_LOOP_INDEX < ${lampCount}
        {
          vec4 r = uLampRoom[ i ];
          vec2 o = max( r.xy - vWPos.xz, vWPos.xz - r.zw );
          directLight.color *= 1.0 - smoothstep( 0.1, 0.5, max( o.x, o.y ) );
        }
        #endif` : ''}`));
  };
  material.customProgramCacheKey = () => `grimy-${lampCount}-${maskLamps}`;
  return material;
}

// ---- Lamps ----

function buildLamps(level, preset, scene, uniforms) {
  const lamps = (level.lamps || []).map((l, i) => {
    const rnd = seededRandom(((level.seed ?? 0) * 31 + i * 977) | 0);
    const kind = rnd();
    return {
      pos: new THREE.Vector3(...l.pos), room: l.room, on: l.on !== false,
      color: new THREE.Color(LAMP_COLORS[(rnd() * LAMP_COLORS.length) | 0]),
      flicker: kind < 0.25 ? 'failing' : kind < 0.55 ? 'nervous' : 'steady',
      phase: rnd() * 100, level: 1,
    };
  });
  const count = preset.lampLights ?? 3, lights = [];
  const shadowSize = preset.shadows ? preset.lampShadowSize || 0 : 0;
  // A fixed set of real lights. They move between lamps; none is ever added or removed.
  for (let i = 0; i < count; i++) {
    const light = new THREE.PointLight(0xffffff, 0, 11, 1.5);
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
  if (!lamps.length) return () => {};

  // Fixtures: a tin tray with a glass slab under it. Dead lamps get dull glass.
  const m = new THREE.Matrix4();
  const tray = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.07, 0.26), new THREE.MeshLambertMaterial({ color: 0x4a4c44 }), lamps.length);
  const glass = new THREE.InstancedMesh(new THREE.BoxGeometry(0.52, 0.06, 0.17), new THREE.MeshBasicMaterial({ color: 0xffffff }), lamps.length);
  const c = new THREE.Color(), DEAD = new THREE.Color(0x0b0b0a);
  lamps.forEach((l, i) => {
    tray.setMatrixAt(i, m.makeTranslation(l.pos.x, l.pos.y, l.pos.z));
    glass.setMatrixAt(i, m.makeTranslation(l.pos.x, l.pos.y - 0.055, l.pos.z));
    glass.setColorAt(i, l.on ? c.copy(l.color).multiplyScalar(3) : DEAD);
  });
  tray.frustumCulled = glass.frustumCulled = false;
  scene.add(tray, glass);

  const roomOf = new Map((level.rooms || []).map((r) => [r.id, r]));
  const lit = lamps.filter((l) => l.on);
  const near = new Set();
  let time = 0, check = 0;

  return function update(dt, camera) {
    time += dt;
    let changed = false;
    lamps.forEach((l, i) => {
      if (!l.on || l.flicker === 'steady') return;
      const t = time + l.phase;
      let v = 0.93 + 0.07 * Math.sin(t * 31);
      if (l.flicker === 'failing') {
        // Mostly fine, then a burst of stutters every few seconds.
        const burst = Math.sin(t * 0.9) + Math.sin(t * 0.37 + 1.3) > 1.05;
        if (burst) v *= Math.sin(t * 47) * Math.sin(t * 29.3) > 0.1 ? 0.12 : 0.85;
      }
      if (Math.abs(v - l.level) < 0.01) return;
      l.level = v;
      glass.setColorAt(i, c.copy(l.color).multiplyScalar(3 * v));
      changed = true;
    });
    if (changed) glass.instanceColor.needsUpdate = true;

    check -= dt;
    if (check <= 0) { // which lamps matter changes slowly
      check = 0.2;
      for (const l of lit) l.dist = l.pos.distanceToSquared(camera.position);
      lit.sort((a, b) => a.dist - b.dist);
      near.clear();
      for (let i = 0; i < Math.min(count, lit.length); i++) near.add(lit[i]);
    }
    let moved = false; // at most one light moves per frame, to spread the shadow cost
    for (let i = 0; i < lights.length; i++) {
      const s = lights[i];
      if (s.lamp && !near.has(s.lamp)) {
        s.fade = Math.max(0, s.fade - dt * 2.5);
        if (s.fade === 0) s.lamp = null;
      }
      if (!s.lamp && !moved) {
        const next = lit.find((l) => near.has(l) && !lights.some((o) => o.lamp === l));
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
      s.light.intensity = s.lamp ? 9 * s.fade * s.lamp.level : 0;
    }
  };
}

// ---- The scene ----

export function buildBuildingScene(level, preset) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(FOG);
  scene.fog = new THREE.FogExp2(FOG, 0.05);

  const textures = getTextures(preset);
  const plan = roomMap(level);
  const lampCount = preset.lampLights ?? 3;
  const maskLamps = !preset.shadows;
  const shared = {
    tStrokes: { value: textures.strokes },
    tRooms: { value: plan.texture },
    uPlan: { value: plan.rect },
    uLampRoom: { value: Array.from({ length: lampCount }, () => new THREE.Vector4(-1e4, -1e4, 1e4, 1e4)) },
  };

  // Slides the surfaces along, so two buildings never have the same stains by the front door.
  const origin = Math.floor(seededRandom((level.seed ?? 0) + 5)() * 40) * 0.6; // whole floor tiles

  const groups = {};
  for (const box of level.boxes) (groups[(KINDS[box.kind] || FALLBACK).mat] ||= []).push(box);
  for (const [name, boxes] of Object.entries(groups)) {
    const s = SURFACES[name], map = textures[name];
    const material = preset.rich === false
      ? new THREE.MeshLambertMaterial({ map, vertexColors: true })
      : new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: s.roughness, metalness: s.metalness, bumpMap: map, bumpScale: s.bump });
    material.shadowSide = THREE.DoubleSide; // stops lamp light leaking under walls
    const mesh = new THREE.Mesh(buildGeometry(boxes, s.metres, name === 'wood', origin), grimy(material, shared, lampCount, maskLamps));
    mesh.name = `building-${name}`;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    scene.add(mesh);
  }

  // Just enough light that doorways and furniture are shapes, not nothing.
  scene.add(new THREE.HemisphereLight(0x9a90c8, 0x66744e, 1.1));

  const update = buildLamps(level, preset, scene, shared);
  return { scene, update };
}
