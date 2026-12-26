# Hand-off (2026-12-26, sixth session)

**Done:** session 1 of the polish plan, signed off, merged to main and pushed.

**Next:** session 2. The list is in STATE.md under "Next": five small gameplay requests from David, then menus and
settings. Ask the two open questions there first. One search for menu and pause screenshots found none: look
properly, and show David pictures to choose from before building any screen.

**Worth knowing**
- Faces: pictures and moods in `client/src/scenes/face.js`; `pickMood` decides which one wins.
- Animations: all in `update()` of `client/src/scenes/worker.js`. Each pose is a number from 0 to 1 in `go`.
- See them: `node tools/model-shot.mjs faces`, `node tools/model-shot.mjs moves crouch,slide`, `npm run crew`.
- The crouch is a shader (`slurping`) with its own shadow materials; change one, change both.
- `PROTOCOL` is 4. Old and new versions can't play together.
- Sound licences: searches did not settle whether Sonniss files may sit in a public repo. Prefer CC0.
