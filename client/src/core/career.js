// What you have done so far and which emotes are on your wheel, kept in this browser.
// The rules are in shared/constants/emotes.js; it is only for show, so nobody checks it online.
import { EMOTES, WHEEL, afterJob, cleanCareer, isOpen } from '../../../shared/constants/emotes.js';

const KEY = 'paremoval.career';
let data;
try { data = cleanCareer(JSON.parse(localStorage.getItem(KEY))); } catch { data = cleanCareer(null); }
const keep = (c) => { data = c; localStorage.setItem(KEY, JSON.stringify(c)); };

let seen; // the last job already counted
export const career = {
  get all() { return data; },
  // Every frame, with view.last. The one that was there when you came in is not yours.
  watch(last) {
    const now = last ? last.day : 0, was = seen; seen = now;
    if (was === undefined || now === was || !last) return [];
    const { career: c, opened } = afterJob(data, last); keep(c); return opened;
  },
  // On the wheel, or off it. False: it is not yours yet, the wheel is full, or it is the last one.
  swap(id) {
    const on = data.wheel.includes(id);
    if (!isOpen(EMOTES.find((e) => e.id === id), data) || (on ? data.wheel.length < 2 : data.wheel.length >= WHEEL)) return false;
    keep({ ...data, wheel: on ? data.wheel.filter((o) => o !== id) : [...data.wheel, id] }); return true;
  },
};
