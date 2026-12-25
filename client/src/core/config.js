// Every setting that can change between machines or builds lives here.
// URL switches are for testing; build-time values come from .env (VITE_*).

const params = new URLSearchParams(location.search);

export const config = {
  // Nothing makes sound yet. Every future sound must check this. (?mute)
  muted: params.has('mute'),
  // Show the performance panel from the start. (?debug, or press F3)
  debug: params.has('debug'),
  // Graphics preset: low | medium | high. (?graphics=low)
  graphics: params.get('graphics') || localStorage.getItem('paremoval.graphics') || 'medium',
  // Test mode: no pointer lock needed, exposes window.__game for the smoke test. (?test)
  test: params.has('test'),
  // Which level: 'yard' is the movement test space, anything else a generated building. (?level=yard)
  level: params.get('level') || 'building',
  // The building's number; the same number is always the same building. (?seed=1234)
  // Without one, each visit gets a new building. With friends, the server picks it.
  seedAsked: params.has('seed'),
  seed: Number.parseInt(params.get('seed'), 10) || 1 + Math.floor(Math.random() * 99999),
  // Multiplayer server address, set per build in .env or by the publishing workflow.
  // A published build without one has no multiplayer, and says so.
  serverUrl: import.meta.env.VITE_SERVER_URL || (import.meta.env.DEV ? `http://${location.hostname}:8790` : null),
  // An invite link: straight to that crew. (?join=ABCD)
  join: params.get('join'),
  // For tests: host at once (?host), and pretend the connection is this slow each way (?lag=80, in ms).
  host: params.has('host'),
  lag: Number.parseInt(params.get('lag'), 10) || 0,
  // Keep the picture at full size however slow the computer. (?fixedres, for the speed bench)
  fixedRes: params.has('fixedres'),
};
