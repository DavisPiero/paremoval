# PAREMOVAL: state

_Updated 2026-12-26 (weapons and artifacts, merged at David's request, version 0.10.0)._

## Where we are
Live at https://davispiero.github.io/paremoval/ (published from main). New in 0.9.0: pen-and-ink look
with outlines, real darkness, five places that look nothing alike, inked textures, stains and litter, real graphics settings, two mods, and a
Matron who hunts in the light and leaves wounds that don't heal. From 0.8.0: real recordings for every sound,
a theme song, photographed materials, bounced light, five remodelled monsters, traps you can set and bait, a redone
headquarters, new climbing arms. **The live site has no multiplayer until the server is online.**

New in 0.10.0: seven real guns firing bolts of beam (pistol, SMG, shotgun, deagle, assault rifle, sniper rifle, minigun), bought in
the shop and packed in the locker; five slots; seven artifacts in black, white and purple; every weapon and all 27 valuables remodelled;
traps glow ember, not green; a sound for every weapon.

## Next
1. David listens and plays: nobody has heard the new sounds (now with guns) or the theme yet.
2. Put the server online (needs a free Render account from David), then a **first playtest** with someone new.
3. Set aside from session 3: **bowling** (a thrown friend knocks a monster over), **bait noise** (thrown loot draws monsters), **cart ride**.
4. Places: building events (power cut first, then flooding, a moving elevator), a floor plan recipe each, lockers with their own view, fog and light beams (with a switch). No shaft in the graveyard.
5. Revive by dragging (alone: quota +10%), more artifacts.
6. Monsters: add five more. The Grub eats loot you put down.
7. Van ride with something to do.

## Open with David
1. Do the sounds and the theme song work? Which ones should go?
2. Is the ink right at 100%, or should the normal be lighter? (Settings, Graphics, Ink strength.)
3. Is it too dark anywhere?
4. Is there a weak computer to try it on?
5. Is the artifact rare enough? A building has one 22%, 30% or 38% of the time, by danger.
6. You asked for a bone "from those skeleton creatures", but no skeleton is in the game. Should one be?

## Guesses (until David confirms)
- Guns: every price and number (`shared/constants/weapons.js`). One battery for all of them. A bought gun is one for everybody in the crew.
- Artifacts: the mask works 20 s, then rests 14; the drill rests 9 s; the nail holds only while somebody looks; the launcher fires your own traps
  (first hit holds, second cans); a full bag swaps the artifact for what you hold; a knock-out drops it; Q throws it.
- Guns and blasts shove friends but never hurt them. A masked friend looks like a monster to you too.
- The crystal is icy blue now, so green stays for health and screens.
- Traps: three each, T sets one, a sprung one holds a monster 22 s, bait is loot within 2.4 m and is smelled from 24 m.
- The Matron runs at 6.4 (you sprint at 6.6). Wounds last until the job ends or a knock-out.
- What was left behind in each place, and the writing on the walls.
- The Matron's reveal: 1.6 s. The Mourner's face is upside down.
- Headquarters: neon sign, monster posters, safety sign and their jokes, the lounge.
- Throwing: full strength after 0.9 s; a light thing flies about 15 m, a heavy one 7 m, a friend 7 m. A carrier walks 18% slower.
- The menu scene and its line "We get rid of it. Mostly.", and all wording.
- What each quality level contains. Which face shows when. Damage numbers, hats, prices, elevator names.
- Lever: 10 s countdown, $50 for each person left behind. The cart holds 18 things.

## Known weak spots
- Nobody new has played it. Gun balance is worked out on paper and by bots, not felt. Monster difficulty is tested by bots only.
- Speed is measured on an M1 Max only, never on a weak computer.
- Rebuilding a place still leaves about one small picture in memory. The new structure is drawn, not solid: rooms still have the same shapes underneath.
- The first load is bigger: about 20 MB of sounds, textures and monsters.
- Multiplayer is tested on one computer, not over the internet. Setting traps and using artifacts other than the staff online have no check of their own.

## Unfinished (not faked anywhere)
Voice, stamina, fog and light beams, and everything under Next.
