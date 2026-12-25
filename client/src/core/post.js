// The grubby-camera look. The scene is drawn small into an off-screen picture, then one
// full-screen pass adds colour fringing, a hint of lens bulge, vignette, colour grade and
// grain. Tone mapping and sRGB happen here, once: Three.js skips both when it draws into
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
  uniform float uTime;
  uniform float uVhs;     // how worn the tape is: 0 none, 1 normal, more when something is wrong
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
    vec2 c = vUv - 0.5;
    float r2 = dot(c, c);
    // Bulge, zoomed so the corners never leave the picture.
    vec2 uv = 0.5 + c * (1.0 + uBulge * r2) / (1.0 + uBulge * 0.5);
    // Worn tape: lines shiver sideways, and now and then a torn band rolls up the picture.
    float line = floor(vUv.y * uRes.y), beat = floor(uTime * 24.0);
    float roll = fract(uTime * 0.07) * 5.0 - 0.3, band = smoothstep(0.045, 0.0, abs(vUv.y - roll)) * uVhs;
    float foot = smoothstep(0.014, 0.0, vUv.y) * uVhs;      // the ragged bottom edge of a tape
    float shiver = hash(vec2(line, beat)) - 0.5;
    uv.x += shiver * (0.0007 * uVhs + band * 0.012 + foot * 0.03) + band * 0.006;
    uv.x += max(0.0, uVhs - 1.2) * 0.012 * sin(vUv.y * 9.0 + uTime * 13.0) * step(0.55, hash(vec2(beat, 3.0)));
    // Fringing: a hair in the middle, a pixel or two at the edges, and colour that lags.
    vec2 off = c * r2 * 0.012 + vec2(0.00055 * uVhs, 0.0);
    vec3 col = vec3(shot(uv + off).r, shot(uv).g, shot(uv - off).b);
    vec3 late = shot(uv - vec2(0.0045, 0.0));
    float bright = dot(col, vec3(0.333)), lateBright = dot(late, vec3(0.333));
    col = max(col + ((late - lateBright) - (col - bright)) * 0.3 * min(uVhs, 1.5), 0.0);

    col = film(max(col, 0.0) * uExposure);

    // Grade: bruised purple shadows, sickly green middle, dirty amber highlights.
    float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
    vec3 tint = mix(vec3(1.05, 0.90, 1.20), vec3(0.96, 1.05, 0.88), smoothstep(0.0, 0.16, l));
    tint = mix(tint, vec3(1.07, 1.00, 0.84), smoothstep(0.25, 0.85, l));
    col = mix(vec3(l), col, 1.12) * tint;
    col *= 1.0 - smoothstep(0.12, 0.62, r2) * 0.75;      // vignette
    col = col * 0.99 + vec3(0.0011, 0.0008, 0.0016);     // a breath above black
    col = toSRGB(clamp(col, 0.0, 1.0));

    // Grain, in the small picture's own pixels, strongest in the darks and mids.
    vec2 px = floor(vUv * uRes);
    float g = hash(px + uSeed * vec2(37.0, 17.0)) + hash(px * 1.37 + uSeed * vec2(11.0, 53.0)) - 1.0;
    col += g * mix(0.055, 0.03, smoothstep(0.2, 0.8, l));
    col += (hash(vec2(floor(px.x / 5.0), line) + beat) > 0.93 ? 0.35 : 0.0) * (band + foot * 0.4); // dropouts
    col *= 1.0 - 0.055 * uVhs * (0.5 + 0.5 * cos(line * 3.14159));                       // scan lines
    gl_FragColor = vec4(col, 1.0);
  }`;

export function createPost(renderer, preset) {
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
    uBulge: { value: 0.07 },
    uTime: { value: 0 },
    uVhs: { value: 1 },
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
    const k = Math.min(1, (preset.renderHeight ?? 640) / Math.max(1, bh));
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

  return {
    setPart,
    // Draws the scene and the film look to the canvas. time is in seconds.
    // vhs: how worn the tape looks (1 = normal; more when hurt or hunted).
    render(scene, camera, time = 0, vhs = 1) {
      sync();
      uniforms.uTime.value = time % 1000;
      uniforms.uVhs.value = vhs;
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
