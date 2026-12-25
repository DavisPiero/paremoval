# PAREMOVAL: spec

The short working version. If this and BRIEF.md disagree, this wins, and DECISIONS.md
says why. Direction set by David on 2026-12-25.

**A horror action parkour survival simulator.** You work for a failing paranormal removal
company. Make the quota by grabbing valuables from haunted buildings, or make a fortune by
beating a monster and trapping it.

## What makes it fun
1. **Moving is a joy.** Slide, vault, climb, dive under a table. David's word is *shmoovment*. Escaping is a skill.
2. **Chaos with friends.** The best moments are four idiots failing together. Every system
   should make more of these.
3. **You can fight back.** Harder than running, but a trapped monster pays insanely well.
4. **Scary, then funny, then scary.** Dread from the dark, broken by jiggly fat men in
   hazmat suits.
5. **Greed versus safety.** Leaving is always a choice.
6. **Every building is new.** Unlimited, generated, never learned by heart.

## A mission
1. **Headquarters:** contract board (pick a randomly made mission), lockers (customise your
   character), shop (weapons, upgrades, medkits).
2. **Van ride, 30 seconds:** nobody drives, you can't see out much. Mess about while the
   building loads.
3. **The site:** find valuables, meet the quota, survive, extract.
4. **Monsters (optional, big money):** wear one down with weapons, trap it in a
   **catalyst**, then haul the heavy catalyst out.
5. **Back to headquarters** to spend it.

## Movement (numbers in `shared/constants/game.js`, measured by `npm run bench`)
- Walk 4.2 m/s, sprint 6.6 m/s, full speed in a tenth of a second. Jump clears 1 m.
- **Crouch (C):** 0.7 m tall, fits in any gap of 0.8 m. You can't stand up under something.
- **Slide (C while sprinting):** a burst to about 9 m/s that fades over 7 to 8 m, longer
  downhill. Jump out of it and keep the speed.
- **Mantle (hold Space, or press again near a ledge):** up to about 2.5 m from the floor, in one
  curve that starts at the speed you arrive with and gives your run back at the top. Things under
  1.2 m are **vaulted** at full speed with one press. No wall jumping.
- **Slide jump:** hold C through the jump and you stay tucked and land back in the slide.
- **Doors** swing both ways when you walk into them; sprinting throws them open.
- Later: monsters hear sprinting, sliding and landing. Crouching is quiet.

## Buildings
- Boxes of different sizes on a 2.4 m grid: corridors, small rooms, big rooms, tall halls
  with ledges, and one **shaft** 12 to 16 m high that you climb by jump and mantle.
- Extra doors make loops, so a chase rarely dead-ends.
- Furniture is placed by rules, slightly oversized, with gaps to hide in and tops to climb.
- Later: calm near the entrance; better loot and more danger deeper in.

## Look
- Gritty "friendslop": near-dark, murky colour, scratchy surfaces, film grain. **Your
  flashlight is the main light.**
- **The character: Podge.** Pear-shaped, ham-pink, big nose, jug ears, one heavy eyebrow, in a hazmat
  suit. Jiggly. Helmet, face, hair and suit colour are chosen in the locker room.
- **Screens:** green, yellow and white old-computer text with glow; the picture is a worn VHS tape
  that gets worse when something is near.
- R.E.P.O. and Content Warning are the references for mood, feel and structure. Monsters,
  characters, logo and screen design are our own.
- Monsters: many, different per location, each with its own ability and design.

## Phases
| Phase | What you can do at the end |
|---|---|
| 1. Foundation | Walk, sprint, jump (done) |
| 2. Parkour and buildings | Slide and climb through endless dark buildings (done) |
| 3. Podge and multiplayer | Four jiggly friends in one building (built; needs the server put online) |
| 4. The job | Headquarters, contracts, five kinds of place, loot, quota, monsters, catalyst, shop (built). **First playtest** |
| 5. What the playtest says | Fix what confused or bored people. Ridden van trip, sound |
| 7. Voice | Talk to friends nearby |
| 8. More | More monsters, locations, settings |

## Not building
- An open world, driving, or outdoor scenery seen from the van.
- Anything that needs paid hosting or paid services.
- Mobile, touch or gamepad (desktop browser first).
- Accounts or a database until progression needs them.
- Recording or storing voice, ever.
- Difficulty that is only bigger health bars.
