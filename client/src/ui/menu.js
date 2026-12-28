// The front menu and the screen you get when you press Esc. Names, colour, crew codes. Buttons
// are on the left; the right is the world: scenes/front.js here, the game itself behind pause.
import { SUITS } from '../../../shared/constants/goods.js';
import { CODE_LENGTH, COLORS, cleanCode, cleanName, NAME_LENGTH } from '../../../shared/net/protocol.js';

import { SCOLDS, isRude } from '../../../shared/schemas/manners.js';
import { cleanOutfit } from '../../../shared/sim/job.js';
import { device } from '../core/device.js';
import { createIndex } from './index.js';
import { createSettings } from './settings.js';

const $ = (id) => document.getElementById(id);
const css = (n) => `#${n.toString(16).padStart(6, '0')}`;

export function createMenu({ hasServer, join, solo, crew, onLock, scene = true }) {
  const menu = $('menu'), pause = $('pause'), say = (text, bad = false) => { $('menu-say').textContent = text; $('menu-say').classList.toggle('bad', bad); };
  let busy = false, outfit = { color: 0, hat: 0 }, toastTimer, front = null, facts = () => null, sure = false;
  const sheet = createSettings(), index = createIndex();
  try { outfit = cleanOutfit({ ...outfit, ...JSON.parse(localStorage.getItem('paremoval.outfit')) }); } catch { /* keep the standard issue */ }
  const keepOutfit = (o) => { outfit = { ...o }; localStorage.setItem('paremoval.outfit', JSON.stringify(outfit)); };

  $('name').maxLength = NAME_LENGTH;
  $('name').value = localStorage.getItem('paremoval.name') || '';
  // A rude name is taken away, with a word about it. The click that left the box doesn't start the game.
  let strikes = 0, scoldedAt = -1e9;
  function scold() {
    if (!isRude($('name').value)) return performance.now() - scoldedAt < 1000;
    $('name').value = ''; $('name').placeholder = 'A nicer name'; localStorage.removeItem('paremoval.name');
    say(SCOLDS[strikes++ % SCOLDS.length], true); scoldedAt = performance.now();
    $('name').classList.remove('scold'); void $('name').offsetWidth; $('name').classList.add('scold');
    front?.feel('scared');
    return true;
  }
  $('name').addEventListener('change', scold);
  if (isRude($('name').value)) { $('name').value = ''; localStorage.removeItem('paremoval.name'); } // from before this rule
  COLORS.forEach((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.style.background = css(c);
    b.setAttribute('aria-label', `${SUITS[i][0]} suit`);
    b.onclick = () => { keepOutfit({ ...outfit, color: i }); paint(); front?.dress(outfit); front?.feel('happy'); };
    $('colors').append(b);
  });
  const paint = () => [...$('colors').children].forEach((b, i) => b.setAttribute('aria-pressed', i === outfit.color));
  paint();

  // The scene comes a moment after the buttons, so the menu itself is there at once.
  if (scene) setTimeout(async () => {
    try {
      const { createFront } = await import('../scenes/front.js');
      if (menu.hidden || busy) return;
      front = createFront($('front')); front.dress(outfit); $('front').classList.add('on');
    } catch (err) { console.warn('No menu picture:', err); } // the buttons still work
  }, 30);
  // He has opinions about the buttons.
  for (const [id, mood] of Object.entries({ solo: 'scared', host: 'whee', 'join-open': 'happy', 'menu-settings': 'sneaky' })) for (const e of ['pointerenter', 'focus']) $(id).addEventListener(e, () => front?.feel(mood));

  const openJoin = (on) => { $('join-form').hidden = !on; $('join-open').setAttribute('aria-expanded', on); };
  $('join-open').onclick = () => { openJoin($('join-form').hidden); if (!$('join-form').hidden) $('code').focus(); };
  $('menu-settings').onclick = () => sheet.open(() => $('menu-settings').focus());
  $('menu-index').onclick = () => index.open(() => $('menu-index').focus());
  if (join) { $('code').value = cleanCode(join); openJoin(true); }
  $('code').maxLength = CODE_LENGTH;
  $('code').oninput = () => { $('code').value = cleanCode($('code').value); };
  if (!hasServer) {
    for (const id of ['host', 'join-open', 'join', 'code']) $(id).disabled = true;
    say('Playing with friends is not set up on this site yet. Playing alone works.');
  }

  async function start(how) {
    if (busy || scold()) return;
    const code = how === 'join' ? cleanCode($('code').value) : null;
    if (how === 'join' && code.length !== CODE_LENGTH) { say(`Type the ${CODE_LENGTH}-letter code your friend sees.`, true); $('code').focus(); return; }
    localStorage.setItem('paremoval.name', $('name').value);
    busy = true;
    menu.classList.add('busy');
    say(how === 'solo' ? 'Loading…' : '');
    try {
      if (how === 'solo') await solo({ outfit }); else await crew({ name: cleanName($('name').value), outfit, code });
    } catch (err) {
      console.warn(err);
      say(err.message, true);
    }
    busy = false;
    menu.classList.remove('busy');
  }
  $('solo').onclick = () => start('solo');
  $('host').onclick = () => start('host');
  $('join-form').onsubmit = (e) => { e.preventDefault(); start('join'); };

  $('continue').onclick = () => onLock();
  $('pause-settings').onclick = () => sheet.open(() => $('pause-settings').focus());
  $('pause-index').onclick = () => index.open(() => $('pause-index').focus());
  // Leaving a job half done costs you what you gathered, so it asks once.
  $('quit').onclick = () => {
    if (!sure && facts()?.working) { sure = true; $('quit').textContent = 'Sure? This job is lost'; $('quit').classList.add('sure'); return; }
    device.restart();
  };
  $('copy').onclick = async () => {
    const link = new URL(location.href);
    link.search = `?join=${$('crew-code').textContent}`;
    try { await navigator.clipboard.writeText(link.href); $('copy').textContent = 'Copied'; } catch { $('copy').textContent = link.href; }
  };

  function toast(text, stay = false) {
    clearTimeout(toastTimer);
    $('toast').textContent = text;
    $('toast').hidden = !text;
    if (!stay) toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3500);
  }

  return {
    say, start, keepOutfit,
    place(title) { $('pause-level').textContent = title; },
    playing(code) {
      menu.hidden = true;
      sheet.close(); index.close();
      front?.dispose(); front = null; $('front').remove();
      $('copy').hidden = !code;
      $('crew-panel').hidden = !code;
      if (code) $('crew-code').textContent = code;
    },
    toast,
    // facts: () => { money, day, working }, for the staff file.
    about(f) { facts = f; },
    show(fresh = false) {
      const f = facts();
      sure = false; $('quit').textContent = 'Quit to menu'; $('quit').classList.remove('sure');
      $('pause-title').textContent = fresh ? 'Ready?' : 'Break';
      $('continue').textContent = fresh ? 'Clock in' : 'Continue';
      $('pause-status').textContent = fresh ? '' : 'The world does not wait for you.';
      $('file-name').textContent = cleanName($('name').value);
      if (f) { $('file-money').textContent = `$${f.money.toLocaleString('en-US')}`; $('file-day').textContent = f.day; }
      pause.hidden = false;
      $('continue').focus({ preventScroll: true });
    },
    hide() { pause.hidden = true; sheet.close(); index.close(); },
    // Who is here now, and who was a moment ago.
    crew(now, was) {
      $('crew-list').replaceChildren(...now.map((c) => {
        const li = document.createElement('li');
        li.textContent = c.here ? c.name : `${c.name} (dropped out)`;
        return li;
      }));
      const here = (list, id) => list.some((c) => c.id === id && c.here);
      for (const c of now) if (c.here && !here(was, c.id)) toast(`${c.name} is here`);
      for (const c of was) if (c.here && !here(now, c.id)) toast(`${c.name} is gone`);
    },
    link(text) { toast(text, !!text); },
  };
}
