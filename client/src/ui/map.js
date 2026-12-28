// The Drill's map: the building from above, scratched on black. The mouse moves a cursor over
// it (it never lets go of the mouse), a click picks where you come up. While you are under the
// floor it stays open and shows you on your way.
import { device } from '../core/device.js';
import { words } from '../core/words.js';
import { surfaceAt } from '../../../shared/sim/weapons.js';
import { frame } from '../core/frame.js';

const INK = '#0b080f', BONE = '#e9e3d6', SPELL = '#b06cff', DIM = 'rgba(233, 227, 214, 0.42)';

export function createMap(canvas) {
  const g = canvas.getContext('2d');
  let fit = null, spot = null, asked = '', time = 0, plan = null;
  // The floor plan never changes, so it is drawn once and kept.
  function draw(level, w, h) {
    const plan_ = document.createElement('canvas'); plan_.width = w; plan_.height = h; const c = plan_.getContext('2d');
    const x0 = Math.min(...level.rooms.map((r) => r.x)), z0 = Math.min(...level.rooms.map((r) => r.z)), x1 = Math.max(...level.rooms.map((r) => r.x + r.w)), z1 = Math.max(...level.rooms.map((r) => r.z + r.d));
    const pad = Math.min(w, h) * 0.09, k = Math.min((w - pad * 2) / (x1 - x0), (h - pad * 2.6) / (z1 - z0));
    fit = { k, x: (w - (x1 - x0) * k) / 2 - x0 * k, y: (h - (z1 - z0) * k) / 2 - z0 * k + pad * 0.25, level };
    c.fillStyle = INK; c.fillRect(0, 0, w, h); c.lineJoin = 'round';
    const px = (r) => [fit.x + r.x * k, fit.y + r.z * k, r.w * k, r.d * k];
    for (const r of level.rooms) { c.fillStyle = r.type === 'lift' ? '#3a1f5c' : '#1d1726'; c.fillRect(...px(r)); }
    // The Styx, and where Charon stops.
    if (level.river) { c.fillStyle = '#8c3010'; for (const p of level.pits) if (p.kind === 'styx') c.fillRect(fit.x + p.x0 * k, fit.y + p.z0 * k, (p.x1 - p.x0) * k + 1, (p.z1 - p.z0) * k + 1); }
    // Pencil strokes inside, a wobbling double line for the walls.
    c.save(); c.beginPath(); for (const r of level.rooms) c.rect(...px(r)); c.clip(); c.strokeStyle = 'rgba(233, 227, 214, 0.05)'; c.lineWidth = 1.5; for (let i = -h; i < w; i += 9) { c.beginPath(); c.moveTo(i, h); c.lineTo(i + h * 0.8, 0); c.stroke(); } c.restore();
    c.strokeStyle = BONE; for (const wide of [3.2, 1.2]) { c.lineWidth = wide; c.globalAlpha = wide > 2 ? 0.9 : 0.5; for (const r of level.rooms) { const [x, y, a, b] = px(r), j = (n) => ((Math.sin(r.x * 12.9 + r.z * 78.2 + n * 37.7) * 43758.5) % 1) * (wide > 2 ? 1.4 : 4); c.beginPath(); c.moveTo(x + j(1), y + j(2)); c.lineTo(x + a + j(3), y + j(4)); c.lineTo(x + a + j(5), y + b + j(6)); c.lineTo(x + j(7), y + b + j(8)); c.closePath(); c.stroke(); } }
    c.globalAlpha = 1; c.fillStyle = '#1d1726'; for (const d of level.doors) { const s = 0.75 * k; c.fillRect(fit.x + d.pos[0] * k - s, fit.y + d.pos[2] * k - s, s * 2, s * 2); } // doorways
    for (const d of level.gear || []) if (d.kind === 'dock') { c.fillStyle = '#ffb04a'; c.beginPath(); c.arc(fit.x + (d.pos[0] - d.face[0] * 1.4) * k, fit.y + (d.pos[2] - d.face[1] * 1.4) * k, 0.75 * k, 0, 7); c.fill(); }
    const lift = level.rooms.find((r) => r.type === 'lift') || level.rooms[level.lift?.room ?? 0];
    if (lift) { const [x, y, a, b] = px(lift); c.fillStyle = BONE; c.font = `${Math.round(h * 0.03)}px 'Jersey 10', VT323, monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ELEVATOR', x + a / 2, y + b + h * 0.026); }
    return plan_;
  }
  return {
    get spot() { return spot; },
    close() { canvas.hidden = true; asked = ''; },
    // cursor: in screen pixels from the middle; kept inside. you, others: { x, z, yaw }. busy: s until the drill can go again.
    update(dt, sim, cursor, { you, others = [], dig = null, busy = 0 }) {
      const side = Math.min(innerHeight * 0.84, frame.w * 0.84), k = Math.min(2, devicePixelRatio), w = Math.round(side * k), h = w; time += dt;
      if (canvas.width !== w || fit?.level !== sim.level) { canvas.width = w; canvas.height = h; canvas.style.width = canvas.style.height = `${side}px`; plan = draw(sim.level, w, h); asked = ''; }
      canvas.hidden = false;
      if (cursor) { const m = side / 2 - 12; cursor.x = Math.max(-m, Math.min(m, cursor.x)); cursor.y = Math.max(-m, Math.min(m, cursor.y)); }
      const at = (x, z) => [fit.x + x * fit.k, fit.y + z * fit.k]; g.drawImage(plan, 0, 0);
      const dot = (x, z, r, color) => { const [a, b] = at(x, z); g.fillStyle = color; g.beginPath(); g.arc(a, b, r * k, 0, 7); g.fill(); };
      for (const o of others) dot(o.x, o.z, 5, BONE);
      if (dig) { g.strokeStyle = SPELL; g.lineWidth = 3 * k; g.setLineDash([7 * k, 6 * k]); g.beginPath(); g.moveTo(...at(dig.x, dig.z)); g.lineTo(...at(dig.tx, dig.tz)); g.stroke(); g.setLineDash([]); const [a, b] = at(dig.tx, dig.tz); g.beginPath(); g.arc(a, b, (9 + Math.sin(time * 9) * 3) * k, 0, 7); g.stroke(); }
      const [yx, yz] = at(you.x, you.z); g.save(); g.translate(yx, yz); if (!dig) g.rotate(-you.yaw); g.fillStyle = SPELL; g.beginPath(); if (dig) g.arc(0, 0, 7 * k, 0, 7); else { g.moveTo(0, -12 * k); g.lineTo(8 * k, 9 * k); g.lineTo(0, 5 * k); g.lineTo(-8 * k, 9 * k); } g.fill(); g.restore();
      let line = dig ? 'Digging' : busy > 0 ? `The bit is hot: ${Math.ceil(busy)} s` : words('Click where you want to come up');
      if (cursor && !dig) {
        const cx = w / 2 + cursor.x * k, cy = h / 2 + cursor.y * k, x = (cx - fit.x) / fit.k, z = (cy - fit.y) / fit.k, key = `${Math.round(x * 4)}.${Math.round(z * 4)}`;
        if (key !== asked) { asked = key; const s = surfaceAt(sim, x, z); spot = s && { x: s[0], z: s[1] }; }
        const ok = spot && !busy; g.strokeStyle = ok ? SPELL : DIM; g.lineWidth = 2.5 * k;
        if (spot) { const [a, b] = at(spot.x, spot.z); g.beginPath(); g.arc(a, b, (10 + Math.sin(time * 6) * 1.5) * k, 0, 7); g.stroke(); }
        g.strokeStyle = BONE; g.lineWidth = 2 * k; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.beginPath(); g.moveTo(cx + a * 5 * k, cy + b * 5 * k); g.lineTo(cx + a * 17 * k, cy + b * 17 * k); g.stroke(); }
        if (!spot) line = 'No floor there';
      } else spot = null;
      g.fillStyle = BONE; g.font = `${26 * k}px 'Jersey 10', VT323, monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(line, w / 2, 26 * k); if (!dig && !device.mobile) { g.fillStyle = DIM; g.font = `${20 * k}px VT323, monospace`; g.fillText('Right mouse puts the map away', w / 2, h - 20 * k); }
    },
  };
}
