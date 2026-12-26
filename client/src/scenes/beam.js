// The beam that carries things: a soft orange rope of light from the weapon in your hand to what it holds,
// bending as the thing lags behind. Pulses run back along it.
import * as THREE from 'three';

const BITS = 26, SIDES = 2;

export function createBeam(scene) {
  const at = new Float32Array(BITS * SIDES * 2 * 3), uv = new Float32Array(BITS * SIDES * 2 * 2), index = [];
  for (let r = 0; r < SIDES; r++) for (let i = 0; i < BITS; i++) {
    const n = (r * BITS + i) * 2;
    uv.set([i / (BITS - 1), 0, i / (BITS - 1), 1], n * 2);
    if (i < BITS - 1) index.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(index);
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, // covers a little of what is behind, or it burns out white on a lit floor
    side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uStrain: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uTime; uniform float uStrain;
      void main() {
        float d = abs(vUv.y - 0.5) * 2.0, core = smoothstep(0.42, 0.0, d), halo = pow(max(0.0, 1.0 - d), 2.0);
        float pulse = 0.65 + 0.35 * sin(vUv.x * 22.0 + uTime * 16.0), fade = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        vec3 c = mix(vec3(1.0, 0.52, 0.14), vec3(1.0, 0.12, 0.05), uStrain);
        gl_FragColor = vec4(c * (core * 1.5 * pulse + halo * 0.35), min(1.0, core * 0.9 + halo * 0.35)) * fade;
      }`,
  });
  const mesh = new THREE.Mesh(g, material);
  mesh.frustumCulled = false; mesh.visible = false;
  scene.add(mesh);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), mid = new THREE.Vector3(), across = new THREE.Vector3(), eye = new THREE.Vector3();
  const point = (out, from, to, t) => out.set(0, 0, 0).addScaledVector(from, (1 - t) ** 2).addScaledVector(mid, 2 * t * (1 - t)).addScaledVector(to, t * t);
  return {
    mesh,
    hide() { mesh.visible = false; },
    // dir: where the zapper points. The rope leaves along it, then bends to the thing.
    show(from, dir, to, camera, time) {
      mesh.visible = true;
      const far = from.distanceTo(to);
      mid.copy(from).addScaledVector(dir, far * 0.6);
      material.uniforms.uTime.value = time;
      material.uniforms.uStrain.value = Math.min(1, Math.max(0, (mid.copy(from).addScaledVector(dir, far).distanceTo(to) - 0.45) / 1.2));
      mid.copy(from).addScaledVector(dir, far * 0.6);
      let n = 0;
      for (let r = 0; r < SIDES; r++) for (let i = 0; i < BITS; i++) {
        const t = i / (BITS - 1);
        point(a, from, to, t); point(b, from, to, Math.min(1, t + 0.02)); if (t === 1) { b.copy(a); point(a, from, to, 0.98); }
        eye.subVectors(camera.position, a);
        across.subVectors(b, a).cross(eye).normalize().multiplyScalar((r ? 0.022 : 0.06) + 0.03 * t);
        const wob = Math.sin(t * 9 + time * 7 + r * 2) * 0.012 * Math.sin(t * Math.PI);
        for (const k of [1, -1]) { at[n++] = a.x + across.x * k; at[n++] = a.y + across.y * k + wob; at[n++] = a.z + across.z * k; }
      }
      g.attributes.position.needsUpdate = true;
    },
  };
}
