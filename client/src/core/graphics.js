// Low / Medium / High presets. Only what Phase 1 can use: resolution,
// antialiasing and shadows. More settings join as the features that need them arrive.
import * as THREE from 'three';

export const PRESETS = {
  low: { pixelRatio: 0.75, antialias: false, shadows: false, shadowSize: 0 },
  medium: { pixelRatio: 1, antialias: true, shadows: true, shadowSize: 1024 },
  high: { pixelRatio: 2, antialias: true, shadows: true, shadowSize: 2048 },
};

export function createRenderer(canvas, presetName) {
  const preset = PRESETS[presetName] || PRESETS.medium;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: preset.antialias, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, preset.pixelRatio));
  renderer.shadowMap.enabled = preset.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.info.autoReset = false; // the perf panel reads draw calls for the whole frame
  return { renderer, preset };
}
