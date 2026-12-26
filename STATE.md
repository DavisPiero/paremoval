# PAREMOVAL: state

_Updated 2026-12-26 (four far places, being toyed with; version 0.12.0, merged at David's request)._

## Where we are
Live at https://davispiero.github.io/paremoval/ (published from main). **The live site has no multiplayer until the server is online.**
New in 0.12.0: county fair, snow station, spaceship and underworld with Mister Jolly, the Yeti, the Stowaway and the Landlord; five contracts on the
board; 20 new valuables; monsters that play with you (silences, knocks, steps, lamps, one behind you, chases only for show).
Before that: arcade, theatre, museum and ten monsters (0.11.0), seven guns and seven artifacts (0.10.0), the ink look (0.9.0).

## Next
1. David listens and plays: **nobody has heard the new sounds yet**, they were only measured.
2. Put the server online (needs a free Render account from David), then a **first playtest** with someone new.
3. Set aside from session 3: **bowling** (a thrown friend knocks a monster over), **bait noise** (thrown loot draws monsters), **cart ride**.
4. Places: building events (power cut first, then flooding, a moving elevator), a floor plan recipe each, lockers with their own view, fog and light beams (with a switch). No shaft in the graveyard.
5. Revive by dragging (alone: quota +10%), more artifacts.
6. Monsters: the Grub eats loot you put down.
7. Van ride with something to do.

## Open with David
1. Is it scary now that they toy with you? Too many tricks, or too few? Which sounds should go, and is the siren too loud or not loud enough?
2. Is the ink right at 100%, or should the normal be lighter? (Settings, Graphics, Ink strength.)
3. Is it too dark anywhere?
4. Is there a weak computer to try it on?
5. Is the artifact rare enough? A building has one 22%, 30% or 38% of the time, by danger.
6. Do the two rules I made up work: looking at the Dweller brings it, and the Wendigo smells blood?

## Guesses (until David confirms)
- 0.12.0: all four names and rules, every price, poster and tip. A trick every 20 to 46 s; a silence lasts 5.5 to 11 s and four in ten end in nothing;
  a face behind you at most about every 70 s; one chase in three is only for show. The numbers are `TOY` in `shared/constants/game.js`.
- 0.11.0: names (the Sister, Uncle Barnaby, the Rerun, the Exhibit). Stare at Barnaby 6.5 s and he comes anyway. Look at the Dweller 1.3 s and it comes.
  The Wendigo smells you from up to 26 m and runs up to 27% faster. The Sister lives in the hospital, one building in two. The Grub is 14% smaller. The arm
  in Barnaby's mouth holds prize tickets. Every price, poster and tip.
- Guns: every price and number (`shared/constants/weapons.js`). One battery for all of them. A bought gun is one for everybody in the crew.
- Artifacts: the mask works 20 s, then rests 14; the drill rests 9 s; the nail holds only while somebody looks; the launcher fires your own traps
  (first hit holds, second cans); a full bag swaps the artifact for what you hold; a knock-out drops it; Q throws it.
- Guns and blasts shove friends but never hurt them. A masked friend looks like a monster to you too.
- The crystal is icy blue now, so green stays for health and screens.
- Traps: three each, T sets one, a sprung one holds a monster 22 s, bait is loot within 2.4 m and is smelled from 24 m.
- The Matron runs at 6.4 (you sprint at 6.6). Wounds last until the job ends or a knock-out.
- What was left behind in each place, and the writing on the walls.
- The Matron's reveal: 1.6 s. 
- Headquarters: neon sign, monster posters, safety sign and their jokes, the lounge.
- Throwing: full strength after 0.9 s; a light thing flies about 15 m, a heavy one 7 m, a friend 7 m. A carrier walks 18% slower.
- The menu scene and its line "We get rid of it. Mostly.", and all wording.
- What each quality level contains. Which face shows when. Damage numbers, hats, prices, elevator names.
- Lever: 10 s countdown, $50 for each person left behind. The cart holds 18 things.

## Known weak spots
- Nobody new has played it. Gun balance is worked out on paper and by bots, not felt. Monster difficulty is tested by bots only.
- Speed is measured on an M1 Max only, never on a weak computer.
- Rebuilding a place still leaves about one small picture in memory. The new structure is drawn, not solid: rooms still have the same shapes underneath.
- The whole game is a 32 MB download now, behind the loading screen.
- A single late frame still happens now and then; other programs on the computer make the measurements jump.
- Multiplayer is tested on one computer, not over the internet. Setting traps and using artifacts other than the staff online have no check of their own.

## Unfinished (not faked anywhere)
Voice, stamina, fog and light beams, and everything under Next.
