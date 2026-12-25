// Low / Medium / High presets: resolution, antialiasing, shadows, lamps, textures.
import * as THREE from 'three';

export const PRESETS = {
  // pixelRatio: sharpness cap of the final picture on the page.
  // renderHeight: the 3D scene is drawn at most this many lines tall, then stretched
  //   up by post.js. This is both the slightly rough look and the main speed control.
  // samples: antialiasing of that smaller picture.
  // shadowSize: torch shadow map (0 = none). lampLights / lampShadowSize: how many lamps
  //   near the player really light the room, and the detail of their shadows.
  // rich: shiny metal and bumpy scratches (off = cheaper flat shading).
  low: { pixelRatio: 0.75, renderHeight: 540, samples: 0, shadows: false, shadowSize: 0, lampLights: 2, lampShadowSize: 0, textureSize: 512, anisotropy: 2, rich: false },
  medium: { pixelRatio: 1, renderHeight: 810, samples: 4, shadows: true, shadowSize: 1024, lampLights: 2, lampShadowSize: 256, textureSize: 1024, anisotropy: 4, rich: true },
  high: { pixelRatio: 2, renderHeight: 1200, samples: 4, shadows: true, shadowSize: 2048, lampLights: 4, lampShadowSize: 512, textureSize: 1024, anisotropy: 8, rich: true },
};

export function createRenderer(canvas, presetName) {
  const preset = PRESETS[presetName] || PRESETS.medium;
  // No antialiasing on the canvas itself: post.js antialiases the picture it draws into.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, preset.pixelRatio));
  renderer.shadowMap.enabled = preset.shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap; // already soft-edged in this Three.js version
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; // only used if post.js is bypassed
  renderer.info.autoReset = false; // the perf panel reads draw calls for the whole frame
  return { renderer, preset };
}
