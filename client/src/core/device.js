// What you are playing on: a computer (keys and a mouse) or a phone or tablet (your thumbs).
// Asked before anything else (ui/ask.js, boot.js); everything that differs between the two asks here.
import { config } from './config.js';

const KEY = 'paremoval.play', GO = 'paremoval.go', KINDS = ['mobile', 'computer'];
const read = (store, key) => { try { return store.getItem(key); } catch { return null; } };
const valid = (v) => (KINDS.includes(v) ? v : null);
let kind = null;

export const device = {
  get mobile() { return kind === 'mobile'; }, // a page that never asked is a computer: the tools
  // What the browser says about itself. An iPad calls itself a Mac, but no Mac has a touch screen.
  get guess() { return (navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform || '')) ? 'mobile' : 'computer'; },
  get last() { return valid(read(localStorage, KEY)); }, // what was picked the last time
  // Known without asking: from the address, a test, or a page that only started itself again.
  known() {
    const again = read(sessionStorage, GO); try { sessionStorage.removeItem(GO); } catch { /* then it asks */ }
    return valid(config.play) || (config.test ? 'computer' : again ? device.last : null);
  },
  choose(k) {
    kind = k; document.body.classList.toggle('mobile', k === 'mobile');
    if (!config.play && !config.test) try { localStorage.setItem(KEY, k); } catch { /* asked again next time */ }
  },
  // Start the page again without asking. as: the other kind. search: keep something in the address.
  restart({ as = null, search = '' } = {}) {
    try { if (as) localStorage.setItem(KEY, as); sessionStorage.setItem(GO, '1'); } catch { /* it asks */ }
    const to = new URLSearchParams(search); if (!as && config.play) to.set('play', config.play); if (config.muted) to.set('mute', '');
    location.href = location.pathname + (`${to}` ? `?${to}` : ''); if (location.hash) location.reload();
  },
};
