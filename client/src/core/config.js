// Every setting that can change between machines or builds lives here.
// URL switches are for testing; build-time values come from .env (VITE_*).

import { MOODS } from '../../../shared/constants/horror.js';

const params = new URLSearchParams(location.search);

export const config = {
  // Silence. Every sound checks this. M in the game does the same. (?mute)
  muted: params.has('mute'),
  // Show the performance panel from the start. (?debug, or press F3)
  debug: params.has('debug'),
  // What you play on: mobile | computer. Skips the question. (?play=mobile) See core/device.js.
  play: params.get('play'),
  // Graphics level for this visit: low | medium | high | ultra. (?graphics=low) Otherwise the settings screen decides.
  graphics: params.get('graphics'),
  // Test mode: no pointer lock needed, exposes window.__game for the smoke test. (?test)
  test: params.has('test'),
  // Tests skip the waiting in vans and elevators. (?slow) leaves it in, to look at it.
  slow: params.has('slow'),
  // For tests: which artifact is in the building, or none. (?relic=staff)
  // Where to start. Normally headquarters. (?level=yard) is the movement test space, and
  // (?seed=7) or (?site=tunnel) goes straight into a building. (?danger=1..3) picks how hard.
  start: (seed) => (params.get('level') === 'yard' ? { kind: 'yard' } : params.get('level') === 'van' ? { kind: 'van', next: { kind: 'hq' } }
    : params.has('seed') || params.has('site') ? { kind: 'site', site: params.get('site') || 'house', seed, danger: Math.min(3, Math.max(1, Number.parseInt(params.get('danger'), 10) || 1)), relic: params.get('relic') || undefined } : { kind: 'hq' }),
  site: params.get('site') || (params.has('seed') ? 'house' : undefined),
  // The building's number; the same number is always the same building. (?seed=1234)
  // Without one you start at headquarters. With friends, the server picks.
  seedAsked: params.has('seed'),
  seed: Number.parseInt(params.get('seed'), 10) || 1 + Math.floor(Math.random() * 99999),
  // Multiplayer server address, set per build in .env or by the publishing workflow.
  // A published build without one has no multiplayer, and says so.
  serverUrl: import.meta.env.VITE_SERVER_URL || (import.meta.env.DEV ? `http://${location.hostname}:8790` : null),
  // How much happens to you: (?horror=0) nothing, 1 normal, 2 twice as much. Playing alone only. (?mood=tension) stays in that mood.
  horror: params.has('horror') ? Math.max(0, Math.min(4, Number(params.get('horror')) || 0)) : 1,
  mood: MOODS.includes(params.get('mood')) ? params.get('mood') : null,
  // An invite link: straight to that crew. (?join=ABCD)
  join: params.get('join'),
  // For tests: host at once (?host), and pretend the connection is this slow each way (?lag=80, in ms).
  host: params.has('host'),
  lag: Number.parseInt(params.get('lag'), 10) || 0,
  // Keep the picture at full size however slow the computer. (?fixedres, for the speed bench)
  fixedRes: params.has('fixedres'),
};
