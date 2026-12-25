# Hand-off (2026-12-26, fifth session)

**Done:** David's redo list, all of it, merged to main and pushed. See STATE.md for what it is now.

**Waiting on David:** playing it with headphones, and the questions in STATE.md.

**Worth knowing**
- `npm run tour` photographs every important moment (stations, van, elevator, carrying, cart, trap, locker,
  reach, hit) into `review/tour-*.png`. `npm run tour -- shop reach` does only those.
- `?level=van` starts in the van. `?slow` keeps the real waiting times while using `?test`.
- Numbers to tune: `HUNT` (monsters' patience), `BEAM`, `CART`, `RIDE`, `JOB` in `shared/constants/game.js`.
- Sounds: recipes in `client/src/core/synth.js`, when they play in `core/foley.js`. `node tools/sound-bench.mjs` checks them.
- Where the camera goes at a station: `VIEWS` at the top of `client/src/ui/stations.js`.
- Everything on the screen while playing: `client/src/ui/hud.js`.
- The server needs nothing new, but old and new versions can't play together (`PROTOCOL` is 3).
