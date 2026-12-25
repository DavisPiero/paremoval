# PAREMOVAL

A first-person co-op horror comedy for 1–4 players, in the browser. Your small,
questionable paranormal removal company hunts, captures and hauls creatures out of
haunted buildings.

Early development: Phase 1 (moving around a test space). See STATE.md.

Play it: https://davispiero.github.io/paremoval/

## Run it
Needs Node.js 20 or newer.

```
./run.sh            # then open http://localhost:8794
npm run bench       # movement checks
npm run smoke       # headless browser test
npm run build       # static build in dist/ for GitHub Pages
```

Controls: WASD to move, Shift to sprint, Space to jump, the mouse to look, Esc to free the
mouse, F3 for the performance panel.

## Layout
`client/` is the browser game, `shared/` is the simulation the browser and the server both
run, `server/` is the multiplayer server (from Phase 3) and `tools/` holds the tests. The full
plan is in docs/ARCHITECTURE.md.

## Credits
Three.js (MIT), Rapier (Apache-2.0), Vite (MIT).
