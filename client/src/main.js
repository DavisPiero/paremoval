// PAREMOVAL client start-up: the front menu, then a session (alone or with a crew),
// then the game.
import { config } from './core/config.js';
import { startGame } from './game.js';
import { settings } from './core/settings.js';
import { getSound } from './core/sound.js';
import { Input } from './input/input.js';
import { soloSession } from './net/solo-session.js';
import { createMenu } from './ui/menu.js';
import { loadPhysics } from '../../shared/sim/physics.js';

// The theme plays on the menu, as soon as the browser allows any sound (the first click or key).
const sound = getSound(config.muted);
settings.watch((s) => { sound.volume = s.volume / 100; sound.musicVolume = s.music / 100; });
sound.music(0.8);

const canvas = document.getElementById('view');
const input = new Input(canvas, { requireLock: !config.test });
// Signs in the world are painted with these, so they must be here first.
const fonts = Promise.all(['700 20px "Barlow Condensed"', '20px VT323', '20px "Jersey 10"'].map((f) => document.fonts.load(f))).catch(() => {});
const physics = loadPhysics(); // starts now, so it is ready by the time you have chosen
physics.catch(() => {});

// Browsers refuse the mouse for a second after Esc: then the screen simply stays.
function lock() { try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* same */ } }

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
  game = startGame(session, input, canvas, { onOutfit: menu.keepOutfit, onPlace: menu.place, say: menu.toast, onUnlocked: () => menu.show() });
  menu.about(() => ({ money: session.view.money, day: session.view.day, working: session.view.stage.kind === 'site' }));
  menu.playing(session.code);
  if (config.test) return menu.hide();
  menu.show(true);
  lock(); // straight in, if the browser still counts your click
}

// Pointer lock: click to play, Esc to get the mouse back.
// A station at headquarters needs the mouse too, so there the menu stays away.
// There is no pause: with a crew the world keeps going, so it does alone too.
document.addEventListener('pointerlockchange', () => { if (game && !game.station) (input.locked ? menu.hide() : menu.show()); });
document.addEventListener('pointerlockerror', () => { if (game && !game.station && document.getElementById('pause').hidden) menu.show(); });

if (config.test && !config.join && !config.host) menu.start('solo');
else if (config.test) menu.start(config.join ? 'join' : 'host');
