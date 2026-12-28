// The monsters. They see along rays that walls and doors block, and hear every noise there is (job.noise). How
// they walk: walk.js. What makes each one different is a flag in shared/constants/goods.js: wounds, shy, reaches,
// loud (its siren calls the others), still (moves unseen), airs (travels between televisions), charges, stared
// (comes when it is looked at), smells (blood: how hurt you are), airs: 'lockers' (springs out of those instead),
// tracks (follows footprints), greedy (faster, the fuller the cart). see: 0 is blind. mind: thinks ahead.
//
// One that is here is after you. In the same room it always sees you (SENSES); a noise gives it a place, and it comes
// at once. It does not know where you are otherwise: out of sight it goes to where it last saw or heard you
// (m.last), or round by another door to where you were running (m.cut), looks in the corners (search), stands
// still round one (wait), then wanders. director.js decides whether one is here at all, and brings it in and out.
//
// One player is only ever hunted by one of them. Another that finds you waits its turn (prowl): it keeps its
// distance and gets in front of you. If you are far off and have not seen it, it may come quietly first (creep).
//
// Shot down on its feet it only looks dead (fake). Only a trap keeps it, and a trap takes only one that is beaten.
import { HUNT, JOB, TICK_DT } from '../constants/game.js';
import { MONSTERS } from '../constants/goods.js';
import { FAKE, HORROR, NOISE, SENSES, TOUGH } from '../constants/horror.js';
import { clearLine } from './interact.js';
import { eyeOf, gazeOf } from './math.js';
import { EMOTES } from '../constants/emotes.js';
import { PIN } from '../constants/weapons.js';
import { watched } from './weapons.js';
import { haunt } from './toy.js';
import { roar, say } from './talk.js';
import { go, push } from './walk.js';

// s it stands and screams before a chase: your head start. first: the bandages or the veil come off.
const NOTICE = { usual: 0.75, dweller: 1.1, wendigo: 1.2, foghorn: 1.7, mascot: 0.5, exhibit: 0.9, yeti: 1.1, stowaway: 0.6, landlord: 1.2 }, BARING = { matron: 1.6, nun: 1.6 };
const TUNE = 2.6, EMERGE = 2.1; // s a television hisses before she comes, and s she takes to climb out
const SPRING = 0.55; // the clown is quicker
const BUSY = ['notice', 'hunt', 'windup', 'charge', 'reach', 'gloat', 'creep', 'tune', 'emerge', 'boo', 'scare']; // after somebody
const DEAF = ['gloat', 'flee', 'reach', 'reel', 'windup', 'charge', 'return', 'notice']; // too busy to look about
export const OUT = ['dazed', 'fake', 'trapped', 'snared']; // can do nothing now

export class Monster {
  constructor(id, kind, x, z, rng) {
    Object.assign(this, { id, kind, x, y: 0, z, yaw: rng() * 6.28, state: 'roam', time: 0, target: null, lost: 0, think: 0, goal: null, field: null, rest: 1, last: null, sees: false, sawAt: 0, locker: -1, plan: null });
    this.is = MONSTERS[kind];
    this.most = this.strength = this.is.strength * TOUGH.strength;
    this.rng = rng; this.aware = new Map(); this.known = new Set(); // how much of each player it has seen; lockers somebody was in
    this.speed = 0; this.zapped = 0; this.stuck = 0; this.lit = 0; this.after = 0; this.cool = 0; this.stare = 0; this.lunge = 0; this.way = [0, 0]; this.peek = rng() * SENSES.look; this.fury = 0; this.jam = 0;
    this.body = { pos: { x, y: 0, z }, vel: { x: 0, y: 0, z: 0 } }; // what pushes doors
  }
  be(state) { this.state = state; this.time = 0; this.arrived = false; }
}

const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const wrap = (a) => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; };
const aloft = (is) => Math.max(1, is.tall * 0.6); // how far over its own feet it can get at you

// How far away what a player is doing now can be heard (m).
export function noiseOf(p) {
  if (p.hide >= 0 || p.out > 0 || p.masked) return 0;
  if (p.dig) return 9;
  const speed = Math.hypot(p.vel.x, p.vel.z);
  let n = p.noise || 0;
  if (p.sinceLanded < 0.1 && p.landedSpeed > 5) n = Math.max(n, 5 + p.landedSpeed * 0.5);
  if (p.push && speed > 1) n = Math.max(n, NOISE.cart); // a wheel squeaks
  if (p.emote && EMOTES[p.emote - 1]?.long === 0) n = Math.max(n, NOISE.dance);
  if (p.mode === 'slide') n = Math.max(n, p.sled ? 14 : 11); else if (!p.crouched && p.grounded && speed > 1) n = Math.max(n, speed > 5 ? 11 : 4.5);
  return n;
}

const inSafe = (grid, o) => grid.inSafe(o.x, o.z);

// Is somebody's lamp on it? (It is always on, except in a locker.)
function torchOn(m, sim, narrow, far) {
  for (const p of sim.players.values()) {
    if (p.hide >= 0 || p.out > 0) continue;
    const eye = eyeOf(p), mid = { x: m.x, y: m.y + m.is.tall * 0.6, z: m.z }, d = Math.hypot(mid.x - eye.x, mid.y - eye.y, mid.z - eye.z);
    if (d > far) continue;
    const g = gazeOf(p);
    if (((mid.x - eye.x) * g.x + (mid.y - eye.y) * g.y + (mid.z - eye.z) * g.z) / d > narrow && clearLine(sim, eye, mid)) return p;
  }
  return null;
}

// How long it has to look to see this player (s). Infinity: it can't. chasing: it knows whom it is after, and looks round for them.
function sight(m, p, job, chasing) {
  const { sim } = job, { is } = m, d = flat(m, p.pos); if (p.hide >= 0 || p.out > 0 || p.masked || p.dig) return Infinity;
  const eye = { x: m.x, y: m.y + is.tall * 0.85, z: m.z }, clear = () => clearLine(sim, eye, eyeOf(p)) || (is.tall > 1.2 && clearLine(sim, { ...eye, y: m.y + 1.2 }, eyeOf(p))) || (!p.crouched && clearLine(sim, eye, { x: p.pos.x, y: p.pos.y + 0.9, z: p.pos.z }));
  if (d < SENSES.touch && Math.abs(p.pos.y - m.y) < 1.6 && clear()) return 0.1;
  const see = ((m.bare && is.bareSee) || is.see) * HORROR.senses; if (!see) return Infinity;
  const ahead = (-(p.pos.x - m.x) * Math.sin(m.yaw) - (p.pos.z - m.z) * Math.cos(m.yaw)) / (d || 1), home = job.roomAt(m.x, m.z);
  if (!home || home !== job.roomAt(p.pos.x, p.pos.z)) { if (d > Math.min(SENSES.door, see * (chasing ? 1.25 : p.crouched ? 0.6 : 1)) || (!chasing && ahead < 0.2)) return Infinity; }
  if (!clear()) return Infinity;
  return Math.min(SENSES.most, SENSES.soon + SENSES.far * Math.min(1, d / see) + (ahead < 0.2 && !chasing ? SENSES.behind : 0)) + (p.crouched ? SENSES.low : 0);
}
// It looks about, a few times a second. Seeing somebody takes a moment, and being nearly seen wears off.
function lookAbout(m, job) {
  if ((m.peek -= TICK_DT) > 0) return; m.peek += SENSES.look;
  if (!m.is.see && job.sim.tick - (m.ears || -99) < 24) return; // it has just heard somebody, as sure as seeing
  for (const [id, p] of job.sim.players) { const s = sight(m, p, job, m.target === id && BUSY.includes(m.state)), was = m.aware.get(id) || 0; m.aware.set(id, s < Infinity ? Math.min(1.3, was + SENSES.look / s) : Math.max(0, was - SENSES.look * 1.5)); if (s === Infinity) m.aware.set(id, Math.min(0.9, m.aware.get(id))); }
}
// Where it cannot follow: the elevator, a hole it is too big for, up on something. '' if it can get there.
function refuge(m, p, job) {
  const grid = job.gridOf(m), { x, y, z } = p.pos;
  return inSafe(grid, p.pos) ? 'safe' : y - grid.rise(x, z) > aloft(m.is) ? 'high' : grid.den(x, z) || grid.near(x, z, 9) < 0 ? 'hole' : '';
}
// Something made a noise. It gives a place, and not quite the exact one. by: the player who made it, or 0.
export function hear(m, job, x, z, far, by = 0) {
  const { is } = m, { sim } = job, d = Math.hypot(m.x - x, m.z - z), ear = is.hear * HORROR.senses * (is.see ? 1 : SENSES.blind); if (m.deaf || d > far * ear) return;
  const p = by ? sim.players.get(by) : null, off = Math.min(2.5, d * NOISE.off), at = [x + (m.rng() - 0.5) * 2 * off, z + (m.rng() - 0.5) * 2 * off];
  if (m.state === 'aired') { m.wait = Math.min(m.wait, m.time + 1.2); m.heard = [x, z]; return; } // the set next to you
  if (!is.see && p && d < 10 && clearLine(sim, { x: m.x, y: m.y + 1, z: m.z }, eyeOf(p))) { m.aware.set(by, 1.3); m.ears = sim.tick; return; } // no eyes: this is how it sees
  if (m.state === 'hunt') { if (m.sees || (p ? by !== m.target || d > far * ear * 0.6 : m.lost < 1)) return; m.last = at; m.cut = null; m.lost = Math.min(m.lost, 1.4); if (p) { const v = Math.hypot(p.vel.x, p.vel.z); if (v > 1) m.way = [p.vel.x / v, p.vel.z / v]; } return; }
  if (m.state === 'lurk' && by && sim.players.get(by)?.hide === m.locker) return;
  if (!['roam', 'search', 'wait', 'lurk'].includes(m.state) || (p && bored(m, by, job))) return;
  if (m.curious && m.state === 'roam' && m.goal && Math.hypot(m.goal[0] - x, m.goal[1] - z) < 2.5) return; // on its way there already
  if (!m.curious) say(m, job, 'noise');
  m.be('roam'); m.goal = at; m.rest = 0; m.curious = m.rush = true; m.target = null;
}
const bored = (m, id, job) => m.bored?.id === id && m.bored.until > job.sim.tick && refuge(m, job.sim.players.get(id), job);

// Somewhere near a point where you do not see it until it is too late: beside a doorway, out of sight from there.
function nook(job, x, z, least = 2.5, most = 8) {
  const { sim, grid, mood } = job, { doors } = sim.level; let best = null, top = -1;
  for (let i = 0; i < 24; i++) {
    const [a, b] = mood.around(x, z, least, most), door = Math.min(...doors.map((d) => Math.hypot(d.pos[0] - a, d.pos[2] - b))); if (Math.hypot(a - x, b - z) > most + 3 || grid.inSafe(a, b)) continue;
    const score = (clearLine(sim, { x, y: 1.4, z }, { x: a, y: 1.4, z: b }) ? 0 : 2) + (door > 0.7 && door < 2.2 ? 1 : 0) + job.rng() * 0.4; if (score > top) { top = score; best = [a, b]; }
  }
  return best || mood.around(x, z, least, most);
}
// Goes and stands there, still. look: what it keeps its eyes on. hold: whom it is waiting for, where it cannot follow.
export function post(m, at, look, long, hold = null) { m.be('wait'); m.post = at; m.look2 = look; m.long = long; m.hold = hold; m.goal = null; m.jam = 0; m.stood = 0; }

// Places to look, nearest trouble first: where it lost you, the way you were running, the lockers, then round about.
// El Sibone reaches into lockers. The others can only stand outside, and listen.
// escaped: who got away just now. Whoever keeps hiding will find them looking there first.
function startSearch(m, job, x, z, escaped = null) {
  const { grid, mood, sim } = job, { wits } = mood, { is } = m;
  m.be('search'); m.rest = 0; m.locker = -1; m.long = wits.search; m.cut = null; m.rush = m.curious = false; m.jam = 0;
  if (escaped !== null && sim.players.get(escaped)?.hide >= 0) mood.hid.set(escaped, (mood.hid.get(escaped) || 0) + 1);
  m.plan = [{ x, z }];
  const on = grid.near(x + m.way[0] * wits.ahead, z + m.way[1] * wits.ahead);
  if ((m.way[0] || m.way[1]) && on >= 0) { const [a, b] = grid.at(on); m.plan.push({ x: a, z: b }); }
  const wise = Math.max(0, ...mood.hid.values());
  if (is.mind || m.rng() < Math.min(0.9, wits.lockers + wits.learns * wise)) {
    const near = sim.level.lockers.map((l, k) => ({ x: l.front[0], z: l.front[2], locker: k, d: Math.hypot(l.pos[0] - x, l.pos[2] - z) - (is.mind && m.known.has(k) ? 6 : 0) })).filter((l) => l.d < 9 && !grid.inSafe(l.x, l.z)).sort((a, b) => a.d - b.d);
    if (is.mind) m.plan.push(...near.slice(0, 1 + Math.min(2, Math.ceil(wise / 2) + (m.known.size ? 1 : 0)))); else if (near.length) m.plan.push(near[Math.floor(m.rng() * Math.min(3, near.length))]);
  }
  const room = job.roomAt(x, z);
  for (let i = 0; i < wits.places; i++) { let at = null; for (let k = 0; k < 6; k++) { at = mood.around(x, z, 2.5, i < 2 ? 7 : 11); if ((i < 2) === (job.roomAt(...at) === room)) break; } m.plan.push({ x: at[0], z: at[1] }); } // this room, then the ones beside it
  // It gives up. Or that is what it sounds like.
  if (escaped !== null && is.mind && m.rng() < wits.lies) { const [a, b] = nook(job, x, z); m.plan.splice(3 + Math.floor(m.rng() * 2), 9, { x: a, z: b, wait: wits.wait * (0.7 + m.rng() * 0.6), look: [x, z] }); m.long += wits.wait; }
}
// Can p see it standing there? near: how close to the middle of the view (cosine).
function looksAt(p, m, sim, near) {
  if (p.hide >= 0 || p.out > 0) return false;
  const eye = eyeOf(p), g = gazeOf(p), dx = m.x - eye.x, dz = m.z - eye.z, d = Math.hypot(dx, dz) || 0.01;
  return d < 26 && (dx * g.x + dz * g.z) / d / Math.max(0.05, Math.hypot(g.x, g.z)) > near && (clearLine(sim, eye, { x: m.x, y: m.y + m.is.tall * 0.8, z: m.z }) || clearLine(sim, eye, { x: m.x, y: m.y + 0.6, z: m.z }));
}
// Who is after this player already, if anybody.
const hunterOf = (job, id, not) => job.monsters.find((o) => o !== not && o.target === id && BUSY.includes(o.state));
// It has you, and lets you know. The loud one lets everybody know.
export function notice(m, job, id, moment = 'spot') {
  const p = job.sim.players.get(id);
  m.be('notice'); m.target = id; m.sees = true; m.sawAt = job.sim.tick; m.after = 0; m.goal = null; m.cut = null; m.curious = m.rush = false; m.speed = 0; m.lost = 0; m.aware.set(id, 1.3); if (p) m.last = [p.pos.x, p.pos.z];
  roar(m, job); say(m, job, moment);
  if (m.is.loud) for (const o of job.monsters) if (o !== m && ['roam', 'search', 'wait'].includes(o.state)) { o.be('roam'); o.goal = job.mood.around(p.pos.x, p.pos.z, 4, 10); o.rest = 0; o.curious = o.rush = true; }
}
// Steps back for the other one.
export function yieldTo(m, other, job) {
  const id = m.target; if (!m.is.airs) { m.be('prowl'); m.goal = null; m.after = 0; }
  notice(other, job, id); other.bare = true;
}
// How badly somebody is bleeding, 0 to 1.
const blood = (p, job) => (p.out > 0 ? 0 : Math.max(0, Math.min(1, 1 - p.health / job.healthMost())));
const facing = (m, x, z, rate) => { m.yaw += wrap(Math.atan2(-(x - m.x), -(z - m.z)) - m.yaw) * rate; };
const nearest = (m, job) => [...job.sim.players].filter(([, p]) => !(p.out > 0) && !inSafe(job.grid, p.pos)).sort(([, a], [, b]) => flat(m, a.pos) - flat(m, b.pos))[0];

// Somebody nearby wears the mask: it takes them for one of its own and walks behind them, in a
// line. When the mask comes off, it is right there.
function following(m, job) {
  const { sim, grid } = job, was = m.leader !== undefined && m.leader !== null ? sim.players.get(m.leader) : null;
  if (was && !was.masked) {
    const id = m.leader; m.leader = null;
    if (!(was.out > 0) && !inSafe(grid, was.pos) && flat(m, was.pos) < 18) { m.bare = true; notice(m, job, id); return false; }
  }
  if (['reach', 'gloat', 'reel', 'flee', 'windup', 'charge', 'return'].includes(m.state) || m.deaf) { m.leader = null; return false; }
  const near = [...sim.players].filter(([, p]) => p.masked && !(p.out > 0) && !inSafe(grid, p.pos) && flat(m, p.pos) < 15).sort(([, a], [, b]) => flat(m, a.pos) - flat(m, b.pos))[0];
  if (!near) { m.leader = null; return false; }
  const [id, p] = near;
  if (m.leader !== id || m.state !== 'follow') { m.be('follow'); m.leader = id; m.target = null; m.sees = false; job.mood.wake(); }
  // Each one keeps its place behind the one before it.
  const line = job.monsters.filter((o) => o.leader === id && o.state === 'follow'), k = line.indexOf(m), ahead = k > 0 ? line[k - 1] : { x: p.pos.x, z: p.pos.z };
  const d = flat(m, ahead), gap = 1.7, speed = d > gap ? Math.min(m.is.run * 0.9, 1.2 + (d - gap) * 2.4) : 0;
  if (speed) go(m, job.gridOf(m), [ahead.x, ahead.z], speed, sim); else { m.speed = 0; facing(m, p.pos.x, p.pos.z, 0.1); }
  return true;
}
// The girl. Most of the time she is nowhere but in the sets. True while there is nothing more to do.
function onAir(m, job) {
  const { sim, grid, mood } = job, dt = TICK_DT, boxed = m.is.airs === 'lockers', sets = (m.sets ||= boxed ? sim.level.lockers : (sim.level.screens || []).filter((o) => o.set)), taken = (k) => boxed && [...sim.players.values()].some((p) => p.hide === k);
  if (!sets.length) return false;
  const put = (k) => { m.set = k; const s = sets[k]; m.x = s.pos[0]; m.z = s.pos[2]; m.y = -30; m.yaw = Math.atan2(-s.face[0], -s.face[1]); m.speed = 0; m.target = null; m.sees = false; m.leader = null; };
  const away = (long) => { m.be('aired'); m.wait = long ?? mood.wits.aired[0] + m.rng() * (mood.wits.aired[1] - mood.wits.aired[0]); m.out = 0; };
  if (m.set === undefined) { put(Math.floor(m.rng() * sets.length)); away(4 + m.rng() * 6); }
  if (m.state === 'aired') {
    m.y = -30;
    if (m.time < m.wait) return true;
    m.time = 0; m.wait = 1.5;
    const near = [];
    for (const [id, p] of sim.players) if (!(p.out > 0) && p.hide < 0 && !p.masked && !inSafe(grid, p.pos) && !hunterOf(job, id, m)) sets.forEach((s, k) => { const d = Math.hypot(s.pos[0] - p.pos.x, s.pos[2] - p.pos.z); if (d > 2 && d < 13 && !taken(k)) near.push([k, id, d]); });
    if (!near.length) return true;
    if (m.heard) near.sort(([a], [b]) => Math.hypot(sets[a].pos[0] - m.heard[0], sets[a].pos[2] - m.heard[1]) - Math.hypot(sets[b].pos[0] - m.heard[0], sets[b].pos[2] - m.heard[1])); else near.sort((a, b) => a[2] - b[2]);
    const [k, id] = near[m.heard ? 0 : Math.floor(m.rng() * Math.min(3, near.length))]; m.heard = null;
    put(k); m.target = id; m.be('tune'); return true;
  }
  if (m.state === 'tune') { // only a set hissing, so far
    const p = sim.players.get(m.target), d = p ? flat(m, p.pos) : 99;
    if (m.time < TUNE) return true;
    if (!p || p.out > 0 || p.hide >= 0 || d > 14 || inSafe(grid, p.pos) || taken(m.set) || hunterOf(job, m.target, m)) { put(m.set); away(4); return true; }
    m.y = 0; m.be('emerge'); m.sawAt = sim.tick; roar(m, job); say(m, job, 'spot'); return true;
  }
  if (m.state === 'emerge') {
    const s = sets[m.set], k = Math.min(1, m.time / (boxed ? SPRING : EMERGE)); m.y = 0;
    m.x = s.pos[0] + (s.front[0] - s.pos[0]) * k; m.z = s.pos[2] + (s.front[2] - s.pos[2]) * k;
    if (k >= 1) { m.be('hunt'); m.sees = true; m.lost = 0; m.out = 0; const p = sim.players.get(m.target); if (p) m.last = [p.pos.x, p.pos.z]; m.aware.set(m.target, 1.3); }
    return true;
  }
  m.out = (m.out || 0) + dt;
  const p = m.target !== null ? sim.players.get(m.target) : null;
  if (['roam', 'flee', 'prowl'].includes(m.state) || (['hunt', 'search', 'wait', 'lurk'].includes(m.state) && m.out > HUNT.out && (!p || flat(m, p.pos) > 3))) {
    let best = 0; sets.forEach((s, k) => { if (Math.hypot(s.front[0] - m.x, s.front[2] - m.z) < Math.hypot(sets[best].front[0] - m.x, sets[best].front[2] - m.z)) best = k; });
    m.be('return'); m.target = null; m.sees = false; m.set = best; m.goal = [sets[best].front[0], sets[best].front[2]];
  }
  if (m.state === 'return' && (Math.hypot(m.goal[0] - m.x, m.goal[1] - m.z) < 0.8 || m.time > 14)) { put(m.set); away(); return true; }
  return false;
}

// Where everybody has walked, as far as snow keeps it. Up on something you leave no prints.
function prints(m, sim) {
  m.trail ||= new Map();
  for (const [id, p] of sim.players) {
    if (!m.trail.has(id)) m.trail.set(id, []);
    const list = m.trail.get(id), end = list.at(-1);
    if (p.grounded && p.pos.y < 0.35 && p.hide < 0 && !(p.out > 0) && (!end || flat(end, p.pos) > 1.1)) { list.push({ x: p.pos.x, z: p.pos.z, t: sim.tick }); if (list.length > 40) list.shift(); }
  }
}

// One step for one monster. job: { sim, grid, gridOf, rng, mood, noise, hit(id, damage, monster), eject(id) }
export function stepMonster(m, job) {
  const { sim, mood } = job, grid = job.gridOf(m), dt = TICK_DT, is = m.is;
  m.time += dt;
  m.zapped = Math.max(0, m.zapped - dt);
  if (m.state === 'trapped') return; // on its way into the can (job.js)
  if (m.state === 'snared') return snared(m, job);
  if (m.state === 'fake') return faking(m, job);
  m.deaf = Math.max(0, (m.deaf || 0) - dt); m.fury = Math.max(0, m.fury - dt);
  if (haunt(m, job)) return;
  if (is.tracks) prints(m, sim);
  if (m.shoveX || m.shoveZ) { // knocked back, as far as there is floor
    const sx = m.x + m.shoveX * dt, sz = m.z + m.shoveZ * dt, fade = Math.exp(-6 * dt);
    if (!inSafe(grid, { x: sx, z: sz }) && !grid.g[grid.cell(sx, sz)]) { m.x = sx; m.z = sz; } else m.shoveX = m.shoveZ = 0;
    m.shoveX *= fade; m.shoveZ *= fade; if (Math.hypot(m.shoveX, m.shoveZ) < 0.1) m.shoveX = m.shoveZ = 0;
  }
  if (m.state === 'dazed' && m.pin) { // nailed: for as long as somebody looks at it
    m.pin = watched(m, sim) ? PIN.grace : m.pin - dt;
    if (m.pin > 0) return;
    m.pin = 0; job.leave('nail', m.x, 0.02, m.z); job.say('Somebody looked away.');
    const [id] = [...sim.players].sort(([, a], [, b]) => flat(m, a.pos) - flat(m, b.pos))[0] || [null];
    m.bare = true; if (id !== null) notice(m, job, id, 'loose'); return;
  }
  if (m.state === 'dazed') { if (m.time > JOB.dazeTime) rise(m, job); return; }
  m.sore = Math.max(0, (m.sore || 0) - dt);
  if (!m.sore) { m.strength = Math.min(m.most, m.strength + TOUGH.heals * dt); m.took = 0; }

  // Its weakness.
  m.think -= dt;
  const thinking = m.think <= 0;
  if (thinking) m.think = 0.2 * (0.8 + m.rng() * 0.4);
  if (is.shy) {
    if ((m.look = (m.look || 0) - dt) <= 0) { m.look = 0.08; m.lit = torchOn(m, sim, 0.93, 11) ? 1 : 0; }
    if (m.lit && m.state !== 'flee') { const p = m.target !== null && sim.players.get(m.target); if (p) m.last = [p.pos.x, p.pos.z]; m.be('flee'); m.goal = null; m.think = 0; }
  }

  // The one that only moves unseen. Stare too long, and he comes anyway.
  if (is.still && !['gloat', 'reel', 'reach'].includes(m.state)) {
    if ((m.look = (m.look || 0) - dt) <= 0) { m.look = 0.05; m.lit = [...sim.players.values()].some((p) => p.ride?.kind !== 'desk' && looksAt(p, m, sim, 0.6)) || job.places?.cams?.pins(m) ? 1 : 0; } // through a camera counts too
    m.lunge = Math.max(0, m.lunge - dt);
    m.frozen = !!m.lit && !m.lunge;
    if (m.frozen) {
      m.time -= dt; m.speed = 0; m.shoveX = m.shoveZ = 0; lookAbout(m, job);
      if (m.state === 'hunt' || m.state === 'notice') { m.stare += dt; m.lost = 0; if (m.stare > HUNT.patience) { m.stare = 0; m.lunge = 2.3; m.frozen = false; m.be('windup'); } }
      else if (thinking) for (const [id, p] of sim.players) if ((m.aware.get(id) || 0) >= 1 && !refuge(m, p, job) && !hunterOf(job, id, m)) { notice(m, job, id); break; }
      return;
    }
    m.stare = Math.max(0, m.stare - dt * 0.4);
  }
  if (is.airs && onAir(m, job)) return;
  m.cool = Math.max(0, m.cool - dt);

  if (following(m, job)) return;

  if (is.stared && !['roam', 'search', 'creep', 'prowl', 'wait'].includes(m.state)) m.lit = null;
  // Two red lights, watching. It keeps still while you look; look too long and it comes.
  if (is.stared && ['roam', 'search', 'creep', 'prowl', 'wait'].includes(m.state)) {
    if ((m.look = (m.look || 0) - dt) <= 0) { m.look = 0.05; m.lit = [...sim.players].find(([, p]) => !p.masked && !inSafe(grid, p.pos) && looksAt(p, m, sim, 0.95))?.[0] ?? null; }
    if (m.lit !== null && m.lit !== 0) {
      const p = sim.players.get(m.lit); m.stare += dt; m.speed = 0; if (p) facing(m, p.pos.x, p.pos.z, 0.1);
      if (m.stare > HUNT.stared && p && !hunterOf(job, m.lit, m)) { m.stare = 0; const id = m.lit; m.lit = null; notice(m, job, id); }
      return;
    }
    m.stare = Math.max(0, m.stare - dt * 0.5);
  }

  // Whom has it noticed?
  if (!DEAF.includes(m.state)) {
    lookAbout(m, job);
    if (thinking) attend(m, job);
  }

  const prey = m.target !== null ? sim.players.get(m.target) : null;
  if (BUSY.includes(m.state)) m.after += dt;
  if (m.sees && prey) { m.last = [prey.pos.x, prey.pos.z]; m.lost = 0; m.cut = null; m.tried2 = false; const v = Math.hypot(prey.vel.x, prey.vel.z); m.way = v > 1 ? [prey.vel.x / v, prey.vel.z / v] : [0, 0]; } else m.lost += dt;
  let goal = null, speed = 0;
  const [tx, tz] = prey ? [prey.pos.x, prey.pos.z] : [0, 0];
  if (m.state === 'notice') {
    m.speed = 0; if (prey) facing(m, tx, tz, 0.2);
    if (m.time > ((!m.bare && BARING[m.kind]) || NOTICE[m.kind] || NOTICE.usual)) { m.bare = true; m.be('hunt'); }
  } else if (m.state === 'gloat' || m.state === 'reel') {
    m.speed = 0;
    if (m.time > (m.state === 'reel' ? m.reelFor || HUNT.reel : HUNT.gloat)) { m.lost = 0; m.reelFor = 0;
      const next = m.state === 'gloat' && job.monsters.find((o) => o.state === 'prowl' && o.target === m.target); // had its turn
      if (next && prey && !(prey.out > 0) && prey.hide < 0) { yieldTo(m, next, job); return; }
      if (prey && !(prey.out > 0) && (prey.hide < 0 || is.reaches) && !inSafe(grid, prey.pos)) { m.be('hunt'); m.last = [tx, tz]; } else { m.be('roam'); m.target = null; m.goal = null; } }
  } else if (m.state === 'flee') {
    speed = is.run * 0.85;
    if (!m.goal) { // the far side of somewhere else
      let far = -1;
      for (let i = 0; i < 6; i++) { const c = job.somewhere(), d = Math.min(...[...sim.players.values()].map((p) => Math.hypot(p.pos.x - c[0], p.pos.z - c[1]))); if (d > far) { far = d; m.goal = c; } }
    }
    goal = m.goal;
    if (m.time > (is.shy ? 2.4 : 3.5) && !m.lit) { // it will be back, from somewhere else
      m.goal = null; m.target = null; m.aware.clear(); if (is.shy && m.last && !m.angry) { startSearch(m, job, ...m.last); return; }
      m.be('roam'); if (m.angry) { m.angry = false; m.rest = 1.5; mood.hint = Math.min(mood.hint, 4); }
    }
  } else if (m.state === 'creep') { // right behind you, as quiet as it can
    const d = prey ? flat(m, prey.pos) : 0;
    if (!prey || prey.out > 0 || prey.hide >= 0 || refuge(m, prey, job) || m.lost > 4) { m.sees = false; startSearch(m, job, ...(m.last || [m.x, m.z])); m.target = null; return; }
    goal = m.sees ? [tx, tz] : m.last; speed = Math.min(is.run * 0.8, is.walk * 1.4 + Math.max(0, d - 7) * 0.5);
    if (thinking) m.clear = looksAt(prey, m, sim, 0.8);
    m.seen = m.clear ? (m.seen || 0) + dt : 0;
    if ((m.seen > 0.3 && !is.stared) || m.time > (is.stared ? 20 : 7) || (d < 3 && m.sees)) { notice(m, job, m.target); return; }
  } else if (m.state === 'prowl') { // the other one has you: get round in front, and wait
    const other = m.target !== null && hunterOf(job, m.target, m);
    if (!prey || prey.out > 0 || prey.hide >= 0 || refuge(m, prey, job) || m.time > 45) { m.be('roam'); m.target = null; m.goal = null; m.rest = 0.5; return; }
    if (!other) { if (m.sees) notice(m, job, m.target); else { startSearch(m, job, tx, tz); m.target = null; } return; }
    const d = flat(m, prey.pos), [least, most] = HUNT.apart;
    if ((m.pick = (m.pick || 0) - dt) <= 0 || !m.goal || (d < least - 2 && !m.back)) {
      m.pick = 2.2 + m.rng(); m.back = d < least - 2;
      const v = Math.hypot(prey.vel.x, prey.vel.z) > 1 && !m.back ? 0.9 : 0;
      m.goal = mood.around(tx + prey.vel.x * v, tz + prey.vel.z * v, least, most);
    }
    goal = m.goal; speed = m.back ? is.run * 0.85 : is.walk * 1.8;
    if (Math.hypot(goal[0] - m.x, goal[1] - m.z) < 0.7) { goal = null; m.speed = 0; facing(m, tx, tz, 0.12); }
  } else if (m.state === 'return') { // back to the nearest set
    goal = m.goal; speed = is.run * 0.75;
  } else if (m.state === 'windup') { // head down
    m.speed = 0;
    if (!prey) { m.be('roam'); return; }
    facing(m, tx, tz, 0.14);
    if (m.time > 0.65) { m.dir = m.yaw; m.be(is.charges ? 'charge' : 'hunt'); if (is.charges) m.speed = 5; }
    return;
  } else if (m.state === 'charge') { // straight on, whatever is there
    if (prey) m.dir += Math.max(-0.75 * dt, Math.min(0.75 * dt, wrap(Math.atan2(-(tx - m.x), -(tz - m.z)) - m.dir)));
    m.yaw = m.dir; m.speed += (11.5 - m.speed) * Math.min(1, dt * 6);
    const fx = m.x, fz = m.z, nx = m.x - Math.sin(m.dir) * m.speed * dt, nz = m.z - Math.cos(m.dir) * m.speed * dt;
    if (grid.g[grid.cell(nx, nz)]) { m.speed = 0; m.be('reel'); m.reelFor = 2.1; m.cool = 3.5; job.arsenal.tell('slam', m.kind, m.x, 1, m.z); return; }
    m.x = nx; m.z = nz; push(m, sim, fx, fz, -Math.sin(m.dir), -Math.cos(m.dir));
    for (const [id, p] of sim.players) if (p.hide < 0 && !(p.out > 0) && !p.dig && flat(m, p.pos) < 1.2 && Math.abs(p.pos.y - m.y) < aloft(is)) { m.target = id; job.hit(id, is.hit, m); m.cool = 4; m.be('gloat'); return; }
    if (m.time > 1.7) { m.cool = 3; m.be('hunt'); }
    return;
  } else if (m.state === 'hunt') {
    const away = prey && !(prey.out > 0) && !prey.dig && prey.hide < 0 ? refuge(m, prey, job) : '';
    if (!prey || prey.out > 0 || prey.dig || (away === 'safe' && !m.sees)) { m.sees = false; m.angry = false; if (prey?.out > 0) { m.be('roam'); m.goal = null; m.rest = 1; } else startSearch(m, job, ...(m.last || [m.x, m.z])); m.target = null; } else if (prey.hide >= 0) {
      const l = sim.level.lockers[prey.hide];
      // Saw you climb in: it comes to the door. Only El Sibone can do anything about it, and he always knows.
      if (is.reaches || m.sawAt >= (prey.hidAt ?? 0) - 25) {
        goal = [l.front[0], l.front[2]]; speed = is.run; m.locker = prey.hide; m.known.add(prey.hide);
        const there = m.arrived || Math.hypot(goal[0] - m.x, goal[1] - m.z) < 0.75;
        if (there || m.jam > 1.5 || (m.lost > 9 && !is.reaches)) { m.be(is.reaches ? 'reach' : 'lurk'); m.speed = 0; m.did = m.tried = false; m.wait = 3.5 + m.rng() * 4; if (there) say(m, job, 'locker'); return; }
      } else { m.sees = false; startSearch(m, job, ...m.last, m.target); m.target = null; }
    } else if (away && m.sees) { // as near as it can get. Then it stands there, and you both wait
      goal = [tx, tz]; speed = is.run; const hole = away === 'hole' ? grid.outside(goal) : goal;
      const end = grid.near(...hole, 14), at = end < 0 ? null : grid.at(end);
      if (!at || m.arrived || Math.hypot(at[0] - m.x, at[1] - m.z) < 0.6 || m.jam > 0.6 || m.time > 12) { say(m, job, away === 'hole' ? 'search' : 'lost'); post(m, [m.x, m.z], [tx, tz], HUNT.holds[0] + m.rng() * (HUNT.holds[1] - HUNT.holds[0]), m.target); m.sees = false; return; }
      goal = at;
    } else if (m.sees || m.lost < (is.keeps && m.bare ? is.keeps : mood.wits.knows)) {
      speed = m.lunge ? is.run * 1.15 : is.run; goal = [tx, tz];
      const d = flat(m, prey.pos), t = Math.min(0.9, d / (is.run + 4)), ax = tx + prey.vel.x * t, az = tz + prey.vel.z * t;
      if (d > 3.5 && grid.open(tx, tz, ax, az)) goal = [ax, az]; // where you are going, not where you are
      if (is.charges && m.sees && !m.cool && d > 3 && d < 13 && Math.abs(prey.pos.y) < 1 && grid.open(m.x, m.z, tx, tz)) { m.be('windup'); return; }
    } else { // out of sight: to where you were, or round by another door to where you were running
      const step = is.tracks && m.trail.get(m.target)?.find((s) => s.t > Math.max(m.mark || 0, m.sawAt) && s.t > sim.tick - HUNT.prints * 60);
      if (step) { m.last = [step.x, step.z]; m.lost = Math.min(m.lost, 2); if (flat(m, step) < 1) m.mark = step.t; }
      m.last ||= [tx, tz];
      if (is.mind && !m.tried2 && !step) { m.tried2 = true; const c = (m.way[0] || m.way[1]) && m.rng() < mood.wits.cuts ? grid.near(m.last[0] + m.way[0] * mood.wits.ahead, m.last[1] + m.way[1] * mood.wits.ahead) : -1; if (c >= 0) m.cut = grid.at(c); }
      speed = is.run; goal = m.cut || m.last;
      if ((!step && (m.arrived || Math.hypot(goal[0] - m.x, goal[1] - m.z) < 0.9)) || m.lost > 9 || m.jam > 1.2) { m.angry = false; say(m, job, 'lost'); startSearch(m, job, ...goal, m.target); m.target = null; }
    }
    if (m.state === 'hunt' && prey && prey.hide < 0) {
      const d = flat(m, prey.pos), low = Math.min(0.8, is.tall * 0.6);
      if (d < 1.15 && Math.abs(prey.pos.y - m.y) < aloft(is) && clearLine(sim, { x: m.x, y: m.y + low, z: m.z }, { x: tx, y: prey.pos.y + (prey.ride?.kind === 'desk' ? 1.1 : Math.min(0.6, low)), z: tz })) { job.hit(m.target, is.hit, m); m.be('gloat'); return; }
      if (m.time > 3) say(m, job, 'hunt');
    }
  } else if (m.state === 'reach') { // he says so, the door creaks, then a long arm comes in
    const l = sim.level.lockers[m.locker], who = [...sim.players].find(([, p]) => p.hide === m.locker);
    facing(m, l.pos[0], l.pos[2], 0.25); m.speed = 0; if (who) m.target = who[0];
    if (m.time > HUNT.reach && !m.did) {
      m.did = true; m.target = who ? who[0] : null;
      if (who) { job.eject(who[0]); job.hit(who[0], is.hit, m); m.be('gloat'); } else { m.be('search'); m.rest = 0; }
    }
    return;
  } else if (m.state === 'lurk') { // it knows, and it can't get in
    const l = sim.level.lockers[m.locker], who = [...sim.players].find(([, p]) => p.hide === m.locker);
    facing(m, l.pos[0], l.pos[2], 0.15);
    m.sees = false; m.speed = 0;
    if (!m.tried && m.time > m.wait * 0.45) { m.tried = true; if (who) mood.toy.tell(who[0], 'handle', l.front[0], 1.2, l.front[2]); }
    // It walks off. Whether it stays away is another matter.
    if (m.time > m.wait) {
      const back = m.rng() < mood.wits.back && !m.again; m.again = back; m.target = null; m.rest = 0;
      if (is.mind && who && m.rng() < 0.6) { const at = nook(job, l.front[0], l.front[2]); post(m, at, [l.front[0], l.front[2]], mood.wits.wait * (0.7 + m.rng() * 0.6)); } else { m.be('roam'); m.goal = back ? mood.around(m.x, m.z, 4, 8) : mood.around(m.x, m.z, 12, 30); m.curious = back; m.rush = false; }
    }
    return;
  } else if (m.state === 'wait') { // round a corner, at a hole you went into, by the elevator: it knows you have to come
    const held = m.hold !== null && sim.players.get(m.hold);
    if (held && !(held.out > 0)) { const free = held.hide < 0 && !refuge(m, held, job); if (held.hide < 0) m.look2 = [held.pos.x, held.pos.z]; if (free && (m.aware.get(m.hold) || 0) >= 1) { const id = m.hold; m.hold = null; notice(m, job, id); return; } }
    if (Math.hypot(m.post[0] - m.x, m.post[1] - m.z) > 0.5 && !m.stood && !m.arrived && m.time < 14 && m.jam < 0.8) { goal = m.post; speed = m.called ? is.run * 0.7 : is.walk * 1.7; } else {
      if (!m.stood) { m.stood = 1; m.time = 0; } m.speed = 0; if (m.look2) facing(m, ...m.look2, 0.08);
      if (m.time > m.long) {
        if (held) { m.bored = { id: m.hold, until: sim.tick + HUNT.bored * 60 }; if (is.mind && !m.again) { m.again = true; post(m, nook(job, m.x, m.z, 2, 7), [m.x, m.z], mood.wits.wait); return; } }
        m.again = false; m.be('roam'); m.goal = held ? mood.around(m.x, m.z, 10, 26) : null; m.rest = 0; m.curious = false;
      }
    }
  } else if (m.state === 'search') {
    const at = m.plan?.[0]; if (m.time > 2) say(m, job, 'search');
    if (!at || m.time > m.long) { m.be('roam'); m.goal = null; m.rest = 0.5; } else if (m.rest > 0) { m.speed = 0; m.rest -= dt; m.yaw += (at.look ? wrap(Math.atan2(-(at.look[0] - m.x), -(at.look[1] - m.z)) - m.yaw) * 0.08 : Math.sin(m.time * 2.2) * 1.6 * dt); if (m.rest <= 0) m.plan.shift(); } else {
      goal = [at.x, at.z]; speed = is.walk * 1.7;
      if (m.arrived || Math.hypot(at.x - m.x, at.z - m.z) < 0.75 || m.jam > 0.5) {
        m.jam = 0; m.rest = at.wait || 0.5 + m.rng() * 0.7; goal = null;
        if (at.locker !== undefined) { // whether or not somebody is in there. The others only listen at the door
          const who = [...sim.players].find(([, p]) => p.hide === at.locker); m.locker = at.locker; m.did = m.tried = false; m.wait = 2.2 + m.rng() * 3;
          if (who) { m.plan.shift(); m.rest = 0; m.be(is.reaches ? 'reach' : 'lurk'); m.speed = 0; m.known.add(at.locker); say(m, job, 'locker'); return; }
        }
      }
    }
  } else { // roam
    if (m.rest > 0) { m.rest -= dt; m.speed = 0; }
    else {
      if (!m.goal) {
        m.curious = m.rush = false;
        if (is.mind && !mood.parting && m.rng() < mood.wits.guard) { const c = job.view.cart, { lift } = sim.level, door = sim.level.doors.find((d) => (d.a === 0 || d.b === 0) && d.b !== lift.room), at = c && !c.by && !inSafe(grid, c) && m.rng() < 0.5 ? [c.x, c.z] : [door.pos[0], door.pos[2] - 1.5]; post(m, nook(job, ...at, 2, 6), at, mood.wits.wait); return; } // you will come back for that
        job.asking = m; m.goal = mood.pick(); job.asking = null; m.time = 0;
      }
      goal = m.goal; speed = m.rush ? is.run * 0.85 : is.walk * (m.curious ? 1.8 : 1.15);
      const bait = job.view.traps.some((t) => t.x === goal[0] && t.z === goal[1]); // sniffs at it, right up close
      if (Math.hypot(goal[0] - m.x, goal[1] - m.z) < (bait ? 0.3 : 0.9) || m.arrived || m.time > 25 || m.jam > 0.5) {
        m.goal = null; m.jam = 0; if (m.curious) { startSearch(m, job, m.x, m.z); return; }
        m.time = 0; m.rest = 0.6 + m.rng() * 1.8;
      }
    }
  }
  if (is.smells && prey && m.state === 'hunt') speed *= 1 + 0.27 * blood(prey, job);
  if (is.greedy && m.state === 'hunt') speed *= 1 + HUNT.greed * Math.min(1, job.view.items.filter((i) => i.slot >= 0).length / 8);
  if (m.fury && ['hunt', 'search'].includes(m.state)) speed *= FAKE.fury[1];
  if (m.zapped) speed *= is.heavy ? TOUGH.slowedHeavy : TOUGH.slowed;
  m.arrived = !!goal && go(m, grid, goal, speed, sim) === 'there'; // as near as it can stand
  if (!goal && !speed) m.speed *= 0.8;
}

// It has seen, heard or smelled somebody: what does it do about it?
function attend(m, job) {
  const { sim, mood } = job, { is } = m; let best = null, near = Infinity; m.sees = false;
  // Nobody hides from El Sibone. Give him a moment.
  if (is.reaches && ['roam', 'search', 'wait', 'creep'].includes(m.state)) {
    const [id] = [...sim.players].filter(([k, p]) => p.hide >= 0 && !(p.out > 0) && sim.level.lockers[p.hide] && !inSafe(job.grid, p.pos) && !hunterOf(job, k, m)).sort(([, a], [, b]) => flat(m, a.pos) - flat(m, b.pos))[0] || [];
    if (id === undefined) m.nose = 1 + m.rng() * 2; else if ((m.nose = (m.nose ?? 1) - 0.2) <= 0) { const p = sim.players.get(id); m.be('hunt'); m.target = id; m.last = [p.pos.x, p.pos.z]; m.lost = 0; m.goal = null; m.curious = m.rush = false; return; }
  }
  for (const [id, p] of sim.players) {
    if (is.smells && !p.masked && p.hide < 0 && !(p.out > 0) && ['roam', 'search', 'wait'].includes(m.state) && !m.curious && !inSafe(job.grid, p.pos) && flat(m, p.pos) < blood(p, job) * HUNT.smell) hear(m, job, p.pos.x, p.pos.z, 99, 0);
    if ((m.aware.get(id) || 0) < 1 || bored(m, id, job) || (m.state === 'wait' && m.hold === id)) continue;
    const d = flat(m, p.pos); if (id === m.target) m.sees = true; if (d < near) { near = d; best = id; }
  }
  if (best === null) return;
  const p = sim.players.get(best), other = hunterOf(job, best, m);
  if (m.state === 'creep') { /* it has you already */ } else if (m.state === 'prowl') { if (!other) notice(m, job, best); } else if (m.state === 'hunt') {
    if (best !== m.target && near < flat(m, sim.players.get(m.target)?.pos || { x: 1e3, z: 1e3 }) - 3) { m.target = best; m.sees = true; }
  } else if (other) { m.be('prowl'); m.target = best; m.goal = null; m.after = 0; }
  else if (!refuge(m, p, job) && !m.fury && !m.zapped && ((is.stared && near > 3.2) || (!is.heavy && !is.shy && !is.still && !is.airs && is.see && near > 9 && job.roomAt(m.x, m.z) !== job.roomAt(p.pos.x, p.pos.z) && !looksAt(p, m, sim, 0.4) && m.rng() < HUNT.creep))) { m.be('creep'); m.target = best; m.sees = true; m.seen = 0; }
  else notice(m, job, best);
  if (m.sees) m.sawAt = sim.tick;
}

// Caught by the ankles in a trap, wide awake and as strong as ever. It can still hit whoever comes
// too close, and in the end it tears itself loose. Stun it in there and the trap does the rest.
export const holds = (m, job) => (m.is.mind ? job.mood.wits.snareMind : job.mood.wits.snare);
function snared(m, job) {
  m.sore = Math.max(0, (m.sore || 0) - TICK_DT); if (m.sore > TOUGH.rests - TOUGH.held && m.is.mind) m.time -= TICK_DT * TOUGH.pinned; // under fire it does not get on with it
  m.speed = 0; m.shoveX = m.shoveZ = 0; m.swipe = Math.max(0, (m.swipe || 0) - TICK_DT);
  const near = [...job.sim.players].filter(([, p]) => p.hide < 0 && !(p.out > 0) && !p.dig).sort(([, a], [, b]) => flat(m, a.pos) - flat(m, b.pos))[0];
  if (near) {
    const [id, p] = near; facing(m, p.pos.x, p.pos.z, 0.06);
    if (!m.swipe && flat(m, p.pos) < 1.3 && Math.abs(p.pos.y - m.y) < 1.25) { m.swipe = 2; job.hit(id, m.is.hit, m); }
  }
  if (m.time < holds(m, job)) return;
  loose(m, job, 'loose'); job.say(`${m.is.name} tore itself out of the trap.`);
}
// Free, wide awake and angry: after whoever is nearest, or off to look for them.
export function loose(m, job, moment) {
  const near = nearest(m, job); m.bare = true; m.fury = FAKE.fury[0]; m.goal = null; m.plan = null; m.y = 0; m.pin = 0; m.speed = 0;
  if (near && flat(m, near[1].pos) < 26 && near[1].hide < 0) return notice(m, job, near[0], moment);
  roar(m, job); say(m, job, moment); m.be('roam'); m.target = null; m.rest = 0; if (near) { m.goal = job.mood.around(near[1].pos.x, near[1].pos.z, 0, 4); m.curious = m.rush = true; }
}
// Shot down, it lies there like the dead. It gets up when nobody is looking, or when it has had enough of being looked at.
function faking(m, job) {
  if (m.time <= TICK_DT * 1.5) job.say(`${m.is.name} is down. Put a trap on it, quick!`);
  m.speed = 0; m.shoveX = m.shoveZ = 0; if ((m.look = (m.look || 0) - TICK_DT) <= 0) { m.look = 0.1; m.unseen = [...job.sim.players.values()].some((p) => looksAt(p, m, job.sim, 0.5)) ? 0 : (m.unseen || 0) + 0.1; }
  if (m.time > m.lies || (m.time > FAKE.sure + 0.5 && m.unseen > 0.7)) rise(m, job);
}
function rise(m, job) { job.say(`${m.is.name} was only playing dead.`); m.strength = m.most * FAKE.back; loose(m, job, 'risen'); }

// Can a bolt do it any harm? Only while it is held fast, or off its balance.
export const exposed = (m) => ['snared', 'reel', 'gloat', 'dazed'].includes(m.state);
// Hit hard while it hunts: it breaks off, heals, and comes back from somewhere else.
export function hurting(m, much) {
  m.sore = TOUGH.rests; m.took = (m.took || 0) + much;
  if (m.took > m.most * TOUGH.breaks && m.state === 'hunt' && !m.is.still && !m.is.airs) { m.took = 0; m.angry = true; m.be('flee'); m.goal = null; m.sees = false; }
}
// Beaten. In a trap that is all the trap was waiting for.
export function stun(m) { m.be('dazed'); m.pin = 0; m.speed = 0; m.target = null; m.sees = false; m.y = 0; }
// Beaten on its feet: it goes down, and that is what it wants you to think.
export function fall(m) { stun(m); m.be('fake'); m.unseen = 0; m.lies = FAKE.lies[0] + m.rng() * (FAKE.lies[1] - FAKE.lies[0]); }
