// Flat things with writing or pictures on them, painted once and again only when they change.
import * as THREE from 'three';
import { words } from '../core/words.js';

export const FONT = 'VT323, ui-monospace, monospace', BOLD = '"Barlow Condensed", Impact, sans-serif';
export const cash = (n) => `$${n.toLocaleString('en-US')}`;

// draw(g, w, h, data) paints it whenever `data` is different from last time.
export function panel(w, h, px, draw, { lit = true } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * px); canvas.height = Math.round(h * px);
  const g = canvas.getContext('2d'), map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit ? new THREE.MeshBasicMaterial({ map }) : new THREE.MeshStandardMaterial({ map, roughness: 0.9 }));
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
export const write = (g, text, x, y, size, color, { font = FONT, most = 1e4, align = 'center' } = {}) => { g.fillStyle = color; g.textAlign = align; g.font = `${size}px ${font}`; g.fillText(words(text), x, y, most); };
