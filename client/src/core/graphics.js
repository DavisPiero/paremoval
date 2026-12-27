// Low / Medium / High / Ultra: resolution, shadows, lamps, textures, hatching.
import * as THREE from 'three';
import { device } from './device.js';

export const PRESETS = {
  // pixelRatio: sharpness cap of the final picture on the page.
  // renderHeight: the 3D scene is drawn at most this many lines tall, then stretched up by
  //   post.js. This is the main speed control. Edges are smoothed there too: real antialiasing
  //   (samples) took more than half of every frame.
  // shadowSize: torch shadow map (0 = none). lampLights / lampShadowSize: how many lamps
  //   near the player really light the room, and the detail of their shadows.
  // rich: shiny metal and bumpy scratches (off = cheaper flat shading). fine: the third tone of hatching.
  low: { pixelRatio: 0.75, renderHeight: 540, shadowSize: 0, lampLights: 2, lampShadowSize: 0, textureSize: 512, anisotropy: 2, rich: false, fine: false },
  medium: { pixelRatio: 1, renderHeight: 900, shadowSize: 1024, lampLights: 2, lampShadowSize: 256, textureSize: 1024, anisotropy: 4, rich: true, fine: true },
  high: { pixelRatio: 1.5, renderHeight: 1200, shadowSize: 2048, lampLights: 3, lampShadowSize: 512, textureSize: 1024, anisotropy: 8, rich: true, fine: true },
  ultra: { pixelRatio: 2, renderHeight: 1800, shadowSize: 4096, lampLights: 4, lampShadowSize: 1024, textureSize: 1024, anisotropy: 16, rich: true, fine: true },
};
// The same four steps on a phone or tablet. lines: the finished picture is never sharper than this, however
// dense the glass: nobody sees it, and the battery does. strokes: pencil strokes this many times doubled,
// or on a small screen they blur to grey. light: brighter, for a dim screen in a lit room.
const tablet = Math.min(screen.width, screen.height) > 600, POCKET = { lines: 900, strokes: tablet ? 0.15 : 0.5, light: 1.18 };
if (tablet) POCKET.lines = 1100;
export const PRESETS_MOBILE = {
  low: { ...POCKET, pixelRatio: 1.25, renderHeight: 440, shadowSize: 0, lampLights: 2, lampShadowSize: 0, textureSize: 256, anisotropy: 1, rich: false, fine: false, lens: false },
  medium: { ...POCKET, pixelRatio: 1.75, renderHeight: 600, shadowSize: 512, lampLights: 2, lampShadowSize: 0, textureSize: 512, anisotropy: 2, rich: false, fine: true, glow: true, lens: false },
  high: { ...POCKET, pixelRatio: 2, renderHeight: 760, shadowSize: 1024, lampLights: 2, lampShadowSize: 0, textureSize: 512, anisotropy: 4, rich: true, fine: true, lens: false },
  ultra: { ...POCKET, lines: 1200, pixelRatio: 2.5, renderHeight: 1000, shadowSize: 1024, lampLights: 3, lampShadowSize: 256, textureSize: 1024, anisotropy: 4, rich: true, fine: true, lens: true },
};
export const SHADOWS = { off: [0, 0], low: [1024, 0], medium: [1024, 256], high: [2048, 512] }, TEXTURES = { low: 256, medium: 512, high: 1024 }; // your lamp, the room's lamps
const nameOf = (table, same) => Object.keys(table).find((k) => same(table[k]));

// The level, with whatever the player set by hand on top. features and tune say what is on.
export function presetFor({ quality, features = {}, tune = {} }) {
  const p = { samples: 0, ...(device.mobile ? PRESETS_MOBILE[quality] || PRESETS_MOBILE.medium : PRESETS[quality] || PRESETS.medium) }, on = { smooth: true, rich: p.rich, corners: p.rich, glow: p.glow ?? p.rich, lens: p.lens ?? true, auto: true, ...features };
  if (SHADOWS[tune.shadows]) [p.shadowSize, p.lampShadowSize] = SHADOWS[tune.shadows];
  if (features.lampShadows === false) p.lampShadowSize = 0;
  if (TEXTURES[tune.textures]) p.textureSize = TEXTURES[tune.textures];
  if (tune.hatching) p.fine = tune.hatching === 'fine';
  p.shadows = p.shadowSize > 0;
  p.renderHeight = Math.round((p.renderHeight * (tune.size ?? 100)) / 100);
  p.hatch = (tune.hatch ?? 100) / 100; p.ink = Math.min(1.2, p.hatch); p.view = (tune.view ?? 100) / 100; p.light = ((p.light ?? 1) * (tune.light ?? 100)) / 100;
  Object.assign(p, { smooth: on.smooth, rich: on.rich, corners: on.corners, glow: on.glow, lens: on.lens, features: on });
  p.tune = { size: 100, hatch: 100, view: 100, light: 100, ...tune, shadows: tune.shadows || (p.shadowSize >= 2048 ? 'high' : p.shadowSize && p.shadowSize < 1024 ? 'low' : nameOf(SHADOWS, ([a, b]) => a === p.shadowSize && b === p.lampShadowSize)) || 'medium', textures: nameOf(TEXTURES, (v) => v === p.textureSize), hatching: p.fine ? 'fine' : 'simple' };
  return p;
}
// Changes that need the place built again; everything else can change under your feet.
export const structureOf = (p) => [p.shadows, p.shadowSize, p.lampShadowSize, p.lampLights, p.rich, p.textureSize].join();

// How many dots of the screen one step of the page is drawn in.
export const ratioOf = (p) => Math.max(0.5, Math.min(window.devicePixelRatio, p.pixelRatio, (p.lines || 1e5) / innerHeight));

export function createRenderer(canvas, chosen) {
  const preset = presetFor(chosen);
  // No antialiasing on the canvas itself: post.js antialiases the picture it draws into.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.localClippingEnabled = true; // she is only drawn from the glass outwards (monsters.js)
  renderer.setPixelRatio(ratioOf(preset));
  renderer.shadowMap.enabled = preset.shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap; // already soft-edged in this Three.js version
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; // only used if post.js is bypassed
  renderer.info.autoReset = false; // the perf panel reads draw calls for the whole frame
  return { renderer, preset };
}
