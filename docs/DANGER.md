# Danger round (0.20.0): who builds what, and the names they share

David's words, short: the monsters must be genuinely threatening, clever, aware of every noise; you should
think you killed one and be wrong. They must never SEE you and do nothing. Running stays the way out.

## Shared names (fixed; do not rename)
- `shared/constants/voices.js`: the lines. Sim says one with `job.arsenal.tell('say', m.id, kind, moment, n, x, y, z)`; the client plays `voiceFile(kind, moment, n)`.
- `job.arsenal.tell('roar', m.id, kind, x, y, z)`: a roar. Every kind has a file `<kind>Roar`. Always when a monster notices you.
- `job.noise(x, y, z, metres, by)`: something made a sound that carries this far. All noises go through it (pick up, put down, drop, throw landing, doors, shop guns, mines, cart, glass). `job.places.lure` may become a wrapper.
- New monster states: `fake` (lies there as if dead: looks like `dazed`), and a sighting is a monster with `m.ghost = true`, which cannot be hit, heard, caught or hurt anyone, walks into a room out of sight and is gone.
- New guns: `taser`, `foam`; a gadget `mine` (laid like a trap, set off with a switch). Sounds: `gunTaser`, `taserHit`, `gunFoam`, `foamSet`, `mineSet`, `mineClick`, `mineBang`. Lures from cameras: `lure`.
- Everything new that goes over the network goes through `shared/net/protocol.js`; raise `PROTOCOL` once.
