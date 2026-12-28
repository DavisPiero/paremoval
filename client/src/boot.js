// Starts everything. Small on purpose: it asks what you play on (once), and only then gets the game.
import { config } from './core/config.js';
import { device } from './core/device.js';
import { goFull, phonePage } from './core/phone.js';
import { ask } from './ui/ask.js';

const root = document.getElementById('ask');
const known = device.known(); device.choose(known || await ask());
if (device.mobile) phonePage();
if (device.mobile && known) addEventListener('click', goFull, { once: true }); // nobody tapped yet: the first tap fills the screen
// The menu is on the page before its buttons work: until then it takes no clicks.
const menu = document.getElementById('menu'); menu.inert = true;
try { await import('./main.js'); menu.inert = false; root.remove(); } catch (e) {
  console.error(e); root.hidden = false; root.querySelector('p').textContent = 'The game did not come through. Check your connection, then try again.';
  const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Try again'; b.onclick = () => device.restart({ search: location.search }); root.querySelector('div').replaceChildren(b);
}
if (config.test) document.body.dataset.play = device.mobile ? 'mobile' : 'computer';
