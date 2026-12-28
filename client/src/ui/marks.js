// The six marks of the arcade's vault, painted by hand: on a wall (gear.js), on the vault's buttons,
// and on the monitor (desk.js). g: a 2D picture. x, y: the middle. s: how wide.
import { MARKS } from '../../../shared/levels/cameras.js';

const TAU = Math.PI * 2;
const SHAPES = {
  star(g) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * TAU, r = i % 2 ? 0.21 : 0.5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r + 0.03); } g.closePath(); g.fill(); },
  moon(g) { g.beginPath(); g.arc(0.02, 0, 0.48, 0.9, 5.4); g.arc(0.2, -0.02, 0.36, 5.05, 1.2, true); g.closePath(); g.fill(); },
  bell(g) {
    g.beginPath(); g.moveTo(-0.44, 0.26); g.bezierCurveTo(-0.26, 0.12, -0.3, -0.38, 0, -0.4); g.bezierCurveTo(0.3, -0.38, 0.26, 0.12, 0.44, 0.26); g.closePath(); g.fill();
    g.beginPath(); g.arc(0, 0.36, 0.1, 0, TAU); g.arc(0, -0.42, 0.07, 0, TAU); g.fill();
  },
  fish(g, hole) {
    g.beginPath(); g.moveTo(-0.5, 0); g.bezierCurveTo(-0.3, -0.34, 0.1, -0.32, 0.24, -0.02); g.lineTo(0.5, -0.27); g.lineTo(0.42, 0.02); g.lineTo(0.5, 0.31); g.lineTo(0.24, 0.06); g.bezierCurveTo(0.1, 0.34, -0.3, 0.34, -0.5, 0); g.fill();
    hole(() => { g.beginPath(); g.arc(-0.28, -0.05, 0.045, 0, TAU); g.fill(); });
  },
  key(g, hole) {
    g.beginPath(); g.arc(-0.27, 0, 0.23, 0, TAU); g.fill(); g.fillRect(-0.1, -0.055, 0.6, 0.11); g.fillRect(0.2, 0, 0.1, 0.22); g.fillRect(0.38, 0, 0.1, 0.27);
    hole(() => { g.beginPath(); g.arc(-0.27, 0, 0.1, 0, TAU); g.fill(); });
  },
  eye(g, hole) {
    g.beginPath(); g.moveTo(-0.5, 0.04); g.quadraticCurveTo(0, -0.52, 0.5, 0.04); g.quadraticCurveTo(0, 0.56, -0.5, 0.04); g.fill();
    hole(() => { g.beginPath(); g.arc(0, 0.03, 0.2, 0, TAU); g.fill(); }); g.beginPath(); g.arc(0, 0.03, 0.09, 0, TAU); g.fill();
  },
};
// under: what shows through the holes (null: nothing is behind it, cut them out).
export function drawMark(g, k, x, y, s, color, under = null) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = color;
  SHAPES[MARKS[k]](g, (cut) => { g.save(); if (under) g.fillStyle = under; else g.globalCompositeOperation = 'destination-out'; cut(); g.restore(); }); g.restore();
}
