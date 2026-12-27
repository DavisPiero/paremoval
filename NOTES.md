# Hand-off (2026-12-28, 0.19.0)

Done and merged: phones, quests, locked rooms, crosshair, lockers, cart throw, aiming, the lava Styx, Charon's voice, hats, manners (0.19.0). Before that emotes and songs (0.18.0), the trailer (0.17.0).

- Phones: `index.html` loads `boot.js`, which asks and then loads `main.js`. Anything new to press needs a button in `input/touch.js`; text that names a key goes through `words()`. Test: `npm run smoke:mobile`, `?play=mobile`.
- A new hiding place needs a `gap` name (`shared/constants/lockers.js`), or it gets slats. A new quest: `shared/constants/errands.js` and a model in `scenes/errand-goods.js`. A new hat: `HATS` in `goods.js`, a model in `scenes/hats.js`.
- Two lists of what a player has earned, both in the browser: `core/unlocks.js` (hats) and `core/career.js` (emotes). They could become one.
- Several agents at once used up the shared usage limit: run fewer.
- The songs: `node tools/build-songs.mjs [nightshift error shuffle payday]` (8 s each). Tempo and bars must match `client/src/core/songs.js`; `sound-bench.mjs` checks that and the loudness.
- To have everything unlocked while testing: in the browser console `localStorage.setItem('paremoval.career', '{"jobs":9,"caught":9,"earned":99999}')`, then reload.
- To change the trailer: words, sounds and flashes in `tools/trailer-cut.mjs`, then `cut`. A shot: `tools/trailer-shots.mjs`, `draft` it, `film` it, then `cut`. The filmed shots are in `trailer/shots/`.
- `window.__game.film` (with `?test` only) moves the camera, adds actors and lifts the brightness. The game itself never uses it.
- The headless test browser plays no mp4. To see the player work, use the real Chrome, headless (`channel: 'chrome'`).

Done and merged: scares, moods and voices (0.15.0), all 14 monsters rebuilt in Blender (0.14.0, how: docs/MONSTERS.md), the places (0.13.0).
Speed (0.16.1): `core/cheaper.js` rewrites three.js's light and shadow shader and reports an error if a new three.js words it differently. A transparent, two-sided material needs `forceSinglePass: true`, or it is worked out twice every frame.

- A new scare: one line in `SCARES` (`shared/sim/scares.js`), its sound in `unease.js`. `sound-bench.mjs` fails if nobody would hear it, `horror-bench.mjs` checks the rhythm.
- A new monster also needs `<kind>Hunt`. Rebuild sounds by name only (`node tools/build-sounds.mjs 'clown*'`): some old recordings are no longer in the cache and may not be downloaded by a program.

- A new emote needs: a line at the END of `shared/constants/emotes.js` (the order goes over the network), a pose in `client/src/scenes/emotes.js` or moves in `dances.js`, a face in FACES, a picture in `client/src/ui/emotes.js`, `PROTOCOL` raised, and for a dance a line in `core/songs.js`. At most 15 fit in the message. See them: `node tools/emote-shot.mjs [site]`, or `node tools/model-shot.mjs moves payday1,payday2,shrug` (name plus move).
- Several sessions share this repository. Work in your own `git worktree`, not in this folder: branches got mixed once.
- A new place needs: SITES with `key`, `gear` and `trick` (`shared/levels/sites.js`), a key room (`shared/levels/key-rooms.js`), looks and dressing. A new rule: `shared/sim/places.js`, its numbers in `shared/constants/places.js`, how it looks in `client/src/scenes/gear.js`, how it sounds in the GEAR table in `foley.js`.
- `level.gear` lists everything usable, `pits`, `hills`, `river`, `noGo` (monsters stay out) and `ups` (steps to the second floor). Floor dressing must stay off pits and hills: `bare()` in `dressing.js`.
- The client hears `['gear', what, x, y, z]`. Somebody on the wheel or in the boat has `p.ride`; in a vent `p.dig.vent`.
- See it all: `npm run tour -- place key- up-`. `WHY=1 node tools/job-bench.mjs` says why a check failed. Level bench takes `--site=snow` (with the =).
- A new monster needs: MONSTERS (`shared/constants/goods.js`), SITES (`shared/levels/sites.js`), a file in `art/creatures/` (docs/MONSTERS.md), KINDS (`scenes/monsters.js`), a poster (`hq.js` SHADOWS), FEET (`foley.js`), `<kind>Call` and `<kind>Talk` (`tools/build-sounds.mjs`). The camera finds its face by itself (`face()` in `monsters.js`).
- A shape cut off flat, or with holes, has a `regions` box that is too small.
- Rules by flag in `shared/sim/monsters.js`: still, airs, charges, stared, smells, loud, shy, reaches, wounds. Turns: `hunterOf`, `prowl`, `yieldTo`, `director.js`.
- Playing with the player: `shared/sim/toy.js`, numbers in `shared/constants/horror.js`. The client hears `['trick', who, what, ...]`. No monsters in the building means no tricks.
- See a scare without playing: `node tools/film.mjs boo` (also booyeti, booship, boolord, booman, lamps).
- Two parts of a shape that must open need a `cut` between them, or they fuse into one skin.
- Sounds: layers can `bend`, `wow`, `cut`. `sfx.play(..., { over: true })` is heard through a `sfx.hush()`.
- Anything first seen in play must be drawn once in `core/ready.js`, or it freezes the game.
- Pictures: `npm run tour -- monster door emerge --site=theatre`, `node tools/model-shot.mjs monster wendigo act`.
- David's reference pictures (bear, wendigo, dweller) are for the feeling. Don't copy or publish them.
- A `vite --open` process on this machine is David's own game: leave it.
