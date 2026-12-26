# Hand-off (2026-12-26, seventh session)

**Done:** session 2 of the polish plan, signed off, merged to main and pushed.

**Next:** session 3: bowling, bait and the cart ride, then sounds. The server still has to go online (`render.yaml`) before a first playtest.
Ask the two open questions in STATE.md first.

**Worth knowing**
- Settings: `core/settings.js` holds and saves them, `ui/settings.js` is the screen. A new mod is one line in `MODS`, one uniform and one line in `post.js`.
- Changing quality in a game rebuilds the place only when `structureOf` differs.
- Friends: rules in `job.js` (`mates`, `letGo`), smoothing for all three views in `net-session.js` (`tow`, `flung`, `meLog`).
- Trap timing: `WHEN` in `scenes/trap.js` hangs on `JOB.trapTime`.
- See it: `npm run tour -- trapped throw`, `npm run crew` (pictures `crew-lift-*`), menu pictures are `review/ui-*.png`.
- Don't add lights that are always there: each one costs time in every frame.
- Never run two of the picture or speed tools at once: they share a port.
- `PROTOCOL` is 5. Old and new versions can't play together.
- Sound licences: searches did not settle whether Sonniss files may sit in a public repo. Prefer CC0.
