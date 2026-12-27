# Hand-off (2026-12-27, scarier)

Done and merged: STATE.md under "New in 0.14.0". The other session (`Paremoval-monsters`, branch `monster-overhaul`) must merge main first. Expect small conflicts in `foley.js` (the
line where they mutter: its whistle for the Lodger goes there), `sounds.js`, `build-sounds.mjs`, `goods.js`, `game.js`. The Lodger's new voice (dry, bones) suits El Sibone too.

- A new scare: one line in `SCARES` (`shared/sim/scares.js`), its sound in `unease.js`. `sound-bench.mjs` fails if nobody would hear it, `horror-bench.mjs` checks the rhythm.
- A new monster also needs `<kind>Hunt`. Rebuild sounds by name only (`node tools/build-sounds.mjs 'clown*'`): some old recordings are no longer in the cache and may not be downloaded by a program.

- A new place needs: SITES with `key`, `gear` and `trick` (`shared/levels/sites.js`), a key room (`shared/levels/key-rooms.js`), looks and dressing. A new rule: `shared/sim/places.js`, its numbers in `shared/constants/places.js`, how it looks in `client/src/scenes/gear.js`, how it sounds in the GEAR table in `foley.js`.
- `level.gear` lists everything usable, `pits`, `hills`, `river`, `noGo` (monsters stay out) and `ups` (steps to the second floor). Floor dressing must stay off pits and hills: `bare()` in `dressing.js`.
- The client hears `['gear', what, x, y, z]`. Somebody on the wheel or in the boat has `p.ride`; in a vent `p.dig.vent`.
- See it all: `npm run tour -- place key- up-`. `WHY=1 node tools/job-bench.mjs` says why a check failed. Level bench takes `--site=snow` (with the =).
- A new monster needs: MONSTERS (`shared/constants/goods.js`), SITES (`shared/levels/sites.js`), a shape (`tools/monster-shapes.mjs`, then `node tools/sculpt.mjs name`),
  KINDS and EYES (`scenes/monsters.js`), a poster (`hq.js` SHADOWS), FEET (`foley.js`), `<kind>Call` and `<kind>Talk` (`tools/build-sounds.mjs`), and an entry in `tools/far-monsters.mjs` or `monster-shapes.mjs`. The camera finds its face by itself (`face()` in `monsters.js`).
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
