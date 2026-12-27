// What you can do with your body to tell friends something: hold B, pick one from the wheel.
// What is on the wheel you choose at your locker. The order here is what goes over the network: new ones at the end.
// long: seconds it takes. 0 = it goes on until you do something else.
// need: how you earn it: [what is counted, how many, in words]. Without it, it is yours from the start.
export const EMOTES = [
  { id: 'dance', name: 'Dance', long: 0 },
  { id: 'wave', name: 'Wave', long: 2.6 },
  { id: 'thumbs', name: 'Thumbs up', long: 2.4 },
  { id: 'nightshift', name: 'Night shift', long: 0 },
  { id: 'shrug', name: 'Shrug', long: 2.4 },
  { id: 'bow', name: 'Take a bow', long: 3, need: ['jobs', 1, 'Finish a job'] },
  { id: 'error', name: 'Error', long: 0, need: ['caught', 2, 'Trap 2 monsters'] },
  { id: 'shuffle', name: 'Shuffle', long: 0, need: ['jobs', 5, 'Finish 5 jobs'] },
  { id: 'payday', name: 'Payday', long: 0, need: ['earned', 10000, 'Earn $10,000'] },
];
export const WHEEL = 6; // how many fit on it
const START = ['dance', 'wave', 'thumbs', 'nightshift', 'shrug'];

// Somebody's career: { jobs, caught, earned, wheel }. Kept by each player's own browser, alone or with a crew.
export const isOpen = ({ need }, career) => !need || career[need[0]] >= need[1];
export function cleanCareer(o) {
  const n = (v) => (Number.isFinite(v) ? Math.max(0, Math.min(1e9, Math.floor(v))) : 0), c = { jobs: n(o?.jobs), caught: n(o?.caught), earned: n(o?.earned) };
  c.wheel = [...new Set(Array.isArray(o?.wheel) ? o.wheel : START)].filter((id) => { const e = EMOTES.find((x) => x.id === id); return e && isOpen(e, c); }).slice(0, WHEEL);
  if (!c.wheel.length) c.wheel = [...START];
  return c;
}
// A job is over (view.last). Gives the new career, and what it opened. A new emote goes on the wheel if there is room.
export function afterJob(career, last) {
  const c = { ...career, wheel: [...career.wheel], jobs: career.jobs + (last.paid ? 1 : 0), caught: career.caught + (last.caught || 0), earned: career.earned + (last.paid ? last.goods + last.bonus : 0) };
  const opened = EMOTES.filter((e) => !isOpen(e, career) && isOpen(e, c));
  for (const { id } of opened) if (c.wheel.length < WHEEL) c.wheel.push(id);
  return { career: c, opened };
}
