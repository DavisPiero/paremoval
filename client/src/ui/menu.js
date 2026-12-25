// The front menu and the screen you get when you press Esc. Names, colour, crew codes.
import { CODE_LENGTH, COLORS, cleanCode, cleanName, NAME_LENGTH } from '../../../shared/net/protocol.js';

const $ = (id) => document.getElementById(id);
const css = (n) => `#${n.toString(16).padStart(6, '0')}`;

export function createMenu({ hasServer, join, solo, crew, onLock }) {
  const menu = $('menu'), pause = $('pause'), say = (text, bad = false) => { $('menu-say').textContent = text; $('menu-say').classList.toggle('bad', bad); };
  let busy = false, color = Number(localStorage.getItem('paremoval.color')) || 0, toastTimer;

  $('name').maxLength = NAME_LENGTH;
  $('name').value = localStorage.getItem('paremoval.name') || '';
  COLORS.forEach((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.style.background = css(c);
    b.setAttribute('aria-label', `Suit colour ${i + 1}`);
    b.onclick = () => { color = i; localStorage.setItem('paremoval.color', i); paint(); };
    $('colors').append(b);
  });
  const paint = () => [...$('colors').children].forEach((b, i) => b.setAttribute('aria-pressed', i === color));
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
      if (how === 'solo') await solo(); else await crew({ name: cleanName($('name').value), color, code });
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
    say, start,
    playing(title, code) {
      menu.hidden = true;
      pause.hidden = false;
      $('pause-level').textContent = title;
      $('crew-panel').hidden = !code;
      if (code) $('crew-code').textContent = code;
    },
    show() { pause.hidden = false; $('pause-status').textContent = 'Click to continue'; },
    hide() { pause.hidden = true; },
    // Who is here now, and who was a moment ago.
    crew(now, was) {
      $('crew-list').replaceChildren(...now.map((c) => {
        const li = document.createElement('li');
        li.textContent = c.here ? c.name : `${c.name} (dropped out)`;
        li.style.setProperty('--suit', css(COLORS[c.color]));
        return li;
      }));
      const here = (list, id) => list.some((c) => c.id === id && c.here);
      for (const c of now) if (c.here && !here(was, c.id)) toast(`${c.name} is here`);
      for (const c of was) if (c.here && !here(now, c.id)) toast(`${c.name} is gone`);
    },
    link(text) { toast(text, !!text); },
  };
}
