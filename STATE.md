# PAREMOVAL: state

_Updated 2026-12-25 (Phase 2 built, waiting for David to play it)._

## Where we are
Phase 1 is live at https://davispiero.github.io/paremoval/ (published from main).
Phase 2 (parkour and generated buildings) is built on the branch `phase-2-parkour`, not
merged. You can sprint, slide, wall-jump, crouch and climb through an unlimited supply of
dark, furnished buildings by flashlight. All benches and the smoke test pass.

## Next
1. David plays it; tune how moving feels.
2. After sign-off, Phase 3: the jiggly hazmat man and multiplayer. Phase list in SPEC.md.

## Open with David
1. **Does moving feel right?** Slide length, wall-jump strength, automatic ledge grab.
2. **Darkness.** Too dark, too bright, or right?
3. **First playtester.** Arlo, at the end of Phase 4?

## Guesses (until David confirms)
- Every movement number in `shared/constants/game.js`; field of view 75°, widening with speed.
- Ledge grab (David said "etc"); it happens by itself when you hold forward.
- Six room colours; an orange and green flashlight held in a mustard glove.
- 14 to 20 rooms a building, about 24 hiding places, 1 lamp in 5 working.
- No pause: Esc frees the mouse but the world keeps going.
- Ports: game 8794 (dev), 8790 (future server). Free server host: Render.

## Known weak spots
- Corridors and small rooms have 3 m ceilings, so the parkour is mostly in the tall halls.
- 60 fps on medium is measured on an M1 Max only, not on an ordinary laptop.
- Hiding does nothing yet, because nothing is looking for you.

## Unfinished (not faked anywhere)
Character, multiplayer, voice, loot, quota, extraction, monsters, weapons, catalyst,
headquarters, contract board, lockers, shop, van, health, stamina, sound, settings menu.
