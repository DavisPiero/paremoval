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
- **Computer and phone are one game.** The first screen asks which, once (`core/device.js` remembers). Thumbs fill in the same input command as keys; nothing in `shared/` knows about touch. A text that names a key goes through `words()` (`core/words.js`), and anything new to press needs a button in `input/touch.js`.
- **No server address in code.** It comes from `VITE_SERVER_URL` (see `.env.example`).
- **No fake systems.** A feature that isn't built is listed as unfinished in STATE.md,
  not faked on screen.
- **Voice is never recorded or stored**, on the server or on disk.
- Creatures, characters and places are our own. Other games (R.E.P.O., Content
  Warning and others) are references for how play feels, never for assets or designs.
- `Reference/` holds David's reference images. It is git-ignored and never published.
- Work on a branch. Merge to `main` only when David signs off.

## How to run and check
- Play: double-click `Play Paremoval.command` (opens the browser too), or `./run.sh`, then open http://localhost:8794. Add `?mute` when testing: the sound engine
  is then never started. Every sound goes through `core/sound.js`, which respects it. M switches sound in the game. `?debug` (or F3) shows the
  performance panel. `?graphics=low|medium|high|ultra` picks the quality for this visit (otherwise the settings screen decides). `?level=yard` is the movement test space;
  `?seed=1234` goes straight into a building (the same number is always the same building),
  `?site=house|hospital|construction|tunnel|arcade|theatre|museum|graveyard|fair|snow|ship|underworld` picks the kind and `?danger=1..3` how hard. `?test` drops the need
  for pointer lock and exposes `window.__game`; it also skips the waiting in vans and elevators (`&slow` keeps it). `?level=van` starts in the van. `?horror=0..4` sets how much happens to you, `?mood=tension` holds a mood (both alone only; F3 shows the mood). `?relic=staff` puts that artifact in the building (`none`: never one).
- Phone or tablet: `?play=mobile` (or `computer`) skips the first question; it works with a mouse too. `?test` is always the computer unless you add it. `npm run smoke:mobile` plays it in a pretend phone with several real touches at once (pictures: `review/mobile-*.png`). No real phone is in the loop: heat, memory and Safari need one.
- Benches (Node): `npm run bench` runs the movement bench, the level bench (500 of each kind of place),
  the job bench (whole contracts), the brain bench, the horror bench (pacing: `node tools/horror-bench.mjs hospital --log`) and the sound bench.
  Run it after touching `shared/constants/game.js`, `shared/sim/` or `shared/levels/`.
  `node tools/level-bench.mjs --map 7` prints a map of building 7.
- Pictures, saved to `review/`: `npm run tour` (every important moment; `npm run tour -- shop reach` for some; `place key- up-` for what each place has), `npm run shot -- 7 --site=tunnel --room=4` (a place, or `hq`),
  `node tools/model-shot.mjs worker|monster|goods|arms|items [close]` (the models; `monster wendigo act` = how one moves), `icons` (slot pictures: run after changing a weapon model), `loot` (index pictures: run after changing a valuable), `node tools/arms-shot.mjs [staff] [--aim]` (in your hands, or down the sights), `node tools/handling-shot.mjs [marks] [ring] [gaps] [grab] [cart]` (crosshair, throw ring, view out of every hiding place, cart shove), `faces` (every face), `hats 9,16` (hats from all sides; `icons` after changing one), `moves [crouch,slide]` (film strips of the animations),
  `node tools/film.mjs mantle|vault|cart|rip|trap|sprung|boo|booyeti|booship|boolord|booman|lamps` (film strips from the running game; also `hop|taser|foam|mine`), `npm run tour -- arsenal fake can ghost`.
- Trailer: `node tools/build-trailer-music.mjs`, then `node tools/trailer.mjs draft [shots]` (picture sheets), `film [shots]` (every frame, 12 minutes), `cut` (4 minutes: titles, sounds, music). Shots are in `trailer-shots.mjs`; words, sounds and flashes in `trailer-cut.mjs`. Makes `trailer/paremoval-trailer.mp4` (kept out of git) and the small `client/public/trailer.mp4`.
- Headquarters: `node tools/hq-shots.mjs [names]` (pictures and draw calls), `node tools/training-run.mjs` (plays the training room), `node tools/ink-art.mjs` (redraws poster and cutout figures after a model changes).
- Monster minds: `node tools/brain-bench.mjs [--move|--lives]` (are you noticed, do they walk into things, lockers, traps). Tools use `job.clear()`, never `monsters.length = 0`.
- Voices: `node tools/build-voices.mjs <name>` (lines in `shared/constants/voices.js`; Kokoro's install line is at the top of `tools/kokoro.mjs`), `tools/hums.mjs` (El Sibone).
- Arcade: `node tools/arcade-bench.mjs` (is playing with the cameras better than without?), `arcade-rules.mjs` (its rules; part of the job bench), `arcade-shot.mjs [seed] [desk vault phone ...]` (pictures).
- Monsters: `node tools/monster-game.mjs [clown ...]` pictures them in the running game, `node tools/monster-shot.mjs all black` their outlines.
- Smoke test (headless Chromium, no window, about a minute): `npm run smoke`. It loads the game,
  walks, jumps, slides, loads every kind of place, plays a whole job, checks the console for errors and saves `review/smoke.png`.
- Freezes: `node tools/hitch-bench.mjs theatre medium 2 [--why]` plays the elevator, doors and a chase and lists late frames. Distrust one run.
- Multiplayer: `./run.sh` also starts the server (port 8790). `npm run bench:net` (about 25 s) connects
  four real clients with a slow connection and checks they agree. `npm run crew` opens two headless
  browsers in one crew and saves pictures of them (`node tools/crew-hq.mjs`: sitting, an errand, a locked room). `?join=CODE` is an invite link;
  `?lag=80` fakes a slow connection.
- Speed: `node tools/ab-bench.mjs /path/to/old/copy house,hospital` compares two versions fairly (an old copy: `git archive` into a folder, link `node_modules`). `npm run perf` measures frames on the real graphics chip. Other programs disturb it: only
  compare versions measured in the same run, and distrust a single number.
- Build for Pages: `npm run build` puts the files in `dist/`. Pushing to main publishes to
  https://davispiero.github.io/paremoval/ (`.github/workflows/pages.yml`). Check the live
  site with `node tools/smoke.mjs https://davispiero.github.io/paremoval/`.

## Code map
- `client/src/boot.js`: asks what you play on (`ui/ask.js`), then downloads the rest. `client/src/main.js`: menu, then a session, then `game.js`, which draws it, runs the loop and
  rebuilds the scene when the crew drives somewhere.
- `client/src/core/`: `config.js` (URL switches, env), `graphics.js` (quality levels, phones have their own four; renderer), `settings.js` (what the player chose, kept in the browser; mods),
  `unlocks.js` (hats you have earned, kept in the browser), `device.js` (computer or phone), `phone.js` (full screen, awake, no zooming, lost picture), `words.js` (key names into buttons), `unlock.js` (sound from the first tap), `loop.js` (fixed step), `ready.js` (the loading screen: whatever appears for the first time in play must be warmed there), `shadowed.js`, `cheaper.js` (shortcuts in three.js's own light and shadow shader), `frame.js` (the whole window, or 4:3 with the camcorder mod: use it instead of `innerWidth`, and `var(--vw)` instead of `vw`), `selfie.js` (the camera outside you during an emote), `camera-feel.js` (footsteps, landing, slide, mantle, view width),
  `post.js` (corner shading, glow, grain, colour, the camcorder mod, danger at the edges), `adaptive.js` (drops effects, then sharpness, on slow computers),
  `sounds.js` (the list of sounds), `unease.js` (what a building sounds like when nobody is there, by mood), `sound.js` (plays them, placed and muffled, the theme and the emotes' songs), `songs.js` (which song, tempo, length), `career.js` (emotes earned and on your wheel, kept in the browser), `lobby.js` (the theme out of the loudspeaker at headquarters, with that room's own echo), `foley.js` (which sound when), `said.js` (monsters speaking).
- `client/src/net/`: `solo-session.js`, `net-session.js` (prediction, corrections, friends' positions).
- `client/src/input/input.js`: keys and mouse to input commands, pointer lock. `touch.js`: the stick and buttons, into the same commands.
- `client/src/scenes/`: `building-scene.js` (draws generated buildings), `fittings.js` (its details), `textures.js`, `gi.js` + `gi-worker.js` (bounced light and the pencil hatching: every material goes through `lit()`),
  `looks.js` (colours, light and fog per place), `hands.js` (your hands, suit lamp, what you hold), `arms.js` (models of all guns and artifacts), `shots.js` (bolts, fire, sparks, holes),
  `test-scene.js` (the yard), `doors.js`, `dressing.js` (what makes each place itself: panelling, vaults, studs, railings, litter, stains; drawn only, never solid), `visibility.js` (which rooms are in view), `worker.js` (the character and how it moves), `hats.js` (what it wears), `emotes.js` (how each emote looks), `dances.js` (the dances with a song of their own, move by move), `poses.js`, `face.js` (the display on its helmet),
  `crew.js` (friends), `monsters.js`, `omens.js` (footprints that were not there), `screens.js` (arcade games, televisions, the harmless band), `goods.js` (loot), `errand-goods.js` (the odd things the two at headquarters want), `colleagues.js` (those two), `secret.js` (the locked room's door), `gear.js` (what belongs to one place: wheel, Charon, drips, vents, cameras, lava, sleds), `trap.js` + `trap-parts.js` (traps, set or at work), `front.js` (the scene behind the menu), `cart.js`, `hq.js` (board, shop, locker, van), `speaker.js`, `foam.js`, `mine.js`, `training.js` (training room), `posters.js`, `van.js` (its outside),
  `lift.js` (elevator), `ride.js` (van ride), `grab.js` (the hand in the locker), `panel.js` (anything with writing),
  `beam.js` (carrying), `parts.js` (model helper).
- `client/src/ui/`: `menu.js`, `settings.js` (the settings screen), `trailer.js` (the film, from the Gameplay tab), `index.js` (the index of weapons, monsters and valuables), `hud.js` (all text over the game), `reticle.js` + `.css` (the crosshair and the throw ring), `gaps.js` (what you look out through in each hiding place), `stations.js` (the three screens at headquarters), `talk.js` (talking to Miss Hatch and Norm; what they say: `talk-lines.js`), `errand.js` (the errand line on the HUD), `desk.js` + `.css` (the arcade's camera screen), `marks.js` (its symbols), `map.js` (the drill's map), `duct.js` (inside a vent), `emotes.js` (the wheel under B), `icons.js`, `perf.js` (F3 panel), `style.css`, `mobile.css` (the first question, and everything `body.mobile`).
- `shared/sim/`: `sim.js` (world, players, step), `player-move.js` (walk, sprint, jump,
  crouch, slide, mantle), `emote.js` (when one starts and ends), `doors.js` (hinges), `hideout.js` (how far you can look from a hiding place), `physics.js` (loads Rapier), `math.js` (euler to quaternion, seeded random).
- `shared/sim/weapons.js` (triggers, bolts, what artifacts do), `job.js` (stages, money, loot, health, hiding: owns the Sim), `interact.js` (what E does), `errands.js` (errands, hall passes, locked rooms),
  `monsters.js` (how they hunt), `walk.js` (how they get about, one floor per size), `talk.js` (what they say), `ghosts.js` (glimpses), `foam.js`, `mines.js`, `range.js` (cardboard monsters), `director.js` (when they
  hold back, hint and rest), `places.js` (what each place does that no other does), `cameras.js` (the arcade's camera game), `rides.js` (wheel and boat), `mood.js` (how tense each player is: calm, uneasy, tension, danger, relief), `scares.js` (the list of everything that may happen), `toy.js` (when, and to whom), `carry.js` (things in the beam), `cart.js` (pushed, and shoved off with Q).
- `shared/constants/game.js`: every movement and job number. `emotes.js`: the list, and how each is earned. `horror.js`: every number about fear, how clever and how tough they are. `places.js`: numbers of each place's own rule. `weapons.js`: guns and artifacts, aiming. `lockers.js`: the view gaps (a locker's `gap` in the level pieces names one). `goods.js`: loot, shop, monsters, outfits. `charon.js`: what the ferryman says. `errands.js`: the two colleagues, what they want and pay. `voices.js`: every monster line. `range.js`: the training room. `shared/schemas/input.js`: input command.
- `shared/levels/`: `generate.js` (rooms, doors), `furniture.js` (what goes where), `sites.js` (kinds of
  place), `key-rooms.js` (the one special room of each), `secret.js` (the locked room, added when the building is finished), `site-pieces.js`, `far-pieces.js` and `gear-pieces.js` (their furniture), `styx.js` (the river round the underworld), `hq.js`, `van.js`, `test-yard.js`.
- `shared/net/protocol.js`: every message; raise `PROTOCOL` when it changes. `shared/schemas/manners.js`: rude names (checked by `tools/manners-bench.mjs`).
- `server/`: `index.js` (sockets, codes, clock), `room.js` (one crew's job). `render.yaml` hosts it.
- `art/`: the monsters, made in Blender by script, one file each in `art/creatures/` (docs/MONSTERS.md). `client/src/scenes/monster-files.js` loads them.
- `tools/`: `mobile-smoke.mjs`, `make-icon.mjs` (home screen icon, `client/public/app/`), `build-sounds.mjs`, `voices.mjs` (sounds we make ourselves), `speak.mjs` (Charon's voice), `band.mjs` (the theme's instruments), `build-theme.mjs`, `build-songs.mjs` (the emotes' songs), `build-trailer-music.mjs`, `trailer.mjs`, `build-textures.mjs`, `pack-monsters.mjs` (used by `art/`), `monster-shot.mjs`, `monster-game.mjs`, `monster-cost.mjs` (these make what is in `client/public/`; sources go in CREDITS.md), `film.mjs`, `bots.mjs`, `net-bench.mjs`, `crew-shot.mjs`, `crew-hq.mjs`, `perf-bench.mjs`, `move-bench.mjs`, `level-bench.mjs`, `job-bench.mjs`, `sound-bench.mjs`, `model-shot.mjs`, `tour.mjs`, `smoke.mjs`, `shot.mjs`.

## Out of scope (unless David asks)
Open world, driving, rendered outdoor scenery from the truck, cosmetics beyond colour,
gamepads, an app-store app, paid hosting or services, accounts and a database (until progression needs them),
storing or recording voice.
