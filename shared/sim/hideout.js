// Looking out of a hiding place: you can only turn as far as its gap lets you.
import { EDGE, GAPS } from '../constants/lockers.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), cap = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const facing = (l) => Math.atan2(-l.face[0], -l.face[1]); // the yaw that looks straight out
export const gapOf = (l) => GAPS[l?.gap] || GAPS.slats;

// The rule itself, for whatever input comes in. o: { yaw, pitch }, changed in place.
export function clampLook(l, o) {
  const g = gapOf(l), out = facing(l), off = wrap(o.yaw - out);
  if (Math.abs(off) > g.side) o.yaw = out + cap(off, -g.side, g.side);
  o.pitch = cap(o.pitch, -g.down, g.up);
}

// Turning by so much, harder and harder towards the edge and never past it. Back is always easy.
function lean(at, by, lo, hi) {
  for (let n = Math.ceil(Math.abs(by) / 0.03), d = by / n; n > 0; n--) {
    const t = d > 0 ? at / hi : at / lo;
    at = cap(at + d * (t < EDGE ? 1 : Math.max(0, (1 - t) / (1 - EDGE)) ** 0.8), lo, hi);
  }
  return at;
}
export function easeLook(l, o, dYaw, dPitch) {
  const g = gapOf(l), out = facing(l);
  o.yaw = out + lean(cap(wrap(o.yaw - out), -g.side, g.side), dYaw, -g.side, g.side);
  o.pitch = lean(cap(o.pitch, -g.down, g.up), dPitch, -g.down, g.up);
}
