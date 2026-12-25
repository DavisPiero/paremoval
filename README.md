# PAREMOVAL

A first-person co-op horror comedy for 1–4 players, in the browser. Your small,
questionable paranormal removal company hunts, captures and hauls creatures out of
haunted buildings.

Early development: endless dark buildings to run, slide and climb through, alone or in a crew
of four. See STATE.md.

Play it: https://davispiero.github.io/paremoval/

## Run it
Needs Node.js 20 or newer.

```
./run.sh            # then open http://localhost:8794
npm run bench       # movement and building checks
npm run bench:net   # multiplayer checks
npm run smoke       # headless browser test
npm run build       # static build in dist/ for GitHub Pages
```

Controls: WASD to move, Shift to sprint, Space to jump (again at a
ledge to climb it), C to crouch or slide, F for the flashlight, the mouse to look, Esc to free the
mouse, F3 for the performance panel.

## Layout
`client/` is the browser game, `shared/` is the simulation the browser and the server both
run, `server/` is the multiplayer server and `tools/` holds the tests. The full
plan is in docs/ARCHITECTURE.md.

## Credits
Three.js (MIT), Rapier (Apache-2.0), Vite (MIT), Socket.IO (MIT).
