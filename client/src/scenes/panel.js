// Flat things with writing or pictures on them, painted once and again only when they change.
import * as THREE from 'three';
import { words } from '../core/words.js';
import { lit as inked } from './gi.js';

export const FONT = 'VT323, ui-monospace, monospace', BOLD = '"Barlow Condensed", Impact, sans-serif';
export const cash = (n) => `$${n.toLocaleString('en-US')}`;

// Writing on a wall is mostly seen small. The chip would pick a blurred copy of it: this asks for one
// sharper, and lets a little of the sign through where no lamp reaches, so it can still be read.
// hatch: pencil strokes over it as over everything else, lying in the world, or on the thing itself if it moves.
const sharper = (shader) => { shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )', 'texture2D( map, vMapUv, -0.9 )')).replace('#include <emissivemap_fragment>', THREE.ShaderChunk.emissivemap_fragment.replace('texture2D( emissiveMap, vEmissiveMapUv )', 'texture2D( emissiveMap, vEmissiveMapUv, -0.9 )')); };
export function crisp(material, glow = 0, { hatch = false, moves = false } = {}) {
  if (glow && material.emissive) { material.emissive.setHex(0xffffff); material.emissiveMap = material.map; material.emissiveIntensity = glow; }
  if (hatch) return inked(material, 'crisp', sharper, { world: true, rest: moves });
  material.onBeforeCompile = sharper; material.customProgramCacheKey = () => 'crisp';
  return material;
}

// draw(g, w, h, data) paints it whenever `data` is different from last time.
// hatch: pencil strokes over it, for a sign on a wall.
export function panel(w, h, px, draw, { lit = true, hatch = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * px); canvas.height = Math.round(h * px);
  const g = canvas.getContext('2d'), map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), crisp(lit ? new THREE.MeshBasicMaterial({ map }) : new THREE.MeshStandardMaterial({ map, roughness: 0.9 }), 0.14, { hatch }));
  let was = null;
  const self = {
    mesh,
    set(data) {
      const key = JSON.stringify(data);
      if (key === was) return;
      was = key;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      draw(g, canvas.width, canvas.height, data);
      map.needsUpdate = true;
    },
    at(x, y, z, yaw = 0) { mesh.position.set(x, y, z); mesh.rotation.y = yaw; return this; },
  };
  if (draw.length < 4) self.set(1); // nothing on it ever changes
  return self;
}
// Many signs on one sheet, in one mesh: one draw call however many there are, for what never changes.
// list: [{ w, h (m), draw(g, w, h), at: [x, y, z], yaw, roll }]. px: dots a metre. clear: only the paint, no board.
// draw() may be called again when a picture has arrived.
export function sheet(list, px, { clear = false, glow = 0.14, most = 2048 } = {}) {
  const PAD = 6, place = [], fit = Math.min(px, (most - PAD * 2) / Math.max(...list.map((o) => o.w))); let x = 0, y = 0, row = 0, wide = 0;
  for (const o of [...list].sort((a, b) => b.h - a.h)) { const w = Math.round(o.w * fit), h = Math.round(o.h * fit); if (x + w + PAD * 2 > most) { x = 0; y += row; row = 0; } place.push({ o, x: x + PAD, y: y + PAD, w, h }); x += w + PAD * 2; wide = Math.max(wide, x); row = Math.max(row, h + PAD * 2); }
  const canvas = document.createElement('canvas'), W = canvas.width = wide, H = canvas.height = y + row, g = canvas.getContext('2d'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const pos = [], nor = [], uv = [], index = [], v = new THREE.Vector3(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  for (const { o, x: X, y: Y, w, h } of place) {
    const n = pos.length / 3; e.set(0, o.yaw || 0, o.roll || 0);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set((a * o.w) / 2, (b * o.h) / 2, 0).applyEuler(e); pos.push(v.x + o.at[0], v.y + o.at[1], v.z + o.at[2]); v.set(0, 0, 1).applyEuler(e); nor.push(v.x, v.y, v.z); uv.push((X + ((a + 1) / 2) * w) / W, 1 - (Y + ((1 - b) / 2) * h) / H); }
    index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geometry.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, crisp(new THREE.MeshStandardMaterial({ map, roughness: 0.9, ...(clear && { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }) }), glow, { hatch: true })); mesh.receiveShadow = true;
  const self = { mesh, draw() {
    g.clearRect(0, 0, W, H);
    for (const { o, x: X, y: Y, w, h } of place) { g.save(); g.beginPath(); g.rect(X - PAD, Y - PAD, w + PAD * 2, h + PAD * 2); g.clip(); if (!clear) { g.save(); g.translate(X - PAD, Y - PAD); g.scale((w + PAD * 2) / w, (h + PAD * 2) / h); g.textAlign = 'center'; g.textBaseline = 'middle'; o.draw(g, w, h); g.restore(); g.beginPath(); g.rect(X, Y, w, h); g.clip(); } g.translate(X, Y); g.textAlign = 'center'; g.textBaseline = 'middle'; o.draw(g, w, h); g.restore(); }
    map.needsUpdate = true;
  } };
  self.draw(); return self;
}
export const write = (g, text, x, y, size, color, { font = FONT, most = 1e4, align = 'center' } = {}) => { g.fillStyle = color; g.textAlign = align; g.font = `${size}px ${font}`; g.fillText(words(text), x, y, most); };
