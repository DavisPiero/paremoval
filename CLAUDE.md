# PAREMOVAL: project rules

A first-person co-op horror action parkour survival game for 1–4 players in the browser
(Three.js): a failing paranormal removal company sprints, slides and climbs through
endless generated buildings, grabbing valuables to make quota and trapping monsters for
big money. David directs and makes the look, sound and feel calls.
SPEC.md says what makes it fun and what we are not building. STATE.md says where we
are. DECISIONS.md says why things are the way they are. NOTES.md is how the last
session ended. BRIEF.md is the original long brief (SPEC.md wins where they differ), and docs/ARCHITECTURE.md is the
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
- Play: double-click `Play Paremoval.command` (opens the browser too), or `./run.sh`, then open http://localhost:8794. Add `?mute` when testing (nothing
  makes sound yet, but every future sound must respect it). `?debug` (or F3) shows the
  performance panel. `?graphics=low|medium|high` picks the preset. `?level=yard` is the movement test space;
  `?seed=1234` picks a building (the same number is always the same building). `?test` drops the need
  for pointer lock and exposes `window.__game`.
- Benches (Node): `npm run bench` runs the movement bench and the level bench (500 buildings).
  Run it after touching `shared/constants/game.js`, `shared/sim/` or `shared/levels/`.
  `node tools/level-bench.mjs --map 7` prints a map of building 7.
- Picture of a building: `npm run shot -- 7` saves to `review/`.
- Smoke test (headless Chromium, no window, about 15 s): `npm run smoke`. It loads the game,
  walks, jumps, slides, loads a building, checks the console for errors and saves `review/smoke.png`.
- Multiplayer: `./run.sh` also starts the server (port 8790). `npm run bench:net` (about 25 s) connects
  four real clients with a slow connection and checks they agree. `npm run crew` opens two headless
  browsers in one crew and saves pictures of the hazmat man. `?join=CODE` is an invite link;
  `?lag=80` fakes a slow connection.
- Speed: `npm run perf` measures frames on the real graphics chip. Other programs disturb it: only
  compare versions measured in the same run, and distrust a single number.
- Build for Pages: `npm run build` puts the files in `dist/`. Pushing to main publishes to
  https://davispiero.github.io/paremoval/ (`.github/workflows/pages.yml`). Check the live
  site with `node tools/smoke.mjs https://davispiero.github.io/paremoval/`.

## Code map
- `client/src/main.js`: menu, then a session, then `game.js`, which draws it and runs the loop.
- `client/src/core/`: `config.js` (URL switches, env), `graphics.js` (presets, renderer),
  `loop.js` (fixed step), `camera-feel.js` (footsteps, dip, slide tilt, view width),
  `post.js` (grain and grit pass), `adaptive.js` (shrinks the picture on slow computers).
- `client/src/net/`: `solo-session.js`, `net-session.js` (prediction, corrections, friends' positions).
- `client/src/input/input.js`: keys and mouse to input commands, pointer lock.
- `client/src/scenes/`: `building-scene.js` (draws generated buildings), `textures.js`,
  `flashlight.js`, `test-scene.js` (the yard), `doors.js`, `visibility.js` (which rooms are in view),
  `hazmat.js` (the character), `crew.js` (friends and their torches), `parts.js` (model helper).
- `client/src/ui/`: `menu.js`, `perf.js` (F3 panel), `style.css`.
- `shared/sim/`: `sim.js` (world, players, step), `player-move.js` (walk, sprint, jump,
  crouch, slide, mantle), `doors.js` (hinges), `physics.js` (loads Rapier), `math.js` (euler to quaternion, seeded random).
- `shared/constants/game.js`: every movement number. `shared/schemas/input.js`: input command.
- `shared/levels/`: `generate.js` (rooms, doors), `furniture.js` (what goes where), `test-yard.js`.
- `shared/net/protocol.js`: every message; raise `PROTOCOL` when it changes.
- `server/`: `index.js` (sockets, codes, clock), `room.js` (one crew's simulation). `render.yaml` hosts it.
- `tools/`: `bots.mjs`, `net-bench.mjs`, `crew-shot.mjs`, `perf-bench.mjs`, `move-bench.mjs`, `level-bench.mjs`, `smoke.mjs`, `shot.mjs`.

## Out of scope (unless David asks)
Open world, driving, rendered outdoor scenery from the truck, cosmetics beyond colour,
mobile and touch, gamepads, paid hosting or services, accounts and a database (until progression needs them),
storing or recording voice.
