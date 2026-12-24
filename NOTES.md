# Hand-off (2026-12-25)

**Done:** Phase 1 (first-person movement, shared simulation, F3 panel, bench, smoke test).
Repo public; game live at https://davispiero.github.io/paremoval/, published by GitHub
Actions. Free hosting only (David).

**Waiting on David:** Phase 1 sign-off, the character reference image (into `Reference/`),
and a go-ahead on the Phase 2 plan below.

**At the Phase 1 merge:** take `phase-1-foundation` out of `.github/workflows/pages.yml` and
delete its Pages branch rule (`gh api -X DELETE repos/DavisPiero/paremoval/environments/github-pages/deployment-branch-policies/<id>`).

## Phase 2 plan (proposed, not started)
- `client/src/characters/smiler.js`: the character from simple shapes (long head, dot eyes,
  open grin, hoodie, short limbs), one shared material set, colour from a material.
- `client/src/characters/animator.js`: arm swing, head wobble, late head turn, landing
  squash, all driven by the simulation's state (speed, grounded, landing speed), so other
  players' characters will animate from network data the same way.
- V key: a third-person check camera, to see yourself.
- Colour: 8 fixed colours on the start screen, saved in the browser.
- `shared/levels/rooms.js`: rooms on a 4 m grid with door slots, turned into the same box
  list the physics uses; a hand-placed test house of 3 rooms and a corridor.
- Lighting: dark rooms, one ceiling lamp each, fog.
- Checks: bench still passes, a room check (doors line up, no gaps), `tools/shot.mjs` for
  character turnaround pictures.
