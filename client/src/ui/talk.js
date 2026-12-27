// Talking to somebody at headquarters: a panel with what they say, letter by letter, and buttons
// for what you can answer. E, Enter, Space or a tap goes on; 1 to 4 or a tap chooses; Escape leaves.
// It fills the station screen (stations.js) and sends orders like the others: nothing is decided here.
import { ERRANDS, STAFF } from '../../../shared/constants/errands.js';
import { SITES } from '../../../shared/levels/sites.js';
import { AFTER, CHAT, DONE, DROP, FIRST, HELLO, NO, PASSES, WAITING, YES } from './talk-lines.js';

const SPEED = 46; // letters a second
const VOICE = { hatch: 'hatchTalk', norm: 'normTalk' };
const el = (tag, cls, text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; };
const plural = (n, what) => `${n} ${what}${n > 1 ? 's' : ''}`;
export const payOf = ({ passes, cash, kits }) => [passes && `${passes} hall pass${passes > 1 ? 'es' : ''}`, cash && `$${cash}`, kits && plural(kits, 'first aid kit')].filter(Boolean).join(' and ');

export function createTalk({ order, sfx, close }) {
  const told = {}; // how far down each list we are
  const next = (key, list) => { const n = told[key] ??= Math.floor(Math.random() * list.length); told[key]++; return list[n % list.length]; };
  let who = null, view = null, hq = null, pages = [], page = null, step = 0, began = 0, voiced = 0, words = null, rest = null, buttons = [], small = null;

  const say = (text, how = null, more) => ({ text, how, ...more });
  const go = (list) => { pages = list; turn(); };
  function turn() { page = pages.shift(); if (!page) { close(); return; } step++; began = performance.now(); voiced = 0; page.act?.(); }
  const shown = () => Math.min(page.text.length, Math.floor(((performance.now() - began) / 1000) * SPEED));
  const send = (act) => order({ do: 'errand', who, act });

  // ---- What there is to say ----
  const errand = () => { const e = view.errands[who]; return { state: e.state, id: e.id, q: ERRANDS[e.id] }; };
  const chatter = () => { const list = CHAT[who].filter((c) => !c[2] || view.day >= c[2]), [text, how] = next(`${who}chat`, list); return say(text.replace('{day}', view.day), how); };
  const more = () => [ // what you can ask at any time
    { label: 'Anything else?', then: () => { small = chatter(); go([{ ...small, choices: choices() }]); } },
    ...(who === 'hatch' ? [{ label: 'What are hall passes for?', then: () => go([say(PASSES[0]), say(PASSES[1], 'smile', { choices: choices() })]) }] : []),
  ];
  const bye = { label: 'Goodbye', then: () => close() };
  function choices() {
    const { state, q } = errand();
    if (state === 'got') return [{ label: `Hand over: ${q.name}`, good: true, then: () => { send('give'); sfx.play('buy', { gain: 0.6 }); go([say(q.done, 'happy'), say(`You get ${payOf(q.pay)}.`, 'happy', { plain: true }), say(next(`${who}done`, DONE[who]))]); } }, ...more(), bye];
    if (state === 'offer') return [{ label: `Yes (${payOf(q.pay)})`, good: true, then: () => { send('take'); sfx.play('paper', { gain: 0.7 }); go([say(YES[who][0], 'smile')]); } }, { label: 'Not today', then: () => go([say(NO[who][0], who === 'hatch' ? 'stern' : 'gloom')]) }, ...more()];
    if (state === 'taken') return [{ label: 'We are still looking', good: true, then: () => close() }, ...more(), { label: 'We give up on it', then: () => { send('drop'); go([say(DROP[who][0], who === 'hatch' ? 'stern' : 'gloom')]); } }];
    return [...more(), bye];
  }
  function greeting() {
    const l = view.last, how = !l ? 'none' : !l.paid ? 'lost' : l.left ? 'left' : 'good', { state, q } = errand(), out = [], met = view.errands[who].met;
    if (!met) out.push(...HELLO[who].map((t) => say(t)), ...FIRST[who].map((t, i) => say(t, null, i === 1 && who === 'hatch' ? { act: () => { send('meet'); sfx.play('buy', { gain: 0.5 }); } } : who === 'norm' && !i ? { act: () => send('meet') } : {})));
    else out.push(say(next(`${who}${how}`, AFTER[who][how]), how === 'lost' ? (who === 'hatch' ? 'stern' : 'gloom') : null));
    if (state === 'got') out.push(say(who === 'hatch' ? 'Wait. What is that you have there? Is that what I think it is?' : 'Hang on. Is that... is that mine?', 'happy'));
    if (state === 'offer') out.push(say(q.ask));
    if (state === 'taken') out.push(say(`${next(`${who}wait`, WAITING[who])} It was ${q.name.replace(/^(The|An|A) /, (m) => m.toLowerCase())}, from a place on the board: ${SITES[q.site].name}.`));
    if (state === 'rest' && met) out.push(say(next(`${who}done`, DONE[who])));
    out.at(-1).choices = 'any'; return out;
  }

  // ---- The panel ----
  const on = () => { if (shown() < page.text.length) began = -1e9; else if (page.choices) choose(0); else { sfx.play('tick', { gain: 0.4 }); turn(); } };
  const choose = (i) => { const c = buttons[i]; if (c) { sfx.play('tick', { gain: 0.5 }); c.then(); } };
  return {
    get key() { return `${who}.${step}.${page?.choices ? JSON.stringify(view.errands[who]) : ''}`; },
    get speaking() { return !!page && !page.plain && shown() < page.text.length; }, get mood() { return page?.how || null; },
    open(id, v, scene) { who = id; view = v; hq = scene; go(greeting()); },
    close() { hq?.speak(null); who = null; page = null; words = null; },
    press(e) { // true if it was for us
      const n = Number(e.key), typed = e.target?.closest?.('#station button') && (e.code === 'Enter' || e.code === 'Space'); if (e.code === 'Escape') return false;
      if (typed || e.repeat) return true;
      if (['KeyE', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); on(); } else if (n >= 1 && n <= buttons.length && shown() >= page.text.length) choose(n - 1);
      return true;
    },
    // The page as it is now.
    draw() {
      const box = el('div', 'plate talk'), head = el('h3', '', page.plain ? 'Received' : STAFF[who].name), text = el('p', 'words'); if (!page.plain) head.append(el('small', '', STAFF[who].post));
      words = el('span'); rest = el('span', 'unsaid'); text.append(words, rest); text.setAttribute('aria-live', 'polite'); text.setAttribute('aria-label', page.text); box.append(head, text); box.onclick = (e) => { if (!e.target.closest('button') && !(page.choices && shown() >= page.text.length)) on(); };
      buttons = page.choices ? (page.choices === 'any' ? choices() : page.choices) : [];
      const row = el('div', 'answers');
      buttons.forEach((c, i) => { const b = el('button', `plate answer${c.good ? ' good' : ''}`, c.label); b.type = 'button'; b.prepend(el('i', '', String(i + 1))); b.onclick = () => choose(i); row.append(b); });
      if (!buttons.length) { const b = el('button', 'plate answer', 'Go on'); b.type = 'button'; b.append(el('i', 'key', 'E')); b.onclick = on; row.append(b); }
      box.append(row); return box;
    },
    // Every frame: the next letters, the voice, and the face over there.
    tick(v) {
      view = v; if (!page || !words) return;
      const n = shown(), now = performance.now(), busy = n < page.text.length; if (words.textContent.length !== n) { words.textContent = page.text.slice(0, n); rest.textContent = page.text.slice(n); }
      words.closest('.talk').classList.toggle('waiting', busy);
      if (busy && !page.plain && now > voiced) { voiced = now + 900 + Math.random() * 350; sfx.play(VOICE[who], { gain: 0.5, rate: 0.94 + Math.random() * 0.12 }); }
      hq?.speak(who, page.plain ? 'happy' : busy ? null : page.how, busy && !page.plain);
    },
  };
}
