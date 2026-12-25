// The front menu and the screen you get when you press Esc. Names, colour, crew codes.
import { SUITS } from '../../../shared/constants/goods.js';
import { CODE_LENGTH, COLORS, cleanCode, cleanName, NAME_LENGTH } from '../../../shared/net/protocol.js';

import { cleanOutfit } from '../../../shared/sim/job.js';

const $ = (id) => document.getElementById(id);
const css = (n) => `#${n.toString(16).padStart(6, '0')}`;

export function createMenu({ hasServer, join, solo, crew, onLock }) {
  const menu = $('menu'), pause = $('pause'), say = (text, bad = false) => { $('menu-say').textContent = text; $('menu-say').classList.toggle('bad', bad); };
  let busy = false, outfit = { color: 0, hat: 0 }, toastTimer;
  try { outfit = cleanOutfit({ ...outfit, ...JSON.parse(localStorage.getItem('paremoval.outfit')) }); } catch { /* keep the standard issue */ }
  const keepOutfit = (o) => { outfit = { ...o }; localStorage.setItem('paremoval.outfit', JSON.stringify(outfit)); };

  $('name').maxLength = NAME_LENGTH;
  $('name').value = localStorage.getItem('paremoval.name') || '';
  COLORS.forEach((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.style.background = css(c);
    b.setAttribute('aria-label', `${SUITS[i][0]} suit`);
    b.onclick = () => { keepOutfit({ ...outfit, color: i }); paint(); };
    $('colors').append(b);
  });
  const paint = () => [...$('colors').children].forEach((b, i) => b.setAttribute('aria-pressed', i === outfit.color));
  paint();

  if (join) $('code').value = cleanCode(join);
  $('code').maxLength = CODE_LENGTH;
  $('code').oninput = () => { $('code').value = cleanCode($('code').value); };
  if (!hasServer) {
    for (const id of ['host', 'join', 'code']) $(id).disabled = true;
    say('Playing with friends is not set up on this site yet. Playing alone works.');
  }

  async function start(how) {
    if (busy) return;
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

  pause.onclick = (e) => { if (!e.target.closest('button')) onLock(); };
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
      pause.hidden = false;
      $('crew-panel').hidden = !code;
      if (code) $('crew-code').textContent = code;
    },
    toast,
    show() { pause.hidden = false; $('pause-status').textContent = 'CLICK TO CONTINUE'; },
    hide() { pause.hidden = true; },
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
