// Light that bounces. gi-worker.js works it out for a whole building; here it becomes a picture
// the graphics chip reads, and lit() teaches any material to use it: walls, loot, monsters and
// friends all take the colour of the light and the walls around them.
import * as THREE from 'three';
import '../core/cheaper.js';

const half = THREE.DataUtils.toHalfFloat;
const dark = () => { const t = new THREE.Data3DTexture(new Uint16Array(4), 1, 1, 1); t.type = THREE.HalfFloatType; t.needsUpdate = true; return t; };
const none = () => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; };
// One set for whatever place is on screen. Every material holds these same objects.
export const GI = {
  tStrokes: { value: none() }, uHatch: { value: new THREE.Vector3(1, 1, 0) }, // strength, 1 = fine (more strokes, right size at any distance), how many times doubled (small screens)
  tProbes: { value: dark() }, tRoomId: { value: none() }, tRoomInfo: { value: none() },
  uPlan: { value: new THREE.Vector4(0, 0, 1, 1) }, uProbeAt: { value: new THREE.Vector4(0, 0, 0, 1) }, uProbeN: { value: new THREE.Vector3(1, 1, 1) }, uGi: { value: 0 },
};

export const GI_GLSL = /* glsl */`
  uniform sampler3D tProbes; uniform sampler2D tRoomId; uniform sampler2D tRoomInfo;
  uniform vec4 uPlan; uniform vec4 uProbeAt; uniform vec3 uProbeN; uniform float uGi;
  // Bounced light arriving at p on a surface facing n (both in the world). Never through a wall:
  // it reads only the probes of the room that side of the surface looks into.
  // Two answers from one look: for the surface itself, and for what it mirrors.
  void gBounced(vec3 p, vec3 n, vec3 m, vec3 face, out vec3 even, out vec3 shine) {
    even = shine = vec3(0.0); if (uGi <= 0.0) return;
    vec2 plan = (p.xz + face.xz * 0.3 - uPlan.xy) * uPlan.zw;
    float id = floor(texture2D(tRoomId, plan).r * 255.0 + 0.5);
    vec4 r = texelFetch(tRoomInfo, ivec2(int(id), 0), 0);
    float level = texelFetch(tRoomInfo, ivec2(int(id), 1), 0).r;
    vec3 g = (p + face * 0.35 * uProbeAt.w - uProbeAt.xyz) / uProbeAt.w;
    g.xz = clamp(g.xz, r.xy, r.zw); g.y = clamp(g.y, 0.0, uProbeN.y - 1.0);
    vec3 at = vec3((g.x + 0.5) / uProbeN.x, (g.z + 0.5) / uProbeN.z, (g.y + 0.5) / (uProbeN.y * 3.0));
    vec4 k = vec4(1.0, n), q = vec4(1.0, m), a = texture(tProbes, at), b = texture(tProbes, at + vec3(0.0, 0.0, 1.0 / 3.0)), c = texture(tProbes, at + vec3(0.0, 0.0, 2.0 / 3.0));
    // Never fully black on the far side: bent light has no hard edge.
    vec3 e = vec3(max(dot(a, k), a.x * 0.12), max(dot(b, k), b.x * 0.12), max(dot(c, k), c.x * 0.12));
    even = e * level * uGi; shine = max(vec3(dot(a, q), dot(b, q), dot(c, q)), 0.0) * level * uGi;
  }`;
// The pen-and-ink hatching. Three tones: one set of strokes darkens as the light falls, a second
// crosses it, a third fills the deepest shade. Far away the strokes are drawn bigger, so they never
// blur to grey. In the black, close by, a few pale scratches. at: where on the sheet, one being about 1.2 m.
const HATCH = (at) => /* glsl */`{
    vec2 hAt = ${at}, hDx = dFdx( hAt ), hDy = dFdy( hAt ); float hFar = length( vViewPosition ), hBig = max( -1.0, log2( hFar / 3.2 ) ) + uHatch.z, hStep = exp2( floor( hBig ) );
    vec2 pencil = textureGrad( tStrokes, hAt / hStep, hDx / hStep, hDy / hStep ).rg, third = vec2( 1.0 );
    if ( uHatch.y > 0.5 ) {
      pencil = mix( pencil, textureGrad( tStrokes, hAt / hStep * 0.5, hDx / hStep * 0.5, hDy / hStep * 0.5 ).rg, smoothstep( 0.55, 1.0, fract( hBig ) ) );
      third = textureGrad( tStrokes, hAt.yx * 1.31 / hStep + 0.31, hDx.yx * 1.31 / hStep, hDy.yx * 1.31 / hStep ).rg;
    }
    float lum = dot( outgoingLight, vec3( 0.3, 0.6, 0.1 ) );
    vec3 tone = vec3( 1.0 - smoothstep( 0.05, 0.95, lum ), 1.0 - smoothstep( 0.02, 0.36, lum ), 1.0 - smoothstep( 0.0, 0.09, lum ) );
    float ink = ( 0.8 + 0.2 * pencil.r ) * ( 0.88 + 0.12 * pencil.g ) * mix( 1.0, 0.24 + 0.86 * pencil.r, tone.x ) * mix( 1.0, 0.26 + 0.84 * pencil.g, tone.y ) * mix( 1.0, 0.4 + 0.66 * third.r, tone.z );
    outgoingLight *= max( 0.0, mix( 1.0, ink, uHatch.x ) ) * ( 1.0 + 0.16 * ( 1.0 - third.g ) );
    outgoingLight += vec3( 0.0034, 0.0036, 0.004 ) * ( 1.0 - pencil.g ) * uHatch.x * exp( - hFar * 0.3 ) * ( 1.0 - smoothstep( 0.0, 0.012, lum ) );
  }`;
// On things that move the strokes stick to the thing; on the building they lie in the world.
const ON_WORLD = `( abs( hN.y ) > 0.6 ? vGiPos.xz : abs( hN.x ) > abs( hN.z ) ? vGiPos.zy : vGiPos.xy ) * 0.82`;
const ON_REST = `( abs( vRestN.x ) > abs( vRestN.z ) ? vRest.zy : vRest.xy ) * 1.3`;
// Goes where three.js adds its own ambient light. Needs vGiPos.
export const GI_LIGHT = /* glsl */`
  #if defined( RE_IndirectDiffuse )
    vec3 giNormal = inverseTransformDirection( geometryNormal, viewMatrix ), giFlat = cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ); float giSize = length( giFlat );
    vec3 giFace = giSize > 1e-9 ? inverseTransformDirection( giFlat / giSize, viewMatrix ) : giNormal; // a sliver has no facing: that made black dots
    if ( dot( giFace, giNormal ) < 0.0 ) giFace = - giFace;
    vec3 giEven, giShine;
    gBounced( vGiPos, giNormal, inverseTransformDirection( reflect( - geometryViewDir, geometryNormal ), viewMatrix ), giFace, giEven, giShine );
    irradiance += giEven;
    #if defined( RE_IndirectSpecular )
      radiance += giShine * 0.32;
    #endif
  #endif`;

// Teaches a standard, phong or lambert material to take bounced light. more: another change to its shader.
// rest: for things that bend; the strokes stick to the skin as it was before it moved.
export function lit(material, key = 'lit', more = null, { world = !material.map, rest = false } = {}) {
  material.onBeforeCompile = (shader, renderer) => {
    Object.assign(shader.uniforms, GI);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vGiPos;${rest ? ' varying vec3 vRest; varying vec3 vRestN;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 w = vec4( transformed, 1.0 );
        #ifdef USE_BATCHING
          w = batchingMatrix * w;
        #endif
        #ifdef USE_INSTANCING
          w = instanceMatrix * w;
        #endif
        vGiPos = ( modelMatrix * w ).xyz; ${rest ? 'vRest = position; vRestN = normal;' : ''} }`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vGiPos; ${rest ? 'varying vec3 vRest; varying vec3 vRestN;' : ''} uniform sampler2D tStrokes; uniform vec3 uHatch;\n${GI_GLSL}`)
      .replace('#include <opaque_fragment>', `${rest ? HATCH(ON_REST) : world ? `vec3 hN = inverseTransformDirection( nonPerturbedNormal, viewMatrix );\n${HATCH(ON_WORLD)}` : HATCH('vMapUv * 0.45')}\n#include <opaque_fragment>`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>\n${GI_LIGHT}`);
    more?.(shader, renderer);
  };
  material.customProgramCacheKey = () => `${key}-${world}-${rest}`;
  return material;
}

// level: rooms, boxes, lamps. colorOf(box): how much red, green and blue it throws back.
// hot(box): what it gives off by itself, or null.
// lamps: [{ x, y, z, r, g, b, power, range, decay, ... }]. sky: light from above where there is no roof.
// Returns { level(room, 0..1), dispose }. Starts dark, fades in when the sums are done.
export function bounce(level, { colorOf, lamps, sky = [0, 0, 0], hot = () => null }) {
  const rooms = level.rooms || [];
  GI.uGi.value = 0;
  if (!rooms.length) return { done: Promise.resolve(), show() {}, level() {}, update() {}, dispose() {} };
  const x0 = Math.min(...rooms.map((r) => r.x)), z0 = Math.min(...rooms.map((r) => r.z)), x1 = Math.max(...rooms.map((r) => r.x + r.w)), z1 = Math.max(...rooms.map((r) => r.z + r.d)), tall = Math.max(...rooms.map((r) => r.h));
  const s = Math.max(0.7, Math.min(1.2, Math.sqrt(((x1 - x0) * (z1 - z0)) / 900))), nx = Math.ceil((x1 - x0) / s), nz = Math.ceil((z1 - z0) / s), ny = Math.min(10, Math.max(2, Math.ceil(tall / s)));
  const grid = { x0: x0 + s / 2, y0: s * 0.42, z0: z0 + s / 2, s, nx, ny, nz };
  const clampTo = (v, n) => Math.max(0, Math.min(n - 1, v));
  const spans = rooms.map((r) => { // first and last probe standing in it
    let a = clampTo(Math.ceil((r.x + 0.12 - grid.x0) / s), nx), b = clampTo(Math.floor((r.x + r.w - 0.12 - grid.x0) / s), nx), c = clampTo(Math.ceil((r.z + 0.12 - grid.z0) / s), nz), d = clampTo(Math.floor((r.z + r.d - 0.12 - grid.z0) / s), nz);
    if (b < a) a = b = clampTo(Math.round((r.x + r.w / 2 - grid.x0) / s), nx);
    if (d < c) c = d = clampTo(Math.round((r.z + r.d / 2 - grid.z0) / s), nz);
    return [a, c, b, d, r.h];
  });
  // Which room is where, and what each is like.
  const px0 = x0 - 0.5, pz0 = z0 - 0.5, w = x1 - x0 + 1, d = z1 - z0 + 1, per = Math.min(10, 1024 / Math.max(w, d)), pw = Math.ceil(w * per), pd = Math.ceil(d * per), ids = new Uint8Array(pw * pd);
  for (let j = 0; j < pd; j++) for (let i = 0; i < pw; i++) {
    const x = px0 + ((i + 0.5) / pw) * w, z = pz0 + ((j + 0.5) / pd) * d; let best = -Infinity;
    rooms.forEach((r, k) => { const inside = Math.min(x - r.x, r.x + r.w - x, z - r.z, r.z + r.d - z); if (inside > best) { best = inside; ids[j * pw + i] = k; } });
  }
  const tId = new THREE.DataTexture(ids, pw, pd, THREE.RedFormat); tId.needsUpdate = true;
  const info = new Float32Array(rooms.length * 8).fill(1); spans.forEach((r, i) => info.set(r.slice(0, 4), i * 4));
  const tInfo = new THREE.DataTexture(info, rooms.length, 2, THREE.RGBAFormat, THREE.FloatType); tInfo.needsUpdate = true;
  GI.tRoomId.value = tId; GI.tRoomInfo.value = tInfo; GI.uPlan.value.set(px0, pz0, 1 / w, 1 / d); GI.uProbeAt.value.set(grid.x0, grid.y0, grid.z0, s); GI.uProbeN.value.set(nx, ny, nz);

  const solid = [], fires = new Map(); // fires: boxes that shine by themselves
  for (const b of level.boxes) {
    if (b.kind === 'sky' || (b.size[0] * b.size[1] * b.size[2] < 0.004)) continue;
    let [a, h, c] = b.size;
    if (b.rot?.some((v) => Math.abs(v) > 1e-6)) { const m = Math.min(a, c); a = c = (a + c + m) / 3; h *= 0.8; } // turned ones: about their size
    const f = hot(b); if (f) fires.set(solid.length / 9, f);
    solid.push(b.pos[0] - a / 2, b.pos[1] - h / 2, b.pos[2] - c / 2, b.pos[0] + a / 2, b.pos[1] + h / 2, b.pos[2] + c / 2, ...colorOf(b));
  }
  for (const o of level.doors || []) if (o.leaves?.length || o.secret) { const thick = 0.05, wide = o.width / 2, x = o.axis === 'x'; solid.push(o.pos[0] - (x ? thick : wide), 0, o.pos[2] - (x ? wide : thick), o.pos[0] + (x ? thick : wide), o.height, o.pos[2] + (x ? wide : thick), 0.2, 0.15, 0.1); }
  let probes = null, gone = false, fade = 0, finish; const done = new Promise((k) => { finish = k; });
  const worker = new Worker(new URL('./gi-worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => {
    worker.terminate();
    if (gone) return;
    const px = new Uint16Array(nx * nz * ny * 3 * 4);
    for (let c = 0; c < 3; c++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const from = ((j * nz + k) * nx + i) * 12 + c * 4, to = (((c * ny + j) * nz + k) * nx + i) * 4; for (let e = 0; e < 4; e++) px[to + e] = half(data[from + e]); }
    probes = new THREE.Data3DTexture(px, nx, nz, ny * 3);
    probes.type = THREE.HalfFloatType; probes.format = THREE.RGBAFormat; probes.minFilter = probes.magFilter = THREE.LinearFilter; probes.needsUpdate = true;
    GI.tProbes.value = probes; fade = 0.001; finish();
  };
  worker.postMessage({ boxes: new Float32Array(solid), lamps, grid, rooms: spans, sky, fires });
  return {
    get ready() { return fade >= 1; }, done,
    show() { if (probes) GI.uGi.value = fade = 1; }, // at once, behind the loading screen
    // Lamps that stutter take their bounced light with them.
    level(room, v) { const i = rooms.findIndex((r) => r.id === room), at = (rooms.length + i) * 4; if (i < 0 || Math.abs(info[at] - v) < 0.02) return; info[at] = v; tInfo.needsUpdate = true; },
    update(dt) { if (fade > 0 && fade < 1) GI.uGi.value = fade = Math.min(1, fade + dt * 2.5); },
    dispose() { gone = true; finish(); worker.terminate(); probes?.dispose(); tId.dispose(); tInfo.dispose(); },
  };
}
