# Hand-off (2026-12-26, visual overhaul)

Done and merged: everything in STATE.md under "New in 0.9.0".

- A second session works on weapons in `../Paremoval-weapons` (branch `weapons`). It merges main into its own branch.
- The look lives in: `gi.js` (HATCH), `post.js` (outlines, lens, smoothing), `looks.js` (colours, dark, fog per place), `dressing.js` (structure, litter, stains), `tools/build-textures.mjs` (inked textures).
- Keep the hatching. Muted colours. David wants it stylised and smooth-running, not realistic.
- Compare speed only with `tools/ab-bench.mjs`; never trust a single run on this Mac.
- Not done from the brief: compressed textures on the graphics chip, visible light beams, solid new architecture, story props that stand up (wheelchairs, the laid table).
- A `vite --open` process on this machine is David's own game: leave it.
