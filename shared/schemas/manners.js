// Keeps swear words and slurs out of names and crew codes. The menu uses it to scold you, the
// server so that a changed client can't get round it.
// The words are written in rot13 (each letter 13 places on in the alphabet), so that nobody
// reading the code has to read them. To add one: https://rot13.com, then into a list.
const rot = (s) => s.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 84) % 26) + 97));
const list = (s) => rot(s).split(' ');

// Never fine, not even inside a longer word.
const ANYWHERE = list('shpx fuvg phag avttre avttn snttbg sntbg ovgpu nffubyr nefrubyr juber fyhg ergneq genaal jrgonpx ornare pbpxfhpx qvpxurnq intvan uvgyre onfgneq jnaxre cbeauho cbeab qvyqb oybjwbo zbyrfgre crqbcuvyr cnrqbcuvyr wvmm gbjryurnq enturnq fnaqavttre');
// Only as a word of its own: other words and real names contain these (Cassandra, therapist, Hancock).
const ALONE = list('shx shxf spx sphx shd nff nefr snt xvxr fcvp puvax tbbx pbba qlxr cnxv arteb xxx anmv encr encre encvfg pbpx phz nany nahf cravf chffl gjng jnax cevpx cvff cbea gvg gvggl crqb cnrqb abapr obbo gheq avt avtt fcnm tbyyvjbt');
// Real words and names that happen to contain one of the first kind.
const FINE = list('fphagubecr fuvvgnxr fuvgnxr zngfhfuvgn gnxrfuvgn xvabfuvgn lnznfuvgn zbevfuvgn fuvgnen lbfuvgb fyhgfxl');

// Letters drawn out still count (sooo), a double letter must be at least double.
const loose = (w) => w.replace(/(.)\1*/g, (run, c) => (run.length > 1 ? `${c}{${run.length},}` : `${c}+`));
const inside = (words) => new RegExp(words.map(loose).join('|'));
const anywhere = inside(ANYWHERE), long = inside(ANYWHERE.filter((w) => w.length > 5)), alone = new RegExp(`^(${ALONE.map(loose).join('|')})(e?s|z)?$`), fine = new RegExp(FINE.join('|'), 'g');

// Numbers, signs and foreign letters that stand in for a letter.
const LIKE = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 6: 'g', 7: 't', 8: 'b', 9: 'g', '@': 'a', $: 's', '!': 'i', '|': 'i', '+': 't', '€': 'e', а: 'a', е: 'e', о: 'o', с: 'c', і: 'i', к: 'k', т: 't', н: 'h', р: 'p', у: 'y', х: 'x', ѕ: 's', ı: 'i' };
const plain = (s, like) => [...s].map((c) => like[c] ?? c).join('').replace(/[^a-z ]/g, '').replace(fine, '');

export function isRude(text) {
  const s = String(text ?? '').slice(0, 200).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[\s'._,*/\\-]+/g, ' ').trim();
  return [LIKE, { ...LIKE, 1: 'l' }, Object.fromEntries(Object.entries(LIKE).filter(([c]) => !/\d/.test(c)))].some((like) => {
    const words = plain(s, like).split(' ').filter(Boolean), joined = words.join('');
    // Spelled out with gaps: l i k e  t h i s.
    const gaps = words.length > 1 && words.every((w) => w.length < 3);
    return words.some((w) => anywhere.test(w) || alone.test(w)) || long.test(joined) || (gaps && (anywhere.test(joined) || alone.test(joined)));
  });
}

// What the company says about it, stricter each time.
export const SCOLDS = [
  'Watch your mouth. That name has been removed.',
  'Again? This is a workplace. A haunted one, but still.',
  'Even the ghosts are offended, and one of them was a sailor.',
  'Human Resources has been told. Human Resources is a mop, but it is a disappointed mop.',
  'We remove monsters, and now also your names. Try the one your mother uses.',
  'Fine. Your permanent record now smells of soap.',
];
