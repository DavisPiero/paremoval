// The game itself, once a session exists: draws it, feeds it your keys, runs the loop.
// It doesn't care whether the session is solo or online. When the crew drives somewhere,
// the screen fades to black, the old place is thrown away and the new one built.
import * as THREE from 'three';
import { createAdaptive } from './core/adaptive.js';
import { CameraFeel } from './core/camera-feel.js';
import { config } from './core/config.js';
import { createRenderer, presetFor, ratioOf, structureOf } from './core/graphics.js';
import { startLoop } from './core/loop.js';
import { makeReady } from './core/ready.js';
import { createPost } from './core/post.js';
import { createFoley } from './core/foley.js';
import { createSelfie } from './core/selfie.js';
import { settings } from './core/settings.js';
import { getSound } from './core/sound.js';
import { createUnlocks } from './core/unlocks.js';
import { buildBuildingScene } from './scenes/building-scene.js';
import { createCart } from './scenes/cart.js';
import { createCrew } from './scenes/crew.js';
import { createSelf } from './scenes/face.js';
import { GI } from './scenes/gi.js';
import { createFoam } from './scenes/foam.js';
import { createGear } from './scenes/gear.js';
import { createGoods } from './scenes/goods.js';
import { createGrab } from './scenes/grab.js';
import { createHands } from './scenes/hands.js';
import { createHq } from './scenes/hq.js';
import { createLift } from './scenes/lift.js';
import { createOmens } from './scenes/omens.js';
import { createMines } from './scenes/mine.js';
import { createMonsters } from './scenes/monsters.js';
import { createRide } from './scenes/ride.js';
import { createScreens } from './scenes/screens.js';
import { createShots } from './scenes/shots.js';
import { buildLevelScene } from './scenes/test-scene.js';
import { createTraps } from './scenes/trap.js';
import { createWorker } from './scenes/worker.js';
import { createEmotes } from './ui/emotes.js';
import { createGaps } from './ui/gaps.js';
import { createDuct } from './ui/duct.js';
import { PICTURE, createDesk } from './ui/desk.js';
import { createHud } from './ui/hud.js';
import { createMap } from './ui/map.js';
import { PerfPanel } from './ui/perf.js';
import { createSecret } from './scenes/secret.js';
import { createStations } from './ui/stations.js';
import { EMOTES } from '../../shared/constants/emotes.js';
import { career } from './core/career.js';
import { SONGS, beatOf } from './core/songs.js';
import { JOB, MATE } from '../../shared/constants/game.js';
import { MONSTERS } from '../../shared/constants/goods.js';
import { BREAKER } from '../../shared/constants/places.js';
import { AIM, GUNS } from '../../shared/constants/weapons.js';
import { SITES, hostOf, livesIn } from '../../shared/levels/sites.js';
import { rayLeaves } from '../../shared/sim/doors.js';
import { facing } from '../../shared/sim/hideout.js';
import { findTarget } from '../../shared/sim/interact.js';
import { eyeOf, gazeOf } from '../../shared/sim/math.js';
import { frame } from './core/frame.js';

const FADE = config.test ? 0.05 : 0.32; // s to black, and from black, when the place changes
const SCREEN = 2.2;                      // how bright a security camera sees
const GLIDE = { in: 0.6, out: 0.36 };   // s to get into a locker, and out
const clamp01 = (v) => Math.max(0, Math.min(1, v)), smooth = (t) => t * t * (3 - 2 * t);
const turn = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k; // the short way round

// What each weapon does to your head: how hard it shakes, and how far it knocks the view wide.
const BANG = { pistol: [0.12, 22], smg: [0.07, 8], rifle: [0.1, 12], minigun: [0.075, 6], shotgun: [0.5, 95], deagle: [0.36, 70], sniper: [0.62, 120], staff: [0.3, 40], nail: [0.22, 25], launcher: [0.45, 70], taser: [0.14, 26], foam: [0.1, 14] };

export function startGame(session, input, canvas, { onOutfit, onPlace, say, onUnlocked, touch = null }) {
  const { me } = session;
  const { renderer, preset } = createRenderer(canvas, settings.all); renderer.debug.checkShaderErrors = config.debug || config.test; // asking after errors makes the page wait for the graphics chip
  const camera = new THREE.PerspectiveCamera(75, 1, 0.05, 200);
  camera.rotation.order = 'YXZ'; // turn left/right first, then look up/down
  const post = createPost(renderer, preset, settings.all.mods);
  const adaptive = createAdaptive(post.setPart, () => preset.features.auto && !config.fixedRes);
  const perf = new PerfPanel(document.getElementById('perf'), config.debug);
  const hud = createHud(), sfx = getSound(config.muted), foley = createFoley(sfx), self = createSelf(), faces = [document.getElementById('pause-face')];
  let earned = ''; // a new hat, said as soon as there is a picture to say it over
  const unlocks = createUnlocks(localStorage, (names) => { earned = `New hat${names.length > 1 ? 's' : ''}: ${names.join(', ')}. ${names.length > 1 ? 'They are' : 'It is'} in your locker.`; });
  const stations = createStations({
    order: (o) => session.order(o), sfx, unlocks,
    onClose() { input.still = !!fading; input.forget(); if (!config.test) canvas.requestPointerLock()?.catch?.(() => onUnlocked()); },
  });
  const selfie = createSelfie(), wheel = createEmotes(document.getElementById('emotes')), songOf = (n) => { const id = EMOTES[n - 1]?.id; return SONGS[id] ? id : null; };
  let dancing = 0, playing = null; // s since somebody began, and to which song
  const film = config.test ? { cam: null, cast: null, lamp: true, hands: true, exposure: 1 } : null; // tools/trailer.mjs puts its own camera and actors in here
  const gaps = createGaps(document.getElementById('slats'));
  const map = createMap(document.getElementById('map')), under = document.getElementById('under'), duct = createDuct(document.getElementById('duct')), closeMap = () => { input.cursor = null; input.clicked = false; map.close(); };
  addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat && (input.active || stations.kind)) say(sfx.toggle() ? 'Sound off' : 'Sound on'); });

  const desk = createDesk({ order: (o) => session.order(o), sfx, input }), noteLine = document.getElementById('note'); let seated = false; // seated: the screen shows a camera's picture, not your own eyes
  function resize() {
    const [w, h] = seated ? PICTURE : [frame.w, frame.h];
    renderer.setPixelRatio(seated ? 1 : ratioOf(preset)); renderer.setSize(w, h, false);
    post.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 350)); // some phones tell their new size late
  resize();

  // The desk's picture is small, grey and grainy; the hatching stays as it is.
  function lens() { post.configure(null, seated ? { ...settings.all.mods, grain: true, mono: true } : settings.all.mods); if (seated) post.setPart(1, false); }

  // Who might be in there. (Online the first news of them comes a moment later.)
  function expected() { const { stage } = session.view; return stage.kind !== 'site' ? [] : [...new Set([...livesIn(stage.site, stage.seed), ...session.monsters.map((m) => m.kind)])]; } // it is not in the building yet: warmed all the same
  // Everything that belongs to one place.
  function build() {
    const { sim } = session, { level } = sim;
    const { scene, update, dispose, ground, paint, view, dark, light } = (level.rooms ? buildBuildingScene : buildLevelScene)(level, preset, sim.leaves);
    const foam = createFoam(scene, preset);
    return {
      level, scene, update, dispose, ground, paint, view, dark, light,
      hands: createHands(scene, camera, preset),
      crew: session.code ? createCrew(scene, preset) : null, double: createDouble(scene),
      monsters: createMonsters(scene, preset, expected(), level.doors), goods: createGoods(scene, preset), traps: createTraps(scene), mines: createMines(scene), foam, shots: createShots(scene, preset, foam), cart: createCart(scene, preset),
      grab: level.lockers.length ? createGrab(scene, camera) : null,
      hq: level.id === 'hq' ? createHq(level, scene, preset) : null,
      screens: createScreens(level, scene, preset), omens: createOmens(scene, level.site), gear: createGear(level, scene, preset), secret: createSecret(level, scene),
      lift: level.lift ? createLift(level, scene) : null,
      ride: level.id === 'van' ? createRide(level, scene) : null,
    };
  }
  // You, as others see you: only there while the camera is outside (core/selfie.js).
  function createDouble(scene) {
    const man = createWorker({ name: '', outfit: session.view.crew[me]?.outfit }, preset); man.root.visible = false; scene.add(man.root);
    return { man, warm() { man.root.visible = true; return () => { man.root.visible = false; }; },
      update(dt, s, beat) { const { visible } = man.root; if (!selfie.k) { man.root.visible = false; return; } if (!visible) man.reset(); const { outfit: o } = session.view.crew[me] || {}; if (o) man.dress(o); man.update(s, dt, { beat }); man.root.visible = selfie.far > 1.1; } };
  }
  function clear({ scene, dispose, gear }) {
    dispose?.(); gear?.dispose();
    scene.traverse((o) => {
      o.geometry?.dispose();
      o.skeleton?.dispose();
      for (const m of [o.material].flat()) if (m) { // signs and screens are drawn for one place; the photographed surfaces are shared, and stay
        for (const k of ['map', 'emissiveMap']) if (m[k]?.isCanvasTexture || m[k]?.isDataTexture) m[k].dispose();
        m.dispose();
      }
      if (o.isLight || o.isInstancedMesh) o.dispose();
    });
  }

  let place, cur, prev, feel, time = 0, seen = null, target = null, list = [], scare = 0, moved = false, wasOut = false, wasHid = -1, outfit = '';
  let fading = 0;            // s left of the black screen
  let health = 0;
  let got = null;            // which pick-up of an artifact we have already put in your hand
  let zoom = 1;              // how much nearer things look down a weapon
  let soil = 0;              // 0..1 under the floor
  let swivel = 0, sat = false; // sitting down turns you round to where the chair looks
  let near = 0;              // 0..1 how far the camera is over at a station
  let glide = null;          // getting into or out of a locker: { x, y, z, yaw, pitch, time, long }
  let grabbed = -1;          // s since an arm started coming in at your locker, or -1
  let face = null;           // what just hit you: { id, time }, and you look at it
  let before = new Map();    // where things were a step ago, to draw between steps
  const spot = new THREE.Vector3(), ears = new THREE.PerspectiveCamera(); // ears: where you stand, whatever camera you look through
  const over = { pos: new THREE.Vector3(), yaw: 0, pitch: 0, fov: 60 };
  let loading = false;
  function prepare() {
    const { stage } = session.view, kind = stage.kind === 'site' && MONSTERS[hostOf(stage.site, stage.seed)];
    loading = true; input.still = true; hud.cover(true); hud.loading(hud.placeName(session.view), kind ? `${kind.tip} ${SITES[stage.site].trick}` : 'Everything you break is deducted. Everything that breaks you is not.'); hud.loaded(0, '');
    const p = place;
    const { level } = session.sim; if (level.gear?.some((g) => g.kind === 'vent')) duct.warm();
    Promise.all([makeReady({ renderer, post, camera, place, sound: sfx }, hud.loaded), gaps.warm((level.lockers || []).map((l) => l.gap || 'slats'))]).then(() => { if (p !== place) return; loading = false; fresh = true; fading = FADE; hud.loading(null); hud.cover(false); });
  }
  function arrive() {
    if (place) clear(place);
    dark = false; place = build(); sfx.cast(session.view.stage.kind === 'site' ? livesIn(session.view.stage.site, session.view.stage.seed) : []); prepare(); sfx.hold(place.level.site === 'underworld' ? ['charon'] : []); // he never waits for his voice
    cur = prev = session.sim.playerState(me);
    input.yaw = session.sim.level.spawnYaw || 0; input.pitch = 0;
    feel = new CameraFeel(cur); suit(settings.all); feel.fov = feel.wide; input.limit = null; zoom = 1;
    wasOut = false; wasHid = -1; glide = face = null; desk.reset(); if (seated) { seated = false; lens(); resize(); } selfie.reset(); health = cur.health; grabbed = -1; near = 0; got = null; closeMap(); before.clear(); foley.reset();
    onPlace(hud.placeName(session.view));
  }
  // The arcade's cameras took all the power with them: every lamp out, until somebody has been at the fuse box.
  let dark = false; function blackout(d) { if (!d || d.out === dark) return; dark = d.out; for (const r of place.level.rooms) place.dark?.(r.id, dark ? 1e6 : 0.6); }
  // Loot, monsters and traps in rooms out of view aren't drawn, nor do they go into your lamp's shadow.
  // wide: how far they may stick out through a doorway (m).
  function unseen(rooms) {
    if (!rooms || !place.level.rooms) return;
    const shows = ({ x, z }, wide) => { let inside = false; for (const r of place.level.rooms) if (x > r.x - wide && x < r.x + r.w + wide && z > r.z - wide && z < r.z + r.d + wide) { if (rooms.has(r.id)) return true; inside = true; } return !inside; };
    for (const o of place.goods.shown.values()) o.mesh.visible = shows(o.mesh.position, 0.7);
    for (const m of place.monsters.now.values()) if (m.root.visible) m.root.visible = shows(m.root.position, 2.2);
  }
  let fresh = true; // nothing of this place has been drawn yet
  session.onStage = () => { moved = true; }; // may come in the middle of a step
  arrive();

  // How wide the player likes to see, and how much footsteps may move the view.
  function suit(s) { feel.wide = s.wide; feel.sway = s.sway / 100; feel.held = s.mods.tape ? 1 : 0; }
  // The settings screen. Most things change at once; some need the place built again.
  settings.watch((s) => {
    const next = presetFor(s), was = structureOf(preset);
    sfx.volume = s.volume / 100; sfx.musicVolume = s.music / 100;
    input.sensitivity = 0.0022 * (s.mouse / 100); suit(s);
    Object.assign(preset, next);
    renderer.shadowMap.enabled = preset.shadows;
    post.configure(preset, s.mods); lens();
    GI.uHatch.value.set(preset.hatch, preset.fine ? 1 : 0, preset.strokes || 0); place.view?.(preset.view);
    resize();
    if (structureOf(preset) !== was && !moved) { clear(place); dark = false; place = build(); prepare(); }
  });

  // Alone, everything moves in whole steps; note where it was. (Online the session blends.)
  function remember() {
    if (session.code) return;
    before.clear();
    const { view } = session;
    for (const i of view.items) if (i.slot < 0) before.set(i.id, { x: i.x, y: i.y, z: i.z });
    if (view.cart) before.set('cart', { ...view.cart });
    for (const m of session.monsters) before.set(`m${m.id}`, m);
  }
  function between(o, key, alpha) {
    const b = before.get(key);
    if (!b || Math.hypot(o.x - b.x, o.z - b.z) > 1 || Math.abs((o.y || 0) - (b.y || 0)) > 3) return o; // a jump, not a movement
    const n = { ...o, x: b.x + (o.x - b.x) * alpha, z: b.z + (o.z - b.z) * alpha };
    if (o.y !== undefined) n.y = b.y + (o.y - b.y) * alpha;
    if (o.yaw !== undefined) n.yaw = turn(b.yaw, o.yaw, alpha);
    return n;
  }

  function step() {
    if (loading && !session.code) return; // alone, the world waits for you
    const t0 = performance.now();
    prev = session.sim.playerState(me); // read again: the server may have moved us since the last step
    session.jump = null;
    remember();
    const { boot } = input.queued, cmd = input.sample(), mineNow = session.view.crew[me], kind = mineNow?.bag?.[input.slot];
    input.bag = mineNow?.bag || [];
    if (got === null) got = mineNow?.got?.n || 0; else if ((mineNow?.got?.n || 0) > got) { got = mineNow.got.n; input.slot = cmd.slot = mineNow.got.slot; } // an artifact goes straight to your hand
    const atDesk = desk.step(cmd, cur, boot);
    if (atDesk) { /* the arrow belongs to the desk */ } else if (input.cursor) {
      if (kind !== 'borer' || input.aiming || cur.out > 0 || cur.hide >= 0) closeMap();
      else if (input.clicked) { input.clicked = false; if (map.spot && !cur.dig && !(cur.rest > 0)) { session.order({ do: 'drill', ...map.spot }); sfx.play('tick', { gain: 0.5 }); } }
    } else if (kind === 'borer' && cmd.fire && session.view.stage.kind === 'site' && !cur.dig) { input.cursor = { x: 0, y: 0 }; input.firing = false; }
    if (cmd.use && target?.id.startsWith('open:') && !stations.kind) {
      input.still = true; input.down.clear(); input.firing = false;
      stations.open(target.id.slice(5), place.hq);
      if (input.locked) document.exitPointerLock();
    }
    if (selfie.on) Object.assign(cmd, { yaw: selfie.yaw, pitch: selfie.pitch }); else if (stations.kind) cmd.emote = 0;
    session.step(cmd);
    if (moved) return;
    cur = session.sim.playerState(me);
    if (!!cur.emote !== selfie.on) { if (cur.emote) selfie.start(session.sim, cur, input); else selfie.stop(input); }
    const seat = cur.ride?.kind === 'seat' && session.sim.level.chairs?.[cur.ride.at]; if (!!seat !== sat) { sat = !!seat; swivel = 45; }
    if (seat && swivel-- > 0) { const d = Math.atan2(-seat.face[0], -seat.face[1]) - input.yaw; input.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * 0.11; input.pitch *= 0.9; }
    const chair = cur.ride?.kind === 'desk' && !cur.ride.up && !desk.on && session.sim.level.eyes.desks[cur.ride.at].gear; if (chair) { const d = Math.atan2(chair.face[0], chair.face[1]) - input.yaw; input.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * 0.2; input.pitch *= 0.8; } // round to the screens
    if ((cur.pushing && !prev.pushing || cur.ride?.kind !== prev.ride?.kind && (cur.ride || ['boat', 'seat', 'desk'].includes(prev.ride?.kind))) && !session.code) { // step up to the handle instead of appearing at it
      for (const k of ['x', 'y', 'z']) session.shift[k] += prev[k] - cur[k];
      prev = cur;
    }
    if (prev.dig && !cur.dig) { if (prev.dig.vent && !(cur.out > 0)) { input.yaw = Math.atan2(-prev.dig.face[0], -prev.dig.face[1]); input.pitch = 0; } closeMap(); prev = cur; } // up again, somewhere else
    if (wasOut && !(cur.out > 0)) { input.yaw = session.sim.level.spawnYaw || 0; input.pitch = 0; prev = cur; } // back at the elevator
    if (cur.hide !== wasHid) {
      const l = session.sim.level.lockers[cur.hide], { position: p, rotation: a } = camera;
      if (!(cur.out > 0)) glide = { x: p.x, y: p.y, z: p.z, yaw: a.y, pitch: a.x, time: 0, long: l ? GLIDE.in : GLIDE.out, into: !!l };
      input.limit = l || null; if (l) { input.yaw = facing(l); input.pitch = 0; }
      prev = cur;
      wasHid = cur.hide;
    }
    if (cur.health < health - 1) { // (online it changes between steps, so compare with the last one we saw)
      const by = session.monsters.filter((m) => !m.ghost && Math.hypot(m.x - cur.x, m.z - cur.z) < 3.5).sort((a, b) => Math.hypot(a.x - cur.x, a.z - cur.z) - Math.hypot(b.x - cur.x, b.z - cur.z))[0];
      if (by) face = { id: by.id, time: 0, long: cur.out > 0 ? 1.4 : 0.7 };
    }
    health = cur.health;
    wasOut = cur.out > 0;
    perf.addSim(performance.now() - t0);
  }

  // The camera, once CameraFeel has put it at your eyes: lockers, rides, being hit, stations.
  function moveCamera(dt, alpha) {
    const { sim } = session, { position: p, rotation: a } = camera, hidden = cur.hide >= 0, l = hidden && sim.level.lockers[cur.hide];
    // In a locker your eye is right at the slats, not behind the door panel.
    if (l) { p.x += l.face[0] * 0.42; p.z += l.face[1] * 0.42; }
    if (glide && (glide.time += dt) < glide.long) {
      const t = glide.time / glide.long, go = smooth(clamp01(glide.into ? t / 0.7 : t)), look = smooth(clamp01(glide.into ? (t - 0.35) / 0.65 : t)); // step in, then turn round
      p.set(glide.x + (p.x - glide.x) * go, glide.y + (p.y - glide.y) * go - Math.sin(t * Math.PI) * 0.09, glide.z + (p.z - glide.z) * go);
      a.y = turn(glide.yaw, a.y, look); a.x = glide.pitch + (a.x - glide.pitch) * look; a.z += Math.sin(t * Math.PI) * (glide.into ? 0.1 : -0.05);
    } else glide = null;

    // Down through the floor with the drill, in the dark, and out again.
    if (cur.dig && !cur.dig.vent) p.y -= smooth(clamp01(cur.dig.time / 0.4)) * 1.75;
    soil = cur.dig ? clamp01((cur.dig.time - 0.2) / 0.22) : Math.max(0, soil - dt * 5); if (cur.dig) under.vent = !!cur.dig.vent; under.style.opacity = soil; under.hidden = !soil; duct.update(dt, cur.dig, under.vent ? soil : 0);
    a.x += place.hands.heave * 0.1; a.x += place.hands.jolt; a.z += place.hands.jolt * 0.25 * Math.sin(time * 40);
    const look = cur.aimed ? GUNS[cur.arm]?.zoom || AIM.zoom : 1;
    zoom += (look - zoom) * (1 - Math.exp(-(look > zoom ? 15 : 22) * dt)); if (Math.abs(zoom - look) < 0.003) zoom = look;
    input.zoom = zoom; if (zoom !== 1) { camera.fov = Math.atan(Math.tan(camera.fov * Math.PI / 360) / zoom) * 360 / Math.PI; camera.updateProjectionMatrix(); }

    const { ride, lift } = place;
    if (ride) { ride.update(dt); p.x += ride.kick.x; p.y += ride.kick.y; a.z += ride.kick.roll; a.x += ride.kick.pitch; }
    if (lift) {
      lift.update(dt, session.view);
      const inside = cur.z > place.level.lift.z0 - 0.5 && cur.z < place.level.lift.z1 + 0.5 && Math.abs(cur.x - place.level.lift.lever[0]) < 3;
      if (inside && lift.shake) { const k = lift.shake * 0.008; p.y += Math.sin(time * 47) * k; a.z += Math.sin(time * 31) * k * 0.4; a.x += Math.sin(time * 39) * k * 0.3; }
    }

    // Something is coming in through the door.
    const arm = hidden && list.some((m) => m.state === 'reach' && Math.hypot(m.x - l.pos[0], m.z - l.pos[2]) < 2.2);
    grabbed = arm ? (grabbed < 0 ? 0 : grabbed + dt) : -1;
    if (arm) { const k = Math.min(1, grabbed / 2) * 0.012; p.x += (Math.random() - 0.5) * k; p.y += (Math.random() - 0.5) * k; a.z += (Math.random() - 0.5) * k; }

    // Hit: for a moment you can't look anywhere else.
    const m = face && list.find((x) => x.id === face.id);
    if (m && (face.time += dt) < face.long) {
      const k = Math.sin(clamp01(face.time / face.long) ** 0.6 * Math.PI) * 0.92, d = Math.hypot(m.x - p.x, m.z - p.z), at = place.monsters.face(m.id, spot), high = at ? at.y : m.y + 1.75, far = at ? Math.hypot(at.x - p.x, at.z - p.z) : d;
      a.y = turn(a.y, Math.atan2(-(m.x - p.x), -(m.z - p.z)), k); a.x += (Math.atan2(high - p.y, Math.max(0.4, far)) - a.x) * k;
      a.z += (Math.random() - 0.5) * 0.09 * k; p.y += (Math.random() - 0.5) * 0.03 * k;
      camera.fov -= (20 + (face.close || 0)) * k; camera.updateProjectionMatrix();
    } else face = null;

    const v = stations.view;
    if (v) { const k = near ? 1 - Math.exp(-6 * dt) : 1; for (let i = 0; i < 3; i++) over.pos.setComponent(i, over.pos.getComponent(i) + (v[0][i] - over.pos.getComponent(i)) * k); over.yaw += (v[1] - over.yaw) * k; over.pitch += (v[2] - over.pitch) * k; over.fov += (v[3] - over.fov) * k; } // from one to the next it glides
    near = clamp01(near + (v ? dt : -dt) / (v ? 0.5 : 0.32));
    if (near) { const k = smooth(near); p.lerp(over.pos, k); a.y = turn(a.y, over.yaw, k); a.x += (over.pitch - a.x) * k; a.z *= 1 - k; camera.fov += (over.fov - camera.fov) * k; camera.updateProjectionMatrix(); }
    selfie.apply(dt, camera, sim, spot.set(prev.x + (cur.x - prev.x) * alpha, prev.y + (cur.y - prev.y) * alpha, prev.z + (cur.z - prev.z) * alpha), input);
    ears.position.copy(p); ears.rotation.copy(a);
    if (desk.on !== seated) { seated = desk.on; lens(); resize(); renderer.toneMappingExposure = 1; }
    const eye = seated && sim.level.eyes.cams[cur.ride?.cam]; place.gear?.eyes(!!eye);
    if (eye) { p.set(...eye.pos); a.set(Math.asin(eye.to[1]), Math.atan2(-eye.to[0], -eye.to[2]), 0); camera.fov = 72; camera.updateProjectionMatrix(); }
    film?.cam?.(camera, dt);
    camera.updateMatrixWorld();
  }

  // Blows and blasts are felt through the floor, less the further off they are.
  const quake = (x, z, much, reach) => { const d = Math.hypot(x - cur.x, z - cur.z); if (d < reach) feel.shake(much * (1 - d / reach) ** 1.3); };
  function felt([what, kind, x, y, z, e5], hands) {
    if (what === 'thump') { const horn = kind === 'horn', d = Math.hypot(x - cur.x, z - cur.z); if (cur.arm === kind && d < 3.2) { hands.struck(kind); feel.nod.v -= horn ? 1.7 : 0.5; feel.shake(horn ? 1 : 0.4, horn ? 90 : 25); } else quake(x, z, horn ? 1 : 0.2, horn ? 22 : 5); }
    else if (what === 'boom') quake(x, z, 0.95, 16); else if (what === 'mineBang') { const d = Math.hypot(x - cur.x, z - cur.z); quake(x, z, 1.25, 32); if (d < 9) { feel.nod.v += 1.6 * (1 - d / 9); feel.punch.v += 130 * (1 - d / 9); if (d < 4.5) hands.falter(0.7); } } else if (what === 'mineClick') { if (e5 === me) hands.press(); } else if (what === 'foamRip') quake(x, z, 0.12, 5); else if (what === 'slam') quake(x, z, 0.7, 14); else if (what === 'nail') quake(y, z, 0.3, 12); else if (what === 'land') quake(x, z, 0.35, 9); else if (what === 'dig' || what === 'rise') quake(x, z, 0.4, 9);
  }

  function render(alpha, dt) {
    time += dt;
    if (loading) return; // behind the loading screen
    if (moved && !fading) { // to black first, build once nothing can be seen
      fading = FADE; stations.close(); input.still = true; hud.cover(true);
    }
    if (moved) {
      if ((fading -= dt) > 0) return;
      moved = false; arrive(); return;
    } else if (fading && !(fading = Math.max(0, fading - dt))) input.still = !!stations.kind;
    session.refresh();
    const { sim, view, shift } = session;
    if (session.jump) { // corrected between steps
      const j = session.jump;
      prev = { ...prev, x: prev.x + j.x, y: prev.y + j.y, z: prev.z + j.z };
      cur = sim.playerState(me);
      session.jump = null;
    }
    const fade = Math.exp(-11 * dt);
    shift.x *= fade; shift.y *= fade; shift.z *= fade;
    // Position is blended between the last two steps; looking is never delayed.
    const speed = Math.hypot(cur.vx, cur.vz), hidden = cur.hide >= 0, out = cur.out > 0, { hands } = place;
    const all = session.monsters.map((m) => between(m, `m${m.id}`, alpha)); for (const m of all) if (m.volts) { m.x += (Math.random() - 0.5) * 0.045; m.z += (Math.random() - 0.5) * 0.045; m.yaw += (Math.random() - 0.5) * 0.22; } list = all.filter((m) => m.y > -10 && !m.ghost); // not the one who is still inside a television, nor a glimpse: that is only drawn
    const news = session.news();
    const items = view.items.map((i) => (i.slot < 0 ? between(i, i.id, alpha) : i)), cart = view.cart && between(view.cart, 'cart', alpha);
    const still = cur.ride ? { ...cur, vx: 0, vy: 0, vz: 0 } : cur; // carried along, not walking
    feel.update(still, input.yaw, dt);
    feel.apply(
      camera,
      prev.x + (cur.x - prev.x) * alpha + shift.x,
      prev.y + (cur.y - prev.y) * alpha + shift.y,
      prev.z + (cur.z - prev.z) * alpha + shift.z,
      input.yaw, input.pitch,
    );
    moveCamera(dt, alpha);
    wheel.update(input.active ? input.wheel : (input.wheel = null), career.all.wheel); if (input.wheel?.pick) sfx.cue(songOf(input.wheel.pick)); sfx.stock(career.all.wheel);
    const won = career.watch(view.last); if (won.length) say(`New emote${won.length > 1 ? 's' : ''}: ${won.map((e) => e.name).join(', ')}. ${won.every((e) => career.all.wheel.includes(e.id)) ? (document.body.classList.contains('mobile') ? 'It is on your wheel.' : 'Hold B.') : 'Put it on your wheel at the locker.'}`); document.body.classList.toggle('posing', selfie.k > 0);
    stations.update(view, me, camera);
    unlocks.look(view.crew[me] ? view : null); if (earned && !fading && !loading) { say(earned); sfx.play('ding', { gain: 0.5 }); earned = ''; }

    if (film?.cast) place.crew ||= createCrew(place.scene, { ...preset, shadows: false }); // (more lamps with shadows than the chip has room for)
    const others = film?.cast || session.others(), mine = view.crew[me]?.outfit, ownCart = cart?.by === me ? cart : null, near_ = (o) => Math.hypot(o.state.x - cur.x, o.state.z - cur.z);
    const mate = cur.carrying && others.filter((o) => o.state.carried).sort((a, b) => near_(a) - near_(b))[0]?.state;
    const held = items.find((i) => i.by === me) || (mate && { x: mate.x, y: mate.y + MATE.middle, z: mate.z });
    if (mine) {
      hands.dress(mine.color);
      const now = JSON.stringify(mine);
      if (now !== outfit) { outfit = now; onOutfit(mine); }
    }
    const scoped = zoom > 1 + 0.6 * ((GUNS[cur.arm]?.zoom || 99) - 1);
    hands.hide((film && !film.hands) || seated || selfie.k > 0 || hidden || out || near > 0.05 || !!glide || scoped || soil > 0.7);
    if (hands.on !== (film?.lamp !== false && !hidden && (!out || !!face) && near < 0.5)) hands.toggle(); // a station has its own lamp
    // How far to what you look at: walls, or somebody pale standing in the beam.
    let ahead = sim.lookDistance(me, 10);
    const wall = ahead, fx = -Math.sin(input.yaw), fz = -Math.cos(input.yaw), someone = (x, z) => {
      const dx = x - cur.x, dz = z - cur.z, d = Math.hypot(dx, dz);
      if (d < ahead && (dx * fx + dz * fz) / d > 0.93) ahead = Math.max(0.4, d * 0.62);
    };
    for (const m of list) someone(m.x, m.z);
    for (const o of others) someone(o.state.x, o.state.z);
    if (selfie.k) ahead = Math.max(0.4, selfie.far * 0.7);
    hands.update(dt, camera, feel, { ahead, lens: seated, s: Object.assign(cur, { shoved: !!view.cart?.roll }), wall, held, cart: ownCart, lob: Math.min(place.traps.lob(me), place.mines.lob(me)), laid: view.laid.filter((o) => o.by === me).length, paint: place.paint, arm: view.crew[me]?.bag?.[input.slot] || null, full: cur.battery / (JOB.battery * (1 + 0.5 * view.up.battery)), work: cur.dig ? (cur.dig.vent ? 0 : 1) : input.cursor && !seated ? 0.25 : 0 });
    for (const o of others) { o.state.masked = o.state.masked && !o.state.hidden; if (o.state.dig || o.state.masked) o.state.hidden = true; }
    // One song at a time: that of the nearest dancer, and everybody with the same dance is in step with it.
    // What is playing gets three metres' start, or two people side by side would fight over it. Your locker comes first.
    const shown = place.hq?.emote, stars = (shown ? [{ state: { emote: shown }, d: 0 }] : [{ state: cur }, ...others].map((o) => ({ state: o.state, d: near_(o) - (songOf(o.state.emote) === playing ? 3 : 0) }))).filter((o) => songOf(o.state.emote)).sort((a, b) => a.d - b.d);
    const star = stars[0]?.state, tune = star ? songOf(star.emote) : null; dancing = tune && tune === playing ? dancing + dt : 0; playing = tune;
    const beat = tune && { id: tune, at: (sfx.dance(shown ? null : [star.x, star.y + 1, star.z], tune) ?? dancing) / beatOf(tune) };
    place.double.update(dt, { ...cur, x: prev.x + (cur.x - prev.x) * alpha, y: prev.y + (cur.y - prev.y) * alpha, z: prev.z + (cur.z - prev.z) * alpha, arm: view.crew[me]?.bag?.[input.slot] || null }, beat);
    place.crew?.update(dt, others, camera, (s, max) => sim.reach(s, max), items, list, { x: cur.x, y: cur.y, z: cur.z, carried: cur.carried }, beat);
    const throwing = (id) => { // out of your left hand, or theirs
      const man = place.crew?.men.get(id);
      return man ? spot.copy(man.root.position).setY(man.root.position.y + 0.8) : spot.set(-0.24, -0.2, -0.6).applyQuaternion(camera.quaternion).add(camera.position);
    };
    place.traps.update(dt, view.traps, throwing, hands.bounce); place.mines.update(dt, view.laid, throwing); place.foam.update(dt, view.foam, list);
    // A friend behind the mask looks like one of them to you too.
    const guise = others.some((o) => o.state.masked) && list[0]?.kind, seenAs = guise ? [...all, ...others.filter((o) => o.state.masked).map(({ id, state: o }) => ({ id: `mask${id}`, kind: guise, x: o.x, y: o.y, z: o.z, yaw: o.yaw, state: 'roam', strength: 1, speed: Math.hypot(o.vx, o.vz) }))] : all;
    place.monsters.update(dt, seenAs, (id) => place.traps.pull(id), camera.position);
    for (const i of items) if (i.aboard !== undefined && place.gear) { const to = place.gear.aboard(i.aboard); if (to) [i.x, i.y, i.z] = to; }
    for (const e of news) {
      if (e[0] === 'say' || e[0] === 'roar') continue; // only to hear (foley.js)
      if (e[0] === 'gear') { if (e[1] === 'breaker') place.blaze?.(BREAKER.on); if (e[1] === 'glass') place.shots.spray(e[2], 1.1, e[4], 'glass'); if (e[1] === 'burn') { place.shots.spray(e[2], -0.4, e[4], 'burn'); quake(e[2], e[4], 0.5, 12); } if (e[1] === 'bell') quake(e[2], e[4], 0.25, 9); continue; }
      const [what, id, kind] = e, own = id === me, man = !own && place.crew?.men.get(id);
      if (what === 'trick') { // they are only playing (shared/sim/toy.js)
        if (kind === 'dark') { place.dark?.(...e[6]); if (e[6][2]) continue; const r = sim.level.rooms?.find((o) => o.id === e[6][0]); if (r && cur.x > r.x && cur.x < r.x + r.w && cur.z > r.z && cur.z < r.z + r.d) hands.falter(1.5); } // your own lamp too
        if (kind === 'boo' && own) { face = { id: e[6], time: 0, long: 0.95, close: 14 }; scare = 1.4; }
        if (own && kind === 'prints') place.omens?.prints(e.slice(3, 6), e[6]);
        if (own && (kind === 'game' || kind === 'set')) place.screens?.wake(...e[6]);
        continue;
      }
      if (what === 'shot') { if (own) { hands.fired(kind); feel.shake(...(BANG[kind] || [0.1, 0])); } else quake(e[4].x, e[4].z, (BANG[kind]?.[0] || 0) * 0.6, 7); place.shots.fire(kind, e[3], e[4], e[5], own ? (hands.hidden ? null : hands.muzzle) : man?.tip, own, sim, e[6]); } else if (what === 'swing') { if (own) hands.fired(kind); else man?.swing(); } else if (what !== 'mask') { place.shots.event(e, list); felt(e, hands); }
    }
    place.shots.update(dt, place.hq ? [...list, ...place.hq.standing(view)] : list, hands.bounce);
    place.secret?.update(dt, view, seen);
    blackout(view.desk);
    place.gear?.update(dt, { sim, view, me, cur, others, alpha, yaw: input.yaw, seen, news });
    if ((input.cursor && cur.ride?.kind !== 'desk') || (cur.dig && !cur.dig.vent)) map.update(dt, sim, input.cursor, { you: { x: cur.x, z: cur.z, yaw: input.yaw }, others: others.map((o) => o.state), dig: cur.dig, busy: cur.rest });
    place.goods.update(dt, items, cart);
    place.cart.update(dt, cart);
    place.grab?.update(grabbed);
    place.hq?.update(dt, view, me, camera, beat, seen);
    seen = place.update(dt, camera, list); unseen(seen); place.screens?.update(dt, seen || new Set(), all); place.omens?.update(dt);

    const fear = foley.update(dt, { sim, view, me, cur: still, feel, camera: ears, yaw: ears.rotation.y, gear: place.gear, monsters: all.filter((m) => m.y > -10), inside: all.find((m) => m.state === 'tune' && !m.ghost), others, cartSpeed: Math.abs(place.cart.speed || 0), cartAt: cart, liftScene: place.lift, ride: place.ride, arm: view.crew[me]?.bag?.[input.slot], calm: view.site && !view.site.awake, traps: place.traps, items, ground: place.ground, news, shots: place.shots });
    if (foley.unease.shake > 0.02) feel.shake(foley.unease.shake * dt * 2.2);
    const hunted = list.some((m) => ['hunt', 'notice', 'reach', 'windup', 'charge', 'emerge'].includes(m.state));
    scare += (Math.max(fear * (hunted ? 1 : 0.4), grabbed >= 0 ? 1 : 0) - scare) * (1 - Math.exp(-5 * dt));
    target = findTarget(sim, view, list, me, others.map((o) => ({ id: o.id, name: o.name, x: o.state.x, y: o.state.y, z: o.state.z, free: !['hidden', 'down', 'pushing', 'carried', 'carrying'].some((k) => o.state[k]) && o.state.mode !== 'climb' })));
    if (cur.ride?.kind === 'desk') target = null;
    self.update(dt, cur, { holding: !!held, scared: list.some((m) => !['trapped', 'boo', 'creep'].includes(m.state) && Math.hypot(m.x - cur.x, m.z - cur.z) < 9), gain: hud.money }, faces);
    hud.update(dt, { view, me, cur, target, mate: cur.carrying ? others.filter((o) => o.state.carried).sort((a, b) => near_(a) - near_(b))[0]?.name : '', crew: session.crew, level: sim.level, off: !!stations.kind, reach: grabbed >= 0, door: !target && rayLeaves(sim.leaves, eyeOf(sim.players.get(me)), gazeOf(sim.players.get(me)), 1.7) < 1.7, camera, slot: input.slot, scope: scoped, hits: place.shots.hits, map: !!input.cursor || !!cur.dig || seated });
    if (seated) desk.update(dt, { sim, view, cur, me, monsters: all, others: others.map((o) => o.state), hurt: hud.hurt, note: noteLine.hidden ? '' : noteLine.textContent });
    touch?.update(dt, { cur, target, view, me, held: !!(held || cur.carrying), watch: cur.ride?.kind === 'desk', snow: cur.snow > 0 });

    const l = hidden && !glide && sim.level.lockers[cur.hide]; gaps.update(dt, l ? l.gap || 'slats' : null, l ? Math.atan2(Math.sin(input.yaw - facing(l)), Math.cos(input.yaw - facing(l))) : 0, input.pitch, grabbed >= 0);

    // In a locker your eyes get used to the dark, so you can watch what is out there.
    renderer.toneMappingExposure += ((seated ? SCREEN : (grabbed >= 0 ? 3 : hidden && !glide ? 32 : film?.exposure || 1)) - renderer.toneMappingExposure) * (1 - Math.exp(-(hidden && grabbed < 0 ? 2.5 : 8) * dt)); if (seated) renderer.toneMappingExposure = SCREEN;
    renderer.info.reset();
    const undo = fresh && place.shots.warm(camera); if (fresh) hands.warm(); // the first picture of a place is still behind black
    if (!seated) post.render(place.scene, camera, time, Math.max(scare, hud.hurt, out ? 0.8 : 0)); else if (desk.picture(dt, view)) post.render(place.scene, camera, time, 0); // a camera's picture comes slowly, and not at all when it is broken
    if (fresh) { fresh = false; undo(); }
    if (!seated) adaptive.frame(dt);
    perf.frame(dt, renderer,
      `pos     ${cur.x.toFixed(1)} ${cur.y.toFixed(2)} ${cur.z.toFixed(1)}\n` +
      `speed   ${speed.toFixed(1)} m/s  ${cur.crouched && cur.mode === 'walk' ? 'crouch' : cur.mode} ${cur.grounded ? 'ground' : 'air'}\n` +
      `level   ${place.level.id}${seen ? `  rooms drawn ${seen.size}` : ''}\n` +
      `mood    ${foley.unease.info.mood} ${foley.unease.info.pressure}%  ${foley.unease.info.last}\n` +
      `gfx     ${settings.all.quality}  size ${Math.round(adaptive.size * 100)}%` +
      (session.code ? `\ncrew    ${session.code}  corrections ${session.corrections.count}, worst ${(session.corrections.worst * 100).toFixed(0)} cm` : ''));
  }
  startLoop({ step, render });

  if (config.test) {
    window.__game = {
      get level() { return session.sim.level; }, get scene() { return place.scene; }, get crew() { return place.crew; }, get feel() { return feel; }, get target() { return target; }, desk, selfie, film, get busy() { return moved || loading || fading > 0; }, get station() { return stations.kind; }, get place() { return place; }, sfx, input, map, stations,
      session, camera, settings, self, state: () => session.sim.playerState(me), look: (y, p) => input.look(y, p), fps: () => perf.fps,
      doors: () => session.sim.leaves.map((l) => l.angle), draws: () => renderer.info.render.calls, memory: () => ({ ...renderer.info.memory }), rooms: () => seen?.size, view: () => session.view, monsters: () => session.monsters,
      // Draws this view n times and waits for the graphics chip to finish. Milliseconds per frame.
      measure(n) {
        const gl = renderer.getContext(), px = new Uint8Array(4), wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), { scene } = place;
        place.update(0.016, camera); post.render(scene, camera, time); wait();
        const t = performance.now();
        for (let i = 0; i < n; i++) { place.update(0.016, camera); post.render(scene, camera, time); }
        wait();
        return (performance.now() - t) / n;
      },
      // How many pixels differ between drawing only the rooms in view and drawing them all.
      hiddenRoomErrors() {
        const gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, { scene } = place;
        const take = () => { const px = new Uint8Array(w * h * 4); post.render(scene, camera, 1); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; };
        place.update(1, camera); place.update(0, camera);
        const a = take(), groups = scene.children.filter((o) => o.userData.room !== undefined && !o.visible);
        for (const o of groups) o.visible = true;
        const b = take();
        let off = 0;
        for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 12) off++;
        return { off, hidden: groups.length };
      },
      teleport(x, y, z) { const p = session.sim.players.get(me); Object.assign(p.pos, { x, y, z }); p.vel.x = p.vel.y = p.vel.z = 0; },
    };
  }
  return { get station() { return stations.kind; } };
}
