# Hand-off (2026-12-26, weapons)

Done and merged: everything in STATE.md under "New in 0.10.0".

- Numbers: `shared/constants/weapons.js`. Rules: `shared/sim/weapons.js`. Models: `scenes/arms.js`. Bolts, blasts, holes: `scenes/shots.js`. Drill map: `ui/map.js`.
- A new gun or artifact needs: an entry in weapons.js, a model in BUILD (arms.js), a sound in SHOT (foley.js), a picture (`node tools/model-shot.mjs icons`).
- `shots.warm()` draws one of everything behind the black cover. Without it the first shot froze the game for over half a second. Anything new that appears on firing belongs in there.
- Pictures: `node tools/arms-shot.mjs [staff,...]` in your hands, `npm run crew` in a friend's.
- Project Realism is scrapped (David). Keep the hatching. Green is only for health and screens. Artifacts are black, white and purple.
- Compare speed only with `tools/ab-bench.mjs`.
- A `vite --open` process on this machine is David's own game: leave it.
