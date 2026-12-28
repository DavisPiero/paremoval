// PAREMOVAL client start-up: the front menu, then a session (alone or with a crew),
// then the game.
import { config } from './core/config.js';
import { device } from './core/device.js';
import { goFull, stayAwake, watchPicture } from './core/phone.js';
import { startGame } from './game.js';
import { settings } from './core/settings.js';
import { getSound } from './core/sound.js';
import { Input } from './input/input.js';
import { createTouch } from './input/touch.js';
import { soloSession } from './net/solo-session.js';
import { createMenu } from './ui/menu.js';
import { loadPhysics } from '../../shared/sim/physics.js';
import { frame } from './core/frame.js';

// The theme plays on the menu, as soon as the browser allows any sound (the first click or key).
const sound = getSound(config.muted);
settings.watch((s) => { frame.set(!!s.mods.tape); sound.volume = s.volume / 100; sound.musicVolume = s.music / 100; });
sound.music(1);

const canvas = document.getElementById('view');
const input = new Input(canvas, { requireLock: !config.test });
// A phone has no mouse to catch: there you are playing until you pause.
const touch = device.mobile ? createTouch(input, { onPause: pause }) : null;
if (touch) { settings.watch((s) => touch.set(s)); canvas.requestPointerLock = () => {}; document.exitPointerLock ||= () => {}; }
// Signs in the world are painted with these, so they must be here first.
const fonts = Promise.all(['700 20px "Barlow Condensed"', '20px VT323', '20px "Jersey 10"'].map((f) => document.fonts.load(f))).catch(() => {});
const physics = loadPhysics(); // starts now, so it is ready by the time you have chosen
physics.catch(() => {});

// Browsers refuse the mouse for a second after Esc: then the screen simply stays.
function lock() {
  if (touch) { goFull(); return resume(); }
  if (!canvas.requestPointerLock) return menu.toast('This device cannot hold a mouse. Pick Phone or tablet in the settings.');
  try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* same */ }
}
function resume() { input.engaged = true; menu.hide(); stayAwake(true); guard(); }
function guard() { if (history.state?.playing !== 2) { history.replaceState({ playing: 1 }, ''); history.pushState({ playing: 2 }, ''); } }
function pause() { if (!game || !input.engaged) return; input.engaged = false; touch.release(); menu.show(); stayAwake(false); }

const menu = createMenu({
  hasServer: !!config.serverUrl,
  scene: !config.test,
  join: config.join,
  onLock: lock,
  async solo({ outfit }) {
    const start = config.start(config.seed);
    await fonts;
    play(soloSession(await physics, { seed: config.seed, start, outfit, keep: start.kind === 'hq' && !config.test, quick: config.test && !config.slow, horror: config.horror, mood: config.mood }));
  },
  async crew({ name, outfit, code }) {
    // The networking code is only downloaded by people who play online.
    const { connect } = await import('./net/net-session.js');
    const open = await connect(config.serverUrl, { name, outfit, code, seed: config.seedAsked ? config.seed : undefined, site: config.site, lag: config.lag }, menu.say);
    await fonts;
    const session = open(await physics);
    session.onCrew = menu.crew;
    session.onLink = menu.link;
    menu.crew(session.crew, session.crew);
    play(session);
  },
});

let game = null;
function play(session) {
  if (game) return;
  game = startGame(session, input, canvas, { touch, onOutfit: menu.keepOutfit, onPlace: menu.place, say: menu.toast, onUnlocked: () => menu.show() });
  menu.about(() => ({ money: session.view.money, day: session.view.day, working: session.view.stage.kind === 'site' }));
  menu.playing(session.code); watchPicture(canvas, () => session.code);
  if (touch) return resume();
  if (config.test) return menu.hide();
  menu.show(true);
  lock(); // straight in, if the browser still counts your click
}

// Pointer lock: click to play, Esc to get the mouse back.
// A station at headquarters needs the mouse too, so there the menu stays away.
// There is no pause: with a crew the world keeps going, so it does alone too.
document.addEventListener('pointerlockchange', () => { if (game && !game.station) (input.locked ? menu.hide() : menu.show()); });
document.addEventListener('pointerlockerror', () => { if (game && !game.station && document.getElementById('pause').hidden) menu.show(); });

// The back button (or a thumb that starts at the edge) pauses first. Leaving takes a second one.
if (touch) {
  addEventListener('popstate', () => { if (!input.engaged) return; if (game?.station) guard(); else pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && !game?.station) pause(); });
}

if (config.test && !config.join && !config.host) menu.start('solo');
else if (config.test) menu.start(config.join ? 'join' : 'host');
