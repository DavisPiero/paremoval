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
  uniform sampler2D tShade;  // how open to light each spot is, 1 = fully
  uniform sampler2D tGlow;   // bright things, smeared out
  uniform vec2 uExtra;       // how much of each
  uniform float uSeed;
  uniform float uExposure;
  uniform float uBulge;
  uniform float uLift;    // over 1: the darks come up, the whites stay where they are
  uniform float uDread;   // 0 calm .. 1 something has you
  uniform float uGrain;   // these two are the mods in the settings screen, 0 or 1
  uniform float uMono;
  uniform float uLens;    // 1 = the cheap old lens: bulge and colour split
  uniform float uTape;    // the camcorder mod, 0 or 1
  uniform vec4 uDrop;     // dirt on the tape now and then: how high, how strong, where its white line starts, how thick
  uniform float uSmooth;  // 1 = soften the stairs on slanted lines
  uniform float uInk;     // how strong the drawn outlines are
  uniform highp sampler2D tDepth;
  varying vec2 vUv;

  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  // Filmic curve (Narkowicz fit): soft shoulder, so the torch hot-spot never clips hard.
  vec3 film(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
  vec3 toSRGB(vec3 c) { return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, step(c, vec3(0.0031308))); }

  // Squashed while it is averaged, so one bright dot can't win over its neighbours.
  vec3 soft(vec2 uv) { vec3 c = max(texture2D(tScene, min(uv * uPart, uPart - 0.5 / uRes)).rgb, 0.0); return c / (1.0 + max(c.r, max(c.g, c.b))); }
  vec3 smoothed(vec2 uv, vec3 mid) {
    vec2 q = 1.0 / (uRes * uPart); const vec3 w = vec3(0.3, 0.6, 0.1); vec3 m = mid / (1.0 + max(mid.r, max(mid.g, mid.b)));
    if (uSmooth > 0.5) {
      float a = sqrt(dot(soft(uv + q * vec2(-1, -1)), w)), b = sqrt(dot(soft(uv + q * vec2(1, -1)), w)), c = sqrt(dot(soft(uv + q * vec2(-1, 1)), w)), d = sqrt(dot(soft(uv + q), w)), e = sqrt(dot(m, w));
      float lo = min(e, min(min(a, b), min(c, d))), hi = max(e, max(max(a, b), max(c, d)));
      if (hi - lo > max(0.03, hi * 0.1)) {
        vec2 dir = vec2((c + d) - (a + b), (a + c) - (b + d));
        dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + max((a + b + c + d) * 0.03, 0.008)), -6.0, 6.0) * q;
        vec3 near = 0.5 * (soft(uv - dir / 6.0) + soft(uv + dir / 6.0)), wide = near * 0.5 + 0.25 * (soft(uv - dir * 0.5) + soft(uv + dir * 0.5)); float l = sqrt(dot(wide, w));
        m = l < lo || l > hi ? near : wide;
      }
    }
    return m / max(0.02, 1.0 - max(m.r, max(m.g, m.b)));
  }
  // The camcorder (a mod). Light and dark stay fairly sharp, with the hard edge those machines added; colour hardly
  // does: it lags behind to the right, red a little further. The picture as a whole gets no redder. The ink is drawn afterwards, so it stays crisp.
  vec3 tape(vec2 uv, vec3 c) {
    const vec3 w = vec3(0.3, 0.59, 0.11); vec3 s = sqrt(c / (1.0 + max(c.r, max(c.g, c.b))));
    float l = dot(s, w), red = 0.0, blue = 0.0, near = 0.0, far = 0.0, round = 0.0, hot = 0.0; vec2 d = vec2(0.011 * uRes.y / uRes.x, 0.0045);
    for (int i = -3; i <= 6; i++) {
      float x = float(i), side = mod(x, 2.0) < 0.5 ? 1.0 : -1.0; // every other one a little higher or lower: a glow is round
      vec3 t = sqrt(soft(uv - vec2(x * d.x, x == 0.0 ? 0.0 : side * d.y))); float y = dot(t, w);
      float a = exp(-(x - 1.6) * (x - 1.6) / 9.0), b = exp(-(x - 0.8) * (x - 0.8) / 4.0);
      red += (t.r - y) * a; hot += max(t.r - 0.45, 0.0) * a; far += a; blue += (t.b - y) * b; near += b; if (i > -3 && i < 3) round += y / 5.0;
    }
    red /= far; blue /= near; l += clamp((l - round) * 0.35, -0.06, 0.06);
    vec3 v = vec3(l + red, 0.0, l + blue); v.g = l - (w.r * red + w.b * blue) / w.g;
    v += vec3(0.09, 0.03, 0.0) * hot / far * (1.0 - smoothstep(0.2, 0.6, l));                                      // bright things redden what is darker beside them, and never get whiter themselves
    v = max(v, 0.0); v *= min(1.0, max(s.r, max(s.g, s.b)) * 1.06 / max(0.001, max(v.r, max(v.g, v.b))) + 1.0 - smoothstep(0.35, 0.65, l)); v = mix(s, v, uTape); v *= v; return v / max(0.02, 1.0 - min(0.98, max(v.r, max(v.g, v.b))));
  }
  // One over the distance is a straight line across anything flat, so wherever it bends there
  // is a corner or the rim of something: that is where the pen goes. x = line, y = metres.
  float over(vec2 uv) { return (1.0 - texture2D(tDepth, min(uv * uPart, uPart - 0.5 / uRes)).r) * 20.0 + 0.005; }
  vec2 pen(vec2 uv) {
    float me = over(uv); if (me > 19.5) return vec2(0.0); // your own hands
    vec2 q = max(1.0, uRes.y * uPart / 900.0) / (uRes * uPart);
    float bend = max(abs(over(uv + vec2(q.x, 0.0)) + over(uv - vec2(q.x, 0.0)) - 2.0 * me), abs(over(uv + vec2(0.0, q.y)) + over(uv - vec2(0.0, q.y)) - 2.0 * me)) / me;
    return vec2((0.45 * smoothstep(0.0016, 0.005, bend) + 0.55 * smoothstep(0.02, 0.09, bend)) * exp(-0.055 / me), 1.0 / me);
  }
  vec3 shot(vec2 uv) { return texture2D(tScene, min(uv * uPart, uPart - 0.5 / uRes)).rgb; }

  void main() {
    vec2 at = vUv;
    vec2 c = at - 0.5;
    float r2 = dot(c, c);
    // Bulge, zoomed so the corners never leave the picture.
    vec2 uv = 0.5 + c * (1.0 + uBulge * uLens * r2) / (1.0 + uBulge * uLens * 0.5);
    // Red and blue land a hair apart, more towards the edges, as in a cheap old camera.
    vec3 mid = max(shot(uv), 0.0), col = smoothed(uv, mid);
    if (uLens > 0.5) { vec2 off = c * (0.0011 + r2 * 0.005); col.r = max(0.0, col.r + shot(uv + off).r - mid.r); col.b = max(0.0, col.b + shot(uv - off).b - mid.b); }
    if (uTape > 0.0) col = tape(uv, col);
    vec2 line = uInk > 0.0 ? pen(uv) : vec2(0.0); line.x *= uInk;

    vec2 q = 1.0 / vec2(textureSize(tShade, 0)); vec2 su = uv;
    float open = 0.5 * (texture2D(tShade, su + q * vec2(-0.75, -0.5)).r + texture2D(tShade, su + q * vec2(0.75, 0.5)).r);
    col *= mix(1.0, open, uExtra.x);
    col += texture2D(tGlow, uv).rgb * uExtra.y;
    col *= 1.0 - min(0.92, line.x * 0.95);
    col = film(max(col, 0.0) * uExposure);
    col += vec3(0.011, 0.012, 0.014) * line.x * exp(-line.y * 0.16) * (1.0 - smoothstep(0.0, 0.03, dot(col, vec3(0.33)))); // in the dark the pen is pale, so a shape is never lost

    // Grade: bruised purple shadows, sickly green middle, dirty amber highlights.
    float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
    vec3 tint = mix(vec3(1.02, 0.94, 1.12), vec3(0.98, 1.02, 0.96), smoothstep(0.0, 0.16, l));
    tint = mix(tint, vec3(1.03, 1.00, 0.93), smoothstep(0.25, 0.85, l));
    col = mix(vec3(l), col, 0.74) * tint;
    float k = dot(col, vec3(0.32, 0.6, 0.08));
    col = mix(col, vec3(1.0, 0.98, 0.92) * 0.4 * pow(k, 0.95), uMono); // grey whites that keep their detail, never glaring
    col *= 1.0 - smoothstep(0.16 - uDread * 0.08, 0.66, r2) * (0.6 + uDread * 0.3); // vignette
    col = col * 0.99 + vec3(0.0011, 0.0008, 0.0016);     // a breath above black
    if (uLift != 1.0) col = pow(max(col, 0.0), vec3(1.0 / uLift));
    col = toSRGB(clamp(col, 0.0, 1.0));

    // Grain, in the small picture's own pixels, strongest in the darks and mids.
    vec2 px = floor(vUv * uRes);
    float g = hash(px + uSeed * vec2(37.0, 17.0)) + hash(px * 1.37 + uSeed * vec2(11.0, 53.0)) - 1.0;
    col += g * mix(0.026, 0.012, smoothstep(0.2, 0.8, l)) * uGrain * (1.0 + uMono);
    if (uDrop.y > 0.0) { // a thin band of static and a broken white line. Nothing in the picture moves.
      float off = (vUv.y - uDrop.x) / uDrop.w, band = exp(-off * off * 2.0), bit = hash(vec2(floor(px.x / 3.0), px.y) + uSeed * vec2(13.0, 7.0));
      col = mix(col, vec3(0.62, 0.58, 0.52) * bit, band * uDrop.y * step(0.62, bit) * 0.6);
      float line = step(abs(px.y - floor(uDrop.x * uRes.y)), 0.5) * step(uDrop.z, vUv.x) * step(vUv.x, uDrop.z + 0.16) * step(0.25, hash(vec2(floor(px.x / 9.0), uSeed)));
      col = mix(col, vec3(0.8, 0.76, 0.68), line * uDrop.y * 0.7);
    }
    col = mix(col, col * vec3(1.0, 0.55, 0.5), uDread * smoothstep(0.1, 0.5, r2)); // the edges redden and close in, the middle never
    gl_FragColor = vec4(col, 1.0);
  }`;

// Corners and creases get less light than open floor. Read from the depth picture alone.
const shadeShader = /* glsl */`
  uniform sampler2D tDepth; uniform mat4 uUnproject; uniform vec2 uPx; uniform float uTall;
  varying vec2 vUv;
  // Counted in whole dots: a neighbour is never the same dot twice, whatever the sizes round to.
  vec3 dotAt(ivec2 i) { i = clamp(i, ivec2(0), ivec2(1.0 / uPx - 0.5)); vec4 p = uUnproject * vec4(vec3((vec2(i) + 0.5) * uPx, texelFetch(tDepth, i, 0).r) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
  vec3 at(vec2 uv) { return dotAt(ivec2(uv / uPx)); }
  void main() {
    vec2 me = vUv + uPx * 0.3; ivec2 i0 = ivec2(me / uPx); float raw = texelFetch(tDepth, i0, 0).r;
    if (raw < 0.0201 || raw > 0.99999) { gl_FragColor = vec4(1.0); return; } // your own hands, the sky
    vec3 p = dotAt(i0);
    vec3 r = dotAt(i0 + ivec2(1, 0)) - p, l = p - dotAt(i0 - ivec2(1, 0)), u = dotAt(i0 + ivec2(0, 1)) - p, d = p - dotAt(i0 - ivec2(0, 1));
    vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
    float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), dark = 0.0, wide = clamp(uTall * 0.42 / -p.z, 0.004, 0.1);
    for (int i = 0; i < 8; i++) {
      float k = (float(i) + noise) / 8.0, a = (float(i) * 2.4 + noise * 6.283);
      vec3 v = at(clamp(me + vec2(cos(a) * uPx.x / uPx.y, sin(a)) * k * wide, 0.001, 0.999)) - p;
      float far = dot(v, v);
      dark += max(0.0, dot(v, n) - 0.012 + p.z * 0.0015) / (far + 0.012) * max(0.0, 1.0 - far / 0.36) * 0.62;
    }
    gl_FragColor = vec4(vec3(clamp(1.0 - dark / 2.93, 0.0, 1.0)), 1.0);
  }`;
// Bright spots, shrunk and smeared, for the glow round lamps.
const glowShader = /* glsl */`
  uniform sampler2D tFrom; uniform vec2 uStep; uniform float uPart; uniform float uFirst;
  varying vec2 vUv;
  void main() {
    vec3 c = vec3(0.0); float w = 0.0;
    for (int i = -6; i <= 6; i++) {
      float k = exp(-float(i * i) / 14.0); vec3 s = max(texture2D(tFrom, min(vUv + uStep * float(i), 0.999) * uPart).rgb, 0.0);
      if (uFirst > 0.5) { float b = max(s.r, max(s.g, s.b)); s *= min(1.0, 6.0 / max(b, 0.001)) * smoothstep(2.4, 7.0, b); }
      c += s * k; w += k;
    }
    gl_FragColor = vec4(c / w, 1.0);
  }`;

const GLITCH = 10; // s
export function createPost(renderer, preset, mods = { grain: true }) {
  const target = new THREE.WebGLRenderTarget(1, 1, {
    // Bright and dark in fine steps, so near-dark rooms show no bands, in half the memory of the usual kind: every dot of every surface goes through here.
    type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat,
    samples: preset.samples ?? 0,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: false,
  });
  target.depthTexture = new THREE.DepthTexture(1, 1, THREE.FloatType);
  const small = (type) => new THREE.WebGLRenderTarget(1, 1, { type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  const shade = small(THREE.UnsignedByteType), glowA = small(THREE.HalfFloatType), glowB = small(THREE.HalfFloatType);
  const pass = (fragment, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader: fragment, depthTest: false, depthWrite: false, toneMapped: false });
  const shadeMat = pass(shadeShader, { tDepth: { value: target.depthTexture }, uUnproject: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() }, uTall: { value: 1 } });
  const glowMat = pass(glowShader, { tFrom: { value: null }, uStep: { value: new THREE.Vector2() }, uPart: { value: 1 }, uFirst: { value: 0 } });
  const uniforms = {
    tScene: { value: target.texture },
    uRes: { value: new THREE.Vector2(1, 1) },
    uPart: { value: 1 },
    uSeed: { value: 0 }, tShade: { value: shade.texture }, tGlow: { value: glowA.texture }, uExtra: { value: new THREE.Vector2() },
    uExposure: { value: 1 },
    uBulge: { value: 0.085 }, uLens: { value: 1 }, uTape: { value: 0 }, uDrop: { value: new THREE.Vector4(0, 0, 0, 0.02) }, uSmooth: { value: 1 }, uInk: { value: 1 }, tDepth: { value: target.depthTexture },
    uDread: { value: 0 }, uLift: { value: 1 },
    uGrain: { value: 0 }, uMono: { value: 0 },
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
  let part = 1, plain = false;
  let bw = 0, bh = 0;
  // Follows the canvas's true pixel size, so it is right whatever the pixel ratio.
  function sync() {
    renderer.getDrawingBufferSize(buffer);
    if (buffer.x === bw && buffer.y === bh) return;
    bw = buffer.x; bh = buffer.y;
    const k = Math.min(1, (preset.renderHeight ?? 640) / Math.max(1, bh));
    const w = Math.max(1, Math.round(bw * k)), h = Math.max(1, Math.round(bh * k));
    target.depthTexture.dispose(); target.depthTexture = new THREE.DepthTexture(w, h, THREE.FloatType); uniforms.tDepth.value = shadeMat.uniforms.tDepth.value = target.depthTexture;
    target.setSize(w, h); target.dispose(); shade.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); glowA.setSize(Math.ceil(w / 5), Math.ceil(h / 5)); glowB.setSize(Math.ceil(w / 5), Math.ceil(h / 5));
    uniforms.uRes.value.set(w, h);
    setPart(part);
  }
  // Uses only a corner of the picture. Nothing is rebuilt, so changing it never stutters.
  function setPart(k, without = plain) {
    part = k; plain = without;
    const w = Math.round(target.width * k), h = Math.round(target.height * k);
    target.viewport.set(0, 0, w, h);
    target.scissor.set(0, 0, w, h);
    target.scissorTest = k < 1;
    uniforms.uPart.value = k;
  }

  // The settings changed. next: a new preset, or null to keep this one.
  function configure(next, wanted) {
    uniforms.uGrain.value = wanted.grain ? 1 : 0; uniforms.uMono.value = wanted.mono ? 1 : 0; uniforms.uTape.value = wanted.tape ? 1 : 0;
    if (next) preset = next;
    uniforms.uLens.value = preset.lens === false ? 0 : 1; uniforms.uSmooth.value = preset.smooth === false ? 0 : 1; uniforms.uInk.value = preset.ink ?? 1;
    const samples = preset.samples ?? 0;
    if (target.samples !== samples) { target.samples = samples; target.dispose(); }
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
      { // One small glitch in every stretch of so many seconds, somewhere in it, for about half a second.
        const turn = Math.floor(time / GLITCH), dice = (k) => { const v = Math.sin(turn * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, long = 0.3 + dice(1) * 0.4, t = (time - turn * GLITCH - dice(2) * (GLITCH - long)) / long, on = uniforms.uTape.value && t > 0 && t < 1;
        uniforms.uDrop.value.set(0.12 + dice(3) * 0.78 - t * 0.05, on ? Math.min(1, t * 8, (1 - t) * 4) : 0, dice(4) * 0.8, 0.008 + dice(5) * 0.016);
      }
      uniforms.uSeed.value = Math.floor(time * 24) % 97; // grain changes at film speed
      uniforms.uExposure.value = renderer.toneMappingExposure; uniforms.uLift.value = preset.light ?? 1;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      const corners = preset.corners !== false && !plain, glow = preset.glow !== false && !plain;
      const draw = (mat, into) => { quad.material = mat; renderer.setRenderTarget(into); renderer.render(quadScene, quadCamera); };
      uniforms.uExtra.value.set(corners ? 1 : 0, glow ? 0.5 : 0);
      if (corners) {
        const u = shadeMat.uniforms;
        u.uUnproject.value.copy(camera.projectionMatrixInverse); u.uPx.value.set(1 / Math.round(target.width * part), 1 / Math.round(target.height * part)); u.uTall.value = camera.projectionMatrix.elements[5] * 0.5;
        draw(shadeMat, shade);
      }
      if (glow) {
        const u = glowMat.uniforms;
        u.tFrom.value = target.texture; u.uPart.value = part; u.uFirst.value = 1; u.uStep.value.set(1.4 / glowA.width, 0); draw(glowMat, glowB);
        u.uPart.value = 1; u.uFirst.value = 0; u.tFrom.value = glowB.texture; u.uStep.value.set(0, 1.4 / glowA.height); draw(glowMat, glowA);
        u.tFrom.value = glowA.texture; u.uStep.value.set(3.2 / glowA.width, 0); draw(glowMat, glowB);
        u.tFrom.value = glowB.texture; u.uStep.value.set(0, 3.2 / glowA.height); draw(glowMat, glowA);
      }
      quad.material = material;
      renderer.setRenderTarget(null);
      renderer.render(quadScene, quadCamera);
    },
    // w, h in page (CSS) pixels, like renderer.setSize, which this calls for you.
    setSize(w, h) {
      renderer.setSize(w, h, false);
      sync();
    },
    dispose() { for (const o of [target.depthTexture, shade, glowA, glowB, shadeMat, glowMat]) o.dispose(); target.dispose(); material.dispose(); tri.dispose(); },
  };
}
