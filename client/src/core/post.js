// The grubby-camera look. The scene is drawn small into an off-screen picture, then one
// full-screen pass adds colour fringing, a hint of lens bulge, vignette, colour grade and
// a little grain. Nothing here may make it harder to see (David, Phase 5). Tone mapping and sRGB happen here, once: Three.js skips both when it draws into
// a render target, and this pass's shader does them itself.
import * as THREE from 'three';

const vertexShader = /* glsl */`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const fragmentShader = /* glsl */`
  uniform sampler2D tScene;
  uniform vec2 uRes;      // size of the small picture
  uniform float uPart;    // how much of it is in use (see core/adaptive.js)
  uniform float uSeed;
  uniform float uExposure;
  uniform float uBulge;
  uniform float uDread;   // 0 calm .. 1 something has you
  uniform float uGrain;   // these five are the mods in the settings screen, 0 or 1
  uniform float uPixels;
  uniform float uMono;
  uniform float uNight;
  uniform float uToy;
  varying vec2 vUv;

  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  // Filmic curve (Narkowicz fit): soft shoulder, so the torch hot-spot never clips hard.
  vec3 film(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
  vec3 toSRGB(vec3 c) { return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, step(c, vec3(0.0031308))); }

  vec3 shot(vec2 uv) { return texture2D(tScene, min(uv * uPart, uPart - 0.5 / uRes)).rgb; }

  void main() {
    vec2 at = mix(vUv, (floor(vUv * uRes) + 0.5) / uRes, uPixels);
    vec2 c = at - 0.5;
    float r2 = dot(c, c);
    // Bulge, zoomed so the corners never leave the picture.
    vec2 uv = 0.5 + c * (1.0 + uBulge * r2) / (1.0 + uBulge * 0.5);
    // A hair of colour fringing, at the edges only.
    vec2 off = c * r2 * 0.005;
    vec3 col = vec3(shot(uv + off).r, shot(uv).g, shot(uv - off).b);

    col = film(max(col, 0.0) * uExposure);

    // Grade: bruised purple shadows, sickly green middle, dirty amber highlights.
    float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
    vec3 tint = mix(vec3(1.05, 0.90, 1.20), vec3(0.96, 1.05, 0.88), smoothstep(0.0, 0.16, l));
    tint = mix(tint, vec3(1.07, 1.00, 0.84), smoothstep(0.25, 0.85, l));
    col = mix(vec3(l), col, 1.12) * tint;
    float k = dot(col, vec3(0.32, 0.6, 0.08));
    col = mix(col, vec3(smoothstep(0.0, 0.8, pow(k, 0.62))), uMono);
    col = mix(col, max(vec3(0.0), mix(vec3(k), col, 1.75)) * 1.25 + vec3(0.004, 0.0, 0.008), uToy);
    col = mix(col, vec3(0.22, 1.0, 0.34) * pow(k, 0.62) * 0.8 + vec3(0.0, 0.006, 0.001), uNight);
    col *= 1.0 - smoothstep(0.16 - uDread * 0.08, 0.66, r2) * (0.6 + uDread * 0.3); // vignette
    col = col * 0.99 + vec3(0.0011, 0.0008, 0.0016);     // a breath above black
    col = toSRGB(clamp(col, 0.0, 1.0));

    // Grain, in the small picture's own pixels, strongest in the darks and mids.
    vec2 px = floor(vUv * uRes);
    float g = hash(px + uSeed * vec2(37.0, 17.0)) + hash(px * 1.37 + uSeed * vec2(11.0, 53.0)) - 1.0;
    col += g * mix(0.026, 0.012, smoothstep(0.2, 0.8, l)) * uGrain * (1.0 + uMono);
    col = mix(col, col * vec3(1.0, 0.55, 0.5), uDread * smoothstep(0.1, 0.5, r2)); // the edges redden and close in, the middle never
    gl_FragColor = vec4(col, 1.0);
  }`;

export function createPost(renderer, preset, mods = { grain: true }) {
  const target = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType, // keeps banding out of near-dark rooms
    samples: preset.samples ?? 0,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: false,
  });
  const uniforms = {
    tScene: { value: target.texture },
    uRes: { value: new THREE.Vector2(1, 1) },
    uPart: { value: 1 },
    uSeed: { value: 0 },
    uExposure: { value: 1 },
    uBulge: { value: 0.03 },
    uDread: { value: 0 },
    uGrain: { value: 0 }, uPixels: { value: 0 }, uMono: { value: 0 }, uNight: { value: 0 }, uToy: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false });
  const tri = new THREE.BufferGeometry(); // one oversized triangle covers the screen
  tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  const quad = new THREE.Mesh(tri, material);
  quad.frustumCulled = false;
  const quadScene = new THREE.Scene();
  quadScene.add(quad);
  const quadCamera = new THREE.Camera();

  const buffer = new THREE.Vector2();
  let part = 1;
  let bw = 0, bh = 0;
  // Follows the canvas's true pixel size, so it is right whatever the pixel ratio.
  function sync() {
    renderer.getDrawingBufferSize(buffer);
    if (buffer.x === bw && buffer.y === bh) return;
    bw = buffer.x; bh = buffer.y;
    const k = Math.min(1, (uniforms.uPixels.value ? 216 : preset.renderHeight ?? 640) / Math.max(1, bh));
    const w = Math.max(1, Math.round(bw * k)), h = Math.max(1, Math.round(bh * k));
    target.setSize(w, h);
    uniforms.uRes.value.set(w, h);
    setPart(part);
  }
  // Uses only a corner of the picture. Nothing is rebuilt, so changing it never stutters.
  function setPart(k) {
    part = k;
    const w = Math.round(target.width * k), h = Math.round(target.height * k);
    target.viewport.set(0, 0, w, h);
    target.scissor.set(0, 0, w, h);
    target.scissorTest = k < 1;
    uniforms.uPart.value = k;
  }

  // The settings changed. next: a new preset, or null to keep this one.
  function configure(next, wanted) {
    for (const [name, id] of [['uGrain', 'grain'], ['uPixels', 'pixels'], ['uMono', 'mono'], ['uNight', 'night'], ['uToy', 'toy']]) uniforms[name].value = wanted[id] ? 1 : 0;
    if (next) preset = next;
    const filter = wanted.pixels ? THREE.NearestFilter : THREE.LinearFilter, samples = wanted.pixels ? 0 : preset.samples ?? 0;
    if (target.samples !== samples || target.texture.minFilter !== filter) { target.samples = samples; target.texture.minFilter = target.texture.magFilter = filter; target.dispose(); }
    bw = 0; // measure again
  }
  configure(null, mods);

  return {
    setPart, configure,
    // Draws the scene and the film look to the canvas. time is in seconds.
    // dread: 0 calm .. 1 hunted or hurt. Only touches the edges of the picture.
    render(scene, camera, time = 0, dread = 0) {
      sync();
      uniforms.uDread.value = Math.min(1, dread);
      uniforms.uSeed.value = Math.floor(time * 24) % 97; // grain changes at film speed
      uniforms.uExposure.value = renderer.toneMappingExposure;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(quadScene, quadCamera);
    },
    // w, h in page (CSS) pixels, like renderer.setSize, which this calls for you.
    setSize(w, h) {
      renderer.setSize(w, h, false);
      sync();
    },
    dispose() { target.dispose(); material.dispose(); tri.dispose(); },
  };
}
