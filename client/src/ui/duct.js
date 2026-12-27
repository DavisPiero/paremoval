// Inside a vent: a square tunnel of sheet metal, drawn in pencil, going past. And now and then, further on, two eyes.
const INK = '#07070a', BONE = '#d8d2c4';

export function createDuct(canvas) {
  const g = canvas.getContext('2d'); canvas.width = 640; canvas.height = 360; let gone = 0, warned = 0;
  return {
    // d: your crawl (p.dig), or null when you are out. seen: 0..1 how far in you are.
    update(dt, d, seen) {
      canvas.hidden = !seen; canvas.style.opacity = seen; if (!d) { warned = 0; return; }
      gone += dt * 3.2; warned = d.warn ? warned + dt : 0;
      const w = canvas.width, h = canvas.height, sway = Math.sin(gone * 2.4) * 7, cx = w / 2 + sway, cy = h * 0.48 + Math.abs(Math.cos(gone * 2.4)) * 6;
      g.fillStyle = INK; g.fillRect(0, 0, w, h); g.lineJoin = 'round';
      const at = (z) => 210 / z, box = (z) => [cx - at(z) * 1.25, cy - at(z) * 0.8, at(z) * 2.5, at(z) * 1.6];
      for (let i = 9; i >= 0; i--) { // the joins between the sheets
        const z = i + 1.4 - (gone % 1), near = Math.max(0, 1 - z / 9) ** 1.6, [x, y, a, b] = box(z), [x2, y2, a2, b2] = box(z + 0.94);
        g.strokeStyle = BONE; g.globalAlpha = near * 0.75; g.lineWidth = Math.max(1, 5 / z); g.strokeRect(x, y, a, b);
        g.globalAlpha = near * 0.2; g.lineWidth = 1; for (let k = 1; k < 9; k++) { const t = k / 9; for (const [p, q, r, s] of [[x + a * t, y + b, x2 + a2 * t, y2 + b2], [x, y + b * t, x2, y2 + b2 * t], [x + a, y + b * t, x2 + a2, y2 + b2 * t]]) { g.beginPath(); g.moveTo(p, q); g.lineTo(r, s); g.stroke(); } } // strokes along the metal
        g.globalAlpha = near * 0.7; g.fillStyle = BONE; for (const t of [0.12, 0.5, 0.88]) for (const s of [y + b * 0.03, y + b * 0.97]) { g.beginPath(); g.arc(x + a * t, s, Math.max(0.6, 4 / z), 0, 7); g.fill(); }
      }
      g.globalAlpha = 1; if (warned > 0) { const k = Math.min(1, warned / 1.1), r = 2 + k * k * 15, shut = Math.sin(warned * 7) > 0.96 ? 0.1 : 1; g.fillStyle = '#f0e8d0'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * (6 + k * k * 42), cy - 4, r, r * 0.62 * shut, s * 0.25, 0, 7); g.fill(); } g.fillStyle = INK; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * (6 + k * k * 42), cy - 4, r * 0.18, r * 0.6 * shut, 0, 0, 7); g.fill(); } }
    },
  };
}
