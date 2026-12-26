# Hand-off (2026-12-26, far places and being toyed with)

Done and merged: everything in STATE.md under "New in 0.12.0".

- A new monster needs: MONSTERS (`shared/constants/goods.js`), SITES (`shared/levels/sites.js`), a shape (`tools/monster-shapes.mjs`, then `node tools/sculpt.mjs name`),
  KINDS and EYES (`scenes/monsters.js`), a poster (`hq.js` SHADOWS), FEET (`foley.js`), `<kind>Call` and `<kind>Talk` (`tools/build-sounds.mjs`), and an entry in `tools/far-monsters.mjs` or `monster-shapes.mjs`. The camera finds its face by itself (`face()` in `monsters.js`).
- A shape cut off flat, or with holes, has a `regions` box that is too small.
- Rules by flag in `shared/sim/monsters.js`: still, airs, charges, stared, smells, loud, shy, reaches, wounds. Turns: `hunterOf`, `prowl`, `yieldTo`, `director.js`.
- Playing with the player: `shared/sim/toy.js`, numbers in `TOY`. The client hears `['trick', who, what, ...]`. No monsters in the building means no tricks.
- See a scare without playing: `node tools/film.mjs boo` (also booyeti, booship, boolord, booman, lamps).
- Two parts of a shape that must open need a `cut` between them, or they fuse into one skin.
- Sounds: layers can `bend`, `wow`, `cut`. `sfx.play(..., { over: true })` is heard through a `sfx.hush()`.
- Anything first seen in play must be drawn once in `core/ready.js`, or it freezes the game.
- Pictures: `npm run tour -- monster door emerge --site=theatre`, `node tools/model-shot.mjs monster wendigo act`.
- David's reference pictures (bear, wendigo, dweller) are for the feeling. Don't copy or publish them.
- A `vite --open` process on this machine is David's own game: leave it.
