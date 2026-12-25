# Hand-off (2026-12-25, fourth session)

**Done:** the whole job loop, five kinds of place, five monsters, Podge, new mantle and vault, slide
jumps, bigger camera motion, green and yellow terminal screens, VHS look. Merged to main and pushed.

**Waiting on David:** playing it, and the questions in STATE.md. The server host can wait.

**Worth knowing**
- `?site=tunnel&seed=7&danger=2` goes straight into a place. `?level=yard` is the movement test.
- Numbers to tune: `JOB` in `shared/constants/game.js`; prices, loot and monsters in `goods.js`.
- How dark each place is: `PLACES` in `client/src/scenes/looks.js`.
- `node tools/model-shot.mjs worker|monster|goods [close]` takes pictures of the models.
- `node tools/shot.mjs 7 --site=tunnel --room=4` takes a picture inside any room.
- The Render server needs nothing new: it runs the same job.
