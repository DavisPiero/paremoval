# PAREMOVAL: project rules

A first-person co-op horror comedy for 1–4 players in the browser (Three.js): a
dodgy paranormal removal company hunts, captures and hauls creatures out of
haunted buildings. David directs and makes the look, sound and feel calls.
SPEC.md says what makes it fun and what we are not building. STATE.md says where we
are. DECISIONS.md says why things are the way they are. NOTES.md is how the last
session ended. BRIEF.md is the original long brief, and docs/ARCHITECTURE.md is the
technical plan.

## Hard rules
- **One simulation.** All game rules live in `shared/sim/` and never import Three.js,
  touch the DOM or the network. The client, the server and the benches run the same
  files. Single-player runs that simulation in the browser; multiplayer runs it on the
  server as the authority.
- **Fixed step.** The simulation runs at exactly 60 steps a second (`TICK_DT`).
  Rendering blends between steps. Never put frame time into game rules.
- **Inputs are data.** Keyboard and mouse become one input command per step
  (`shared/schemas/input.js`). Nothing else reads the keyboard. Anything from the network goes
  through `sanitizeInput` (or its later siblings) first.
- **Same-for-everyone randomness** (levels, loot, spawns) uses `seededRandom`, never
  `Math.random`.
- **What you see is what you hit.** Level geometry comes from one list that makes
  both the colliders and the meshes.
- **No server address in code.** It comes from `VITE_SERVER_URL` (see `.env.example`).
- **No fake systems.** A feature that isn't built is listed as unfinished in STATE.md,
  not faked on screen.
- **Voice is never recorded or stored**, on the server or on disk.
- Creatures, characters and places are our own. Other games (R.E.P.O., Content
  Warning and others) are references for how play feels, never for assets or designs.
- `Reference/` holds David's reference images. It is git-ignored and never published.
- Work on a branch. Merge to `main` only when David signs off.

## How to run and check
- Play: `./run.sh`, then open http://localhost:8794. Add `?mute` when testing (nothing
  makes sound yet, but every future sound must respect it). `?debug` (or F3) shows the
  performance panel. `?graphics=low|medium|high` picks the preset. `?test` drops the need
  for pointer lock and exposes `window.__game`.
- Movement bench (Node, a second): `npm run bench`. Run it after touching
  `shared/constants/game.js`, `shared/sim/` or the test level.
- Smoke test (headless Chromium, no window, about 15 s): `npm run smoke`. It loads the game,
  walks, jumps, checks the console for errors and saves `review/smoke.png`.
- Build for Pages: `npm run build` puts the files in `dist/`. Pushing to main publishes to
  https://davispiero.github.io/paremoval/ (`.github/workflows/pages.yml`). Check the live
  site with `node tools/smoke.mjs https://davispiero.github.io/paremoval/`.

## Code map
- `client/src/main.js`: start-up. Loads physics and the level, wires the loop.
- `client/src/core/`: `config.js` (URL switches, env), `graphics.js` (presets, renderer),
  `loop.js` (fixed step).
- `client/src/input/input.js`: keys and mouse to input commands, pointer lock.
- `client/src/scenes/test-scene.js`: draws a level's box list, lights.
- `client/src/ui/`: `perf.js` (F3 panel), `style.css`.
- `shared/sim/`: `sim.js` (world, players, step), `player-move.js` (walk, sprint, jump,
  steps, wall sliding), `physics.js` (loads Rapier), `math.js` (euler to quaternion, seeded random).
- `shared/constants/game.js`: every movement number. `shared/schemas/input.js`: input command.
- `shared/levels/test-yard.js`: the Phase 1 test space.
- `tools/`: `move-bench.mjs`, `smoke.mjs`.

## Out of scope (unless David asks)
Open world, driving, rendered outdoor scenery from the truck, cosmetics beyond colour,
mobile and touch, gamepads, paid hosting or services, accounts and a database (until progression needs them),
storing or recording voice.
