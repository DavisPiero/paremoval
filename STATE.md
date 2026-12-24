# PAREMOVAL: state

_Updated 2026-12-24._

## Where we are
Phase 1 (foundation) built on branch `phase-1-foundation`, waiting for David's sign-off.
You can walk, sprint and jump round a grey test yard in first person. The movement rules
are the shared simulation that the server will also run. The movement bench (13 checks)
and the headless smoke test pass.

## Next
Phase 2: the smiling hoodie character from David's reference, colour choice, simple
animation, one lit test room with a door. Needs the reference image first.

## Open with David
1. **Character reference image.** The brief mentions it but it wasn't supplied. Put it in
   `Reference/` (git-ignored).
2. **Private repo vs GitHub Pages.** Pages on a private repo needs GitHub Pro ($4/month).
   Recommendation: stay private, decide when there's a build for a playtester.
3. **Order change.** Recommendation: a rough capture-beam test straight after multiplayer
   (Phase 3.5), before the truck and procedural levels, because it's the riskiest fun.
4. **Playtester.** Who plays it first, Arlo? (Planned after Phase 3.5.)

## Guesses (until David confirms)
- Movement numbers (walk 4.2, sprint 6.6, jump 1 m, strong gravity).
- Field of view 75°, mouse sensitivity 0.0022.
- No pause: Esc frees the mouse but the world keeps going, as it will in multiplayer.
- Ports: game 8794 (dev), 8790 (future server).

## Unfinished (not faked anywhere)
Everything after Phase 1: character, rooms, multiplayer, voice, truck, generation,
creatures, equipment, extraction, progression, sound, settings menu.
