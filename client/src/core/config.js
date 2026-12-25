// Every setting that can change between machines or builds lives here.
// URL switches are for testing; build-time values come from .env (VITE_*).

const params = new URLSearchParams(location.search);

export const config = {
  // Nothing makes sound yet. Every future sound must check this. (?mute)
  muted: params.has('mute'),
  // Show the performance panel from the start. (?debug, or press F3)
  debug: params.has('debug') || import.meta.env.DEV,
  // Graphics preset: low | medium | high. (?graphics=low)
  graphics: params.get('graphics') || localStorage.getItem('paremoval.graphics') || 'medium',
  // Test mode: no pointer lock needed, exposes window.__game for the smoke test. (?test)
  test: params.has('test'),
  // Which level: 'yard' is the movement test space, anything else a generated building. (?level=yard)
  level: params.get('level') || 'building',
  // The building's number; the same number is always the same building. (?seed=1234)
  // Without one, each visit gets a new building. In Phase 3 the server will pick it.
  seed: Number.parseInt(params.get('seed'), 10) || 1 + Math.floor(Math.random() * 99999),
  // Multiplayer server address, set per build in .env. Not used until Phase 3.
  serverUrl: import.meta.env.VITE_SERVER_URL || 'http://localhost:8790',
};
