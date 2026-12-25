# PAREMOVAL: state

_Updated 2026-12-25 (Phase 4, "the job", built and merged)._

## Where we are
Live at https://davispiero.github.io/paremoval/ (published from main). A whole job can be played:
headquarters, take a contract, drive, loot a house, hospital, building site, tunnel or graveyard,
avoid or trap the monster, load the van, get paid, buy upgrades. Alone it works everywhere. In a
crew it works on this Mac; **the live site has no multiplayer until the server is put online**.

## Next
1. David plays three or four jobs alone, then answers the questions below.
2. **First playtest:** somebody who has never seen it. Where did they first get stuck?
3. David: put the server online when ready (free Render account; steps in server/README.md).
4. Then: sound, and the van ride you can walk about in.

## Open with David
1. **Podge.** He is our own character instead of a Minion. Do you like him? What would you change?
2. **Monsters.** Which one is scary, which is just annoying? Too fast, too slow?
3. **Money.** Is the quota (about 40% of the loot) too easy alone?
4. **Camera.** Is the run, slide and landing motion right now, or too much? (`camera-feel.js`, top)
5. **VHS effect.** Right amount? (`uVhs` in `post.js`)
6. Friends pass through each other. Keep, or bump bellies?

## Guesses (until David confirms)
- Podge's design and all hats, faces and hair. All five monsters: looks, names, rules, speeds.
- Prices, loot values, danger levels, bonuses. Three knock-outs lose the contract; each costs $150.
- Carry 3 weight, slower when loaded. Empty catalysts: 1 per job. First aid: 2 per job.
- The zapper: 4 s of charge, fills slowly. A beaten monster lies still for 9 s.
- Entrance room is safe. Solo money is saved in the browser. Losing a contract costs nothing more.
- Falling doesn't hurt. Shafts are 12 to 16 m, one per building, with a prize on top.

## Known weak spots
- Monster difficulty has only been tested by bots and staged scenes, never by a person.
- Speed is measured on an M1 Max only, not on an ordinary laptop.
- Multiplayer is tested with faked delay on one computer, not over the real internet.
- Everything outdoors is still walled rooms with an open sky, not open ground.

## Unfinished (not faked anywhere)
Sound of any kind, voice, the van ride (it is a screen for now), more weapons, stamina, settings menu.
