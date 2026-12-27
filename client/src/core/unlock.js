// Browsers only allow sound after a tap, and the first tap (ui/ask.js) comes before the game's
// sound engine is even downloaded. So the tap makes the engine here, and core/sound.js takes it over.
import { config } from './config.js';

let ctx = null;
export function unlock() { if (!ctx && !config.muted) try { ctx = new AudioContext(); ctx.resume().catch(() => {}); } catch { ctx = null; } }
export const unlocked = () => ctx;
