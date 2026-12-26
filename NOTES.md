# Hand-off (2026-12-26, session 3: looks and sound)

Done and merged: everything in STATE.md under "New in 0.8.0".

- David wants less asking and more doing, with pictures, and "scary and fun" over fancy. No detailed props. Keep the hatching.
- Before new work: ask for the verdict on the sounds and the theme (`tools/build-sounds.mjs`, `tools/build-theme.mjs`, each can rebuild one by name).
- Monsters are sculpted by `node tools/sculpt.mjs [name]` from `tools/monster-shapes.mjs`; see them with `node tools/model-shot.mjs monster [name|rip]`.
- `npm run bench:net` used to fail now and then on doors and picking up a friend. It now waits for doors to hang still first. If the pick-up fails again, that is not solved.
- Speed readings on this Mac jump about while other programs run. Compare versions in the same run only.
- A `vite --open` process on this machine is David's own game: leave it.
