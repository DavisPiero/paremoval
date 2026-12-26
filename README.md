# PAREMOVAL

A first-person co-op horror comedy for 1–4 players, in the browser. Your small,
questionable paranormal removal company hunts, captures and hauls creatures out of
haunted buildings.

Early development. Take a contract at headquarters, drive to a house, hospital, building site,
tunnel or graveyard, fill the quota, dodge or trap what lives there. Alone or in a crew of four.
See STATE.md.

Play it: https://davispiero.github.io/paremoval/

## Run it
Needs Node.js 20 or newer.

```
./run.sh            # then open http://localhost:8794
npm run bench       # movement, building and job checks
npm run bench:net   # multiplayer checks
npm run smoke       # headless browser test
npm run build       # static build in dist/ for GitHub Pages
```

Controls: WASD to move, Shift to sprint, Space to jump (hold it to climb and vault), C to crouch
or slide, E to use things, pick up and hide in lockers, Q to throw, 1 to 5 for what you carry, left mouse to use it (right mouse: the sniper's scope),
Esc to free the mouse, F3 for the performance panel.

## Layout
`client/` is the browser game, `shared/` is the simulation the browser and the server both
run, `server/` is the multiplayer server and `tools/` holds the tests. The full
plan is in docs/ARCHITECTURE.md.

## Credits
Three.js (MIT), Rapier (Apache-2.0), Vite (MIT), Socket.IO (MIT),
VT323 typeface by Peter Hull (SIL Open Font License 1.1).
