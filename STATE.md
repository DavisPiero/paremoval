# PAREMOVAL: state

_Updated 2026-12-28 (phones, quests and polish; version 0.19.1, merged and pushed at David's request)._

## Where we are
Live at https://davispiero.github.io/paremoval/ (published from main). **The live site has no multiplayer until the server is online.**
New in 0.19.0: **a phone version** (asked before anything else), **Miss Hatch and Norm** with twelve quests, **hall passes** and locked rooms in about
half of all buildings, chairs you can sit in, a new crosshair with a throw ring, ten hiding-place views with their own look limits, throwing the cart (Q),
aiming (right mouse), the Styx as lava all round the underworld with a talking Charon, 22 hats (10 earned), lobby music at headquarters,
no more breathing sound, and rude names taken away.
In 0.18.0: **six more emotes and four new songs**. Night shift (disco), Error (electro), Shuffle (hot jazz), Payday (mambo), a shrug and a bow.
Your locker has an Emotes tab: six fit on the wheel, and you see each one done there. Four are earned by playing.
In 0.17.0: **a trailer** (49 s) and a **Gameplay** tab in the settings: view width, footstep sway, and Watch the trailer at the bottom.
The full-quality film is `trailer/paremoval-trailer.mp4` on David's computer, not in git.
In 0.16.1: **smoother**. Medium and High draw a frame some 15 to 35% faster with the same look; rooms behind two-storey doorways no longer go black.
In 0.16.0: **emotes**. Hold B, point, let go: a dance to the theme song, a wave, a thumbs up. You see yourself from outside while you do it.
In 0.15.0: a horror director with moods, some forty things that may happen, monsters that look, wait, search and learn, one monster a building,
monsters that guns hardly hurt, higher quotas, new voices for all fourteen monsters, a loud lever and a siren.
In 0.14.0: all 14 monsters remodelled, rigged and animated in Blender, each with its own skeleton and walk; the Lodger is now **El Sibone**, whose whistle lies about distance.
Before that, 0.13.0: a key room and a rule of its own for all twelve places (table in SPEC.md), rooms behind low hatches, second floors at the building site and
the fair, special files in the cabinet, traps that hold but don't stun, guns that sound and kick like guns, artifacts that swing big.
Earlier: four far places and being toyed with (0.12.0), arcade, theatre, museum and ten monsters (0.11.0), guns and artifacts (0.10.0).

## Next
0. **Try it on a real iPhone and a real Android**: only simulated phones were used.
1. David listens and plays with headphones: **nobody has heard the new monster voices**, they were only measured.
2. Put the server online (needs a free Render account from David), then a **first playtest** with someone new.
3. Set aside from session 3: **bowling** (a thrown friend knocks a monster over), **bait noise** (thrown loot draws monsters), **cart ride**.
4. Places: building events (power cut first, then flooding, a moving elevator), a floor plan recipe each, fog and light beams (with a switch). No shaft in the graveyard.
5. Revive by dragging (alone: quota +10%), more artifacts.
6. Monsters: the Grub eats loot you put down.
7. Van ride with something to do.

## Open with David
- Phone: do the buttons sit right under your thumbs, is it fast enough, does it get hot?
- Charon's voice, Miss Hatch's and Norm's babble, the lobby music: **nobody has heard them**, only measured.
- The four new songs: **nobody has heard them**, only measured (as loud as the theme, same balance, no wrong notes against the chords). Which is good, which has to go again?
- Are the four things you do for an emote right, or too easy or too hard?
- The trailer: does the music work (**nobody has heard it**, only measured)? Are the words right? Which shot would you swap?
- Where does it stutter for you: a place, a moment, or everywhere? The benches could not tell the game's freezes from a busy computer.
0. The new monsters: which face or walk is not right yet? Can you use El Sibone's whistle, or is it only confusing?
1. Which of the four rules I made up stay: spirit board, breaker, transmitter, bell? And do the guns hit hard enough?
2. This was the third pass at scarier. Is it, now? Which monster's voice does not suit it? Is the lever's siren too loud? Is it now too hard to get rid of a monster?
3. Is the ink right at 100%, or should the normal be lighter? (Settings, Graphics, Ink strength.)
4. Is it too dark anywhere?
5. Is there a weak computer to try it on?
6. Is the artifact rare enough? A building has one 22%, 30% or 38% of the time, by danger.
7. Do the two rules I made up work: looking at the Dweller brings it, and the Wendigo smells blood?

## Guesses (until David confirms)
- 0.19.0: aiming 25% slower and 1.28x zoom; the Bone, horn, mask and drill cannot aim; a hard cart crash spills one or two things, its noise draws monsters, a hit staggers up to 1.5 s.
  One hall pass to begin with, nine at most; locked rooms hold loot worth 2.2 times as much and an artifact 30% of the time. The quest items, their pay and all their lines (`shared/constants/errands.js`).
  Which hats are earned and how (`goods.js`). On phones: medium graphics, a 68 degree view, leaving the browser pauses.
- 0.18.0: every name, style and step; what earns what (1 job, 2 monsters, 5 jobs, $10,000); a monster counts when trapped, even if the job is lost; everybody starts counting from zero;
  six on the wheel; a new emote puts itself there if there is room; clicking a tile both shows it and puts it on or takes it off.
- 0.17.0: every word in the trailer, its joke at the end, the place names; view width (65 to 95) and footstep sway in the Gameplay tab. The film has its own lights and brightness, and staged monsters and crew.
- 0.16.1: "Keep it fast" goes down two steps at once under about 32 frames a second.
- 0.16.0: the steps of the dance; the camera swinging outside; you must stand still; anything you do or a hit ends it; the dance's song is heard to 24 m by friends, and monsters ignore it.
- 0.14.0: El Sibone's seven notes every 6 to 11 s, turning from loud to faint at about 14 m, soft footsteps, the faces on his sack; his whistle tells the truth about direction.
  The Matron's mouth clamp and needle fingers, the Sister's neck that grows, the cap cross that is no longer bright red. A monster stuck in a trap uses its caged movement.
- 0.13.0 (numbers in `shared/constants/places.js`): a drip holds 110 health; beetle bones are $130 to $230; something is in the vent 28% of the time and does 26;
  a snowball slows a monster 1.6 s; the wheel goes round in 26 s; a cinder pays 60%; the breaker rests 75 s; Charon's lines. Swimming in the Styx hurts.
  Monsters stay off the second floor and out of hatches. What each key room looks like, and the tip for each place.
- 0.15.0 (numbers in `shared/constants/horror.js`): a bolt does 35% to a monster on its feet, artifacts 65%; it holds 1.6 times as much and heals after 4 s. A trap
  holds 22, 18 or 14 s by danger. All monsters may stand at your locker and try the handle; only El Sibone gets in. Caught monsters pay double.
- 0.12.0: all four names and rules, every price, poster and tip.
- 0.11.0: names (the Sister, Uncle Barnaby, the Rerun, the Exhibit). Stare at Barnaby 6.5 s and he comes anyway. Look at the Dweller 1.3 s and it comes.
  The Wendigo smells you from up to 26 m and runs up to 27% faster. The Sister lives in the hospital, one building in two. The Grub is 14% smaller. The arm
  in Barnaby's mouth holds prize tickets. Every price, poster and tip.
- Guns: every price and number (`shared/constants/weapons.js`). One battery for all of them. A bought gun is one for everybody in the crew.
- Artifacts: the mask works 20 s, then rests 14; the drill rests 9 s; the nail holds only while somebody looks; the launcher fires your own traps
  (holds one that is awake, cans one that is stunned); a full bag swaps the artifact for what you hold; a knock-out drops it; Q throws it.
- Guns and blasts shove friends but never hurt them. A masked friend looks like a monster to you too.
- The crystal is icy blue now, so green stays for health and screens.
- Traps: three each, T sets one, bait is loot within 2.4 m and is smelled from 24 m.
- The Matron runs at 6.4 (you sprint at 6.6). Wounds last until the job ends or a knock-out.
- What was left behind in each place, and the writing on the walls.
- The Matron's reveal: 1.6 s. 
- Headquarters: neon sign, monster posters, safety sign and their jokes, the lounge.
- Throwing: full strength after 0.9 s; a light thing flies about 15 m, a heavy one 7 m, a friend 7 m. A carrier walks 18% slower.
- The menu scene and its line "We get rid of it. Mostly.", and all wording.
- What each quality level contains. Which face shows when. Damage numbers, hats, prices, elevator names.
- Lever: 10 s countdown, $50 for each person left behind. The cart holds 18 things.

## Known weak spots
- The bot meets about ten chases in ten minutes, more than a careful player should. Real tension is rare for it (6% of the time).
- Nobody new has played it. Gun balance is worked out on paper and by bots, not felt. Monster difficulty is tested by bots only.
- Speed is measured on an M1 Max only, never on a weak computer.
- Rebuilding a place still leaves about one small picture in memory. The new structure is drawn, not solid: rooms still have the same shapes underneath.
- The whole game is a 43 MB download now, behind the loading screen. The emotes' songs (5 MB) come after it, only those on your wheel. The trailer (13 MB) only comes when somebody plays it.
- A single late frame still happens now and then; other programs on the computer make the measurements jump.
- Multiplayer is tested on one computer, not over the internet. Setting traps and using artifacts other than the staff online have no check of their own.

## Unfinished (not faked anywhere)
Voice, stamina, fog and light beams, and everything under Next.
