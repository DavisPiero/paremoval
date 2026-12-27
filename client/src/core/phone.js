// The page itself on a phone or tablet: the whole screen, sideways, awake, and none of the things a browser
// does with fingers (zoom, scroll, select, reload, go back). iPhones refuse the first two: there the
// home screen icon does it (public/manifest.webmanifest), and everything works without.
import { device } from './device.js';

// Only counts as an answer to a tap.
export function goFull() {
  const page = document.documentElement, side = () => screen.orientation?.lock?.('landscape').catch(() => {});
  if (document.fullscreenElement || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) { side(); return; }
  try { (page.requestFullscreen?.({ navigationUI: 'hide' }) ?? page.webkitRequestFullscreen?.())?.then?.(side, () => {}); } catch { /* stays as it is */ }
}

let lamp = null, wanted = false;
export async function stayAwake(on) {
  wanted = on;
  if (!on) { lamp?.release().catch(() => {}); lamp = null; return; }
  if (lamp || !navigator.wakeLock || document.hidden) return;
  try { lamp = await navigator.wakeLock.request('screen'); lamp.addEventListener('release', () => { lamp = null; }); } catch { lamp = null; } // low battery: it says no
}

export function phonePage() {
  const no = (e) => e.preventDefault();
  for (const e of ['gesturestart', 'gesturechange', 'contextmenu', 'dragstart']) document.addEventListener(e, no, { passive: false });
  document.addEventListener('dblclick', no);
  // Two fingers zoom, and one drags the page, unless it is on something that scrolls or slides.
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || !e.target.closest?.('.page, .grid, .rail, .scrolls, input')) e.preventDefault(); }, { passive: false });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && wanted) stayAwake(true); });
  // The keyboard takes half the screen: what you type into goes to the top, alone.
  for (const id of ['code', 'name']) {
    const field = document.getElementById(id);
    field.addEventListener('focus', () => { document.body.dataset.typing = id; });
    field.addEventListener('blur', () => { delete document.body.dataset.typing; scrollTo(0, 0); });
    field.addEventListener('keydown', (e) => { if (e.key === 'Enter') setTimeout(() => field.blur()); });
  }
}

// Phones take the graphics away when they run short of memory, or when you were gone for long.
export function watchPicture(canvas, code = () => null) {
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault(); if (document.getElementById('lost')) return;
    const card = document.createElement('section'), join = code(); card.id = 'lost'; card.setAttribute('role', 'alertdialog');
    card.innerHTML = `<h2>Lost the picture</h2><p>${device.mobile ? 'Your phone needed its memory for something else.' : 'The graphics chip gave up on us.'} ${join ? 'Your crew is still in there: start again and join them.' : 'Start again from headquarters.'}</p><button type="button">Start again</button>`;
    card.querySelector('button').onclick = () => device.restart({ search: join ? `join=${join}` : '' });
    document.body.append(card); card.querySelector('button').focus();
  });
}
