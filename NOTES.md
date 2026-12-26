# Hand-off (2026-12-26, sixth session)

**Done:** session 1 of the polish plan, on branch `session-1-character`. Not merged or pushed: waits for sign-off.

**Next:** session 2, menus and settings. Start by asking the open questions in STATE.md, then find real menu and
pause screenshots (one search found none) and show David pictures to choose from before building.

**Worth knowing**
- Faces: pictures and moods in `client/src/scenes/face.js`; `pickMood` decides which one wins.
- Animations: all in `update()` of `client/src/scenes/worker.js`. Each pose is a number from 0 to 1 in `go`.
- See them: `node tools/model-shot.mjs faces`, `node tools/model-shot.mjs moves crouch,slide`, `npm run crew`.
- The crouch is a shader (`slurping`) with its own shadow materials; change one, change both.
- `PROTOCOL` is 4. Old and new versions can't play together.
- Sound licences: searches did not settle whether Sonniss files may sit in a public repo. Prefer CC0.
