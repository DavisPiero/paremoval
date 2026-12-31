# PAREMOVAL: state

_Updated 2026-12-31 (0.20.1, multiplayer online)._

## Where we are
Live at https://davispiero.github.io/paremoval/ (published from main). **Multiplayer is online**: the server is https://paremoval-server.onrender.com (Render, free, Singapore), and the live site gets that address from the GitHub Actions variable `SERVER_URL`. A push to main updates both.

New in 0.20.0: monsters that notice, hear, think, talk and pretend to be dead; nobody in the building for the first 45 seconds, only glimpses;
new roars, steps and voices; taser, foam gun and landmines; dearer and weaker guns; cans that burst; the wall hop; snow piles; the Styx through the middle and
Charon catching you; new insides for lockers and vents; a training room, posters, a new van, a happy Norm and Miss Hatch the intern; readable writing; a playlist at headquarters.
The arcade is a camera game: sit at the monitors, keep an eye on Barnaby, read the vault's code, spend one battery on it all. An index in the menu, four contracts on the board,
no more bonuses (set pay plus what is above the quota), rarer artifacts, the computer-or-phone question asked once, and the camcorder look (Settings, Mods).
Earlier versions are in the git log; the reasons are in DECISIONS.md.

## Next
1. David plays it with headphones: is it scary, is it fair? (He has approved the monster sounds, voices and El Sibone's humming from the reel.)
2. A **first playtest** of multiplayer with someone new.
3. Try it on a real iPhone and a real Android.
4. Later: bowling (a thrown friend knocks a monster over), a cart ride, building events (power cut, flooding), revive by dragging, more artifacts, the Grub eating loot.

## Open with David
- Knocked out or pretending: do you want a hint that tells them apart?
- Is it too hard now? A careful bot gets through 92 to 98% of jobs but is hit 3.6 times (was 1.4), and it carries no loot. Barnaby and El Sibone hit most; the Landlord hardly at all.
- The van, Norm and Miss Hatch: right as they are? The Stowaway looks a lot like the film Alien: change the model before this is sold or shown widely?
- Older questions: phone buttons under your thumbs, the four songs of 0.18, the ink at 100%, too dark anywhere, a weak computer to try.
- Guesses to confirm: `docs/GUESSES.md`.

## Known weak spots
- Nobody has played this round. Cutting you off, waiting round corners and guarding have no test of their own.
- In 3 of 10 buildings no glimpse is seen in the first 45 seconds.
- Pretending to be dead uses the kneeling pose, not a body lying flat.
- Speed is measured on an M1 Max only. Multiplayer is tested over the internet with bots from one place, not yet with real people in different homes.
- Render's free plan held 60 steps a second for five minutes with four bots (2026-12-31); two crews at once is untested. About a quarter of a second between a key press and the server's answer. Its 5 GB of traffic a month is about 15 hours of four-player play. It sleeps after 15 quiet minutes and takes about a minute to wake.
- The trailer still has the old sounds.
- The arcade's shutters are a panic button: a test player hardly gains by them. If nobody looks at Barnaby he takes 80 to 190 seconds to come.

## Unfinished (not faked anywhere)
Voice, stamina, fog and light beams, and everything under Next.
