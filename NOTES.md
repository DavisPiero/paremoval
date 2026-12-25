# Hand-off (2026-12-25, third session)

**Done:** David's notes (no wall jump, Space to mantle, slide and jump tuning, head bob, slide tilt,
darker, 1.2x rooms, physical doors, speed work) and Phase 3 (hazmat man, multiplayer). Merged
to main and pushed, as David asked.

**Waiting on David:** the server host (server/README.md), then play. Questions are in STATE.md.

**Worth knowing**
- `?level=yard`: slide gap (right), climbing shelves (left), ledges (behind the spawn), a door (ahead).
- Darkness is `AMBIENT` and `LAMP` in `building-scene.js`; head bob is `STEP` in `camera-feel.js`.
- Mantle numbers (`ledgeReach`, `mantleBuffer`) and `DOOR` weights are in `shared/constants/game.js`.
- Every building's shaft is climbed by a bot in the level bench. If you change jump or reach
  numbers, that check says whether buildings still work.
- Lamp shadows are the costliest part of a frame, if speed is ever a problem.
