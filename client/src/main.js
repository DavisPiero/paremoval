// PAREMOVAL client start-up: the front menu, then a session (alone or with a crew),
// then the game.
import { config } from './core/config.js';
import { startGame } from './game.js';
import { Input } from './input/input.js';
import { soloSession } from './net/solo-session.js';
import { createMenu } from './ui/menu.js';
import { loadPhysics } from '../../shared/sim/physics.js';
import { generateLevel } from '../../shared/levels/generate.js';
import { TEST_YARD } from '../../shared/levels/test-yard.js';

const canvas = document.getElementById('view');
const input = new Input(canvas, { requireLock: !config.test });
const physics = loadPhysics(); // starts now, so it is ready by the time you have chosen
physics.catch(() => {});

const menu = createMenu({
  hasServer: !!config.serverUrl,
  join: config.join,
  onLock: () => canvas.requestPointerLock(),
  async solo() {
    const level = config.level === 'yard' ? TEST_YARD : generateLevel(config.seed);
    play(soloSession(await physics, level), config.level === 'yard' ? 'Test yard' : `Building no. ${config.seed}`);
  },
  async crew({ name, color, code }) {
    // The networking code is only downloaded by people who play online.
    const { connect } = await import('./net/net-session.js');
    const open = await connect(config.serverUrl, { name, color, code, seed: config.seedAsked ? config.seed : undefined, lag: config.lag }, menu.say);
    const session = open(await physics);
    session.onCrew = menu.crew;
    session.onLink = menu.link;
    menu.crew(session.crew, session.crew);
    play(session, `Building no. ${session.sim.level.seed}`);
  },
});

let playing = false;
function play(session, title) {
  if (playing) return;
  playing = true;
  startGame(session, input, canvas);
  menu.playing(title, session.code);
  if (config.test) menu.hide();
}

// Pointer lock: click to play, Esc to get the mouse back.
// There is no pause: with a crew the world keeps going, so it does alone too.
document.addEventListener('pointerlockchange', () => { if (playing) (input.locked ? menu.hide : menu.show)(); });

if (config.test && !config.join && !config.host) menu.start('solo');
else if (config.test) menu.start(config.join ? 'join' : 'host');
