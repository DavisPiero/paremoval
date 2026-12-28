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
3. **You can fight back.** Harder than running, but a trapped monster pays well, if you get it out: a can bursts after 90 seconds unless it is in the elevator.
4. **Scary, then funny, then scary.** Dread from the dark, broken by jiggly fat men in
   hazmat suits.
5. **Greed versus safety.** Leaving is always a choice.
6. **Every building is new.** Unlimited, generated, never learned by heart.

## A mission
1. **Headquarters:** a training room (a loop to run, cardboard monsters to shoot with your own pistol), and three stations, each with its own screen: contract board (four jobs, with the special files cabinet beside it), shop, and your
   locker in a side room (suits, hats, and which guns you pack). The van waits behind the garage door.
2. **Van ride:** you stand in the back while it bumps along. Skip it with E when everyone is ready.
3. **The elevator** takes you down, and is the only way out. The first room is safe.
4. **The site:** hold things in the beam (one at a time, they lag and swing), or fill the
   **cart**. **Q throws** what you carry, further the longer you hold it; heavy things fly less. For about 45 seconds no monster is in the building at all, only glimpses at the end of a hall (David). Then it hunts.
   **Friends too:** pick one up with E, throw them with Q. They can look round and shoot, and jump to wriggle free. Landing never hurts. Shut doors stop anything carried or thrown.
5. **Monsters (optional, good money):** three **traps** each. Stun a monster with whatever you shoot or swing and press E: the trap
   bites, folds up round it into a sealed catalyst, and you carry it out. Or set one anywhere with **T**, with loot beside it
   as bait. **A trap never stuns** (David): a monster that walks in is stuck but at full strength, and tears loose in the end. An alarm
   calls you; stun it with a weapon in time and that same trap closes round it.
   **It may only pretend** (David): shot down on its feet, it can get up again, angrier. Trap it within 3.5 seconds, or it wakes up inside the trap.
6. **Extract:** get the quota into the elevator and pull the lever. It is loud and takes ten
   seconds. **The company keeps the quota** (David): you get a set pay ($300, $450 or $650 by danger) and whatever you bring above it. No bonuses. Anyone left behind costs money. The van home shows your payslip.

## Weapons
- **They must feel like real rounds** (David): bang, kick, shake, empty casings, burns in the wall. Artifacts swing big and land hard; the hammer goes off like a foghorn.
- **Five slots.** Company guns are bought, last for ever and fire bolts of beam from one shared battery: pistol, SMG, shotgun,
  deagle, assault rifle, sniper rifle, minigun. They stun; only a trap wins. Friends get shoved, never hurt. Prices are high on purpose (David).
- **Tools that buy time, not kills:** taser (rigid for 2.5 s), foam gun (stops up a doorway: dirty building foam, never cartoony), landmines (G lays, X sets off all of yours; they hurt you too).
- **Artifacts** are found: one in a building at most, often none, and gone when you leave. "Ancient energy detected" tells you there is one.
  Staff (purple fire), Bone (hit and throw), Long Nail (pins what somebody looks at), Mask (they take you for one of them),
  Trap Launcher, Horn Hammer (deafens), Drill (pick a spot on the map, come up there). Black, white and purple.
- Guns are orange and worn yellow. Green is only for health and screens.

## Monsters
- **Running is the way out, not shooting** (David). On its feet a monster hardly feels a gun; stuck in a trap it does.
- **One monster in a building** (David), except the tunnels: the Grub and the Tunnel Dweller. A harder contract is a higher quota and a cleverer monster, nothing else.
- **They must be the obstacle** (David): really dangerous, never seeming stupid. In the same room with a clear line, you are always seen. Nothing makes them look away on purpose.
- **Hunts and glimpses take turns** (David): a long hunt, then 25 to 50 seconds in which it has left the building and there are only sightings. A gunshot or the lever brings it back.
- **Every noise draws them:** picking up, dropping, doors, landing, lockers, the cart. The blind ones most.
- **Six are clever and speak:** El Sibone, the Matron, Mister Jolly, the Landlord, Uncle Barnaby (a trapped spirit talks through him) and the Exhibit. They check lockers, cut you off, wait round corners, and tear out of a trap in about 5 seconds unless you keep shooting.
- They walk by size: the Grub follows you through the low holes, the others wait outside.
- When one sees you: a short sting and its roar. No bells.
- A locker is safe from all of them but **El Sibone**, who always knows which one you are in (David). He speaks, and you have 2 seconds to burst out. He hums our own songs, off key, and his humming lies: loud and close
  means far away, faint and far off means he is next to you.
- Each has one clear rule, told on the way there.
- With two in a building they **take turns** (David): one hunts, the other keeps its distance and gets ahead of you, then they swap.
- One that you have not seen may creep up behind you. Then the whole place goes silent. That silence is the warning.
- **Foghorn** (building site): deaf, sees far, and his siren sends the others your way. **The Sister** (hospital): nearly blind until she tears her veil off.
  **Uncle Barnaby** (arcade): only moves unseen, stands among harmless ones. **The Rerun** (theatre): climbs out of televisions; hiss is the warning.
  **The Exhibit** (museum): charges straight, turns badly. **The Tunnel Dweller** (tunnels, with the Grub): looking at its red eyes brings it.
  **The Withered Wendigo** (graveyard): smells blood, so the more hurt you are the worse it gets.
- **Mister Jolly** (county fair): waits in the lockers; a tune from one means get away from it. **The Yeti** (snow station): follows your footprints until you climb onto something.
  **The Stowaway** (spaceship): blind, hears everything; crouch or stand still. **The Landlord** (underworld): the fuller your cart, the faster he comes.
- **They play with you** (David: the fear is psychological). Between hunts something picks on whoever is most alone: knocks, steps that walk when you walk,
  a breath at your ear, a door, the lamps (yours too), and above all silence. Most silences end in nothing; some end with one of them behind you when you turn round.
  Playing never hurts anybody: only hunting does.
- The **Matron**'s wounds don't heal: first aid can't bring back health she took, until the job ends or you are knocked out (David). She tears the bandages off her face the first time she sees you (David).

## Movement (numbers in `shared/constants/game.js`, measured by `npm run bench`)
- Walk 4.2 m/s, sprint 6.6 m/s, full speed in a tenth of a second. Jump clears 1 m.
- **The lamp is always on** (David), except inside a locker. There is no key for it.
- **Crouch (C):** 0.7 m tall, fits in any gap of 0.8 m. You can't stand up under something.
- **Slide (C while sprinting):** a burst to about 9 m/s that fades over 7 to 8 m, longer
  downhill. Jump out of it and keep the speed.
- **Mantle (hold Space, or press again near a ledge):** up to about 2.5 m from the floor, in one
  curve that starts at the speed you arrive with and gives your run back at the top. Things under
  1.2 m are **vaulted** at full speed with one press.
- **Wall hop** (David): touch a wall in the air and press Space to push off it. Fits into slide, jump, hop. One wall gives about 1.5 m, never an endless climb.
- **Slide jump:** hold C through the jump and you stay tucked and land back in the slide.
- **Doors** swing both ways when you walk into them; sprinting throws them open.
- Monsters hear sprinting, sliding and landing. Crouching is quiet.
- **Emotes** (David): hold B for the wheel. You see yourself from outside; anything else you do ends it. Six fit on the wheel; you choose them at your locker,
  where you also see each one done. Five dances, each to a song of its own (the theme, disco, electro, hot jazz, mambo), and four gestures. Four are earned: finish a job, trap 2 monsters, finish 5 jobs, earn $10,000.

## Buildings
- Boxes of different sizes on a 2.4 m grid: corridors, small rooms, big rooms, tall halls
  with ledges, and one **shaft** 12 to 16 m high that you climb by jump and mantle.
- Extra doors make loops, so a chase rarely dead-ends.
- **A key room in every building** (David): one big room with architecture and props found nowhere else (`shared/levels/key-rooms.js`).
- **Hatches** (David): some rooms can only be reached through a low hole. You crouch or slide in; only the Grub can follow.
- **Two places have a second floor** (David): the building site (climb the scaffolding) and the county fair (jump off the wheel).
- Furniture is placed by rules, slightly oversized, with gaps to hide in and tops to climb.
- Later: calm near the entrance; better loot and more danger deeper in.

## What each place does (David: known by what you do there, not only by its walls)
| Place | Key room | Its own rule |
|---|---|---|
| House | Seance parlour | The spirit board tells you roughly where the monster is, and tells it where you are |
| Hospital | Operating theatre | IV drips: few, and the only thing that heals what a monster did to you |
| Building site | Scaffolding | A second floor |
| Tunnels | Lost station | The breaker lights every lamp for 11 s, and every monster comes running |
| Arcade | Barnaby's Burrow, ball pit | Security rooms: the cameras calm Barnaby and show the vault's code. Lure, shutters and cameras share one battery; when it is empty, run to the fuse box |
| Theatre | Auditorium | Take the transmitter off the air and the Rerun can't come out for 45 s |
| Museum | Insect hall | Smash the glass for bones worth a lot. Everything within 30 m hears it |
| Graveyard | Chapel | Ring the bell and everything goes there |
| County fair | Ferris wheel | Out of reach up there; jump off at the top to the second floor |
| Snow station | Indoor hill | Sleds, and snowballs: scoop them from a pile of snow, throw with Q |
| Spaceship | The core | Vents: quick, but something may be in there. You see its eyes and have a second to turn back |
| Underworld | The Styx | Runs round it and straight through the middle, with no walls: lava kills you and it. Charon catches you if you jump at his boat, gives free rides and carries what you fish out of the river |

**Special files** (David): places inspired by another franchise are not on the contract board. The cabinet beside it pulls open a drawer with three
files, and each says "Inspired by". So far: arcade (FNAF) and spaceship (Alien). Only the idea is theirs; monsters, names and art are our own.

## Look
- **Pen and ink** (David): heavy cross-hatching that thickens as the light falls, and drawn outlines round everything. Never removed, only
  turned down. Surfaces are halfway between photographed and hand-drawn. Muted colour, deep black beyond the lamp.
- **A cheap old camera** (David): a very slight bulge and colour split. Has a switch.
- **Twelve places nobody can mix up:** county fair of striped canvas under a moon, snow station with drifts and an ice cave, ribbed spaceship with a nest, red rock underworld with coals and chains, arcade with glowing games, red plush theatre with televisions, museum of bones, panelled nicotine house, sick green hospital with a broken hung ceiling, bare-stud building site,
  black brick tunnels with rails, moonlit graveyard with iron railings.
- Gritty "friendslop": near-dark, murky colour, scratchy surfaces, film grain. **The lamp
  on your suit is the main light.** Your hands hold a weapon, never a torch.
- **The character:** a round, plain hazmat suit with two air bottles and a bobbing pink antenna. The front of
  the helmet is a pixel display whose face reacts like a virtual pet. To crouch he sucks his body into the helmet. **No human head, ever** (David). Suit colour and hat are chosen in the locker.
- **Pencil cross-hatching** lies over everything. It is the look of the game (David): never remove it.
- **Light:** real light bounces between surfaces, so a red rug tints the wall beside it.
- **Speed before models** (David): 60 frames a second on a weak computer comes before detail. Only monsters may be detailed.
- **Nothing on screen may make it hard to see** (David): no static, wobble or blur. Danger only
  darkens and reddens the edges.
- **Screens** (David): a bit robotic and pixely, never modern, always legible. Pixel lettering, square corners,
  green, yellow and white. Menus are a list on the left with something alive on the right. Health and power sit at the far left, nothing beside them (David: too much on screen).
- **Settings:** graphics (Low, Medium, High, Ultra, each part can be switched), sound, controls, and
  mods, which change how the picture looks and never the rules. The controls are only shown there.
- **Doors** are drawn by hand, not photographed (David).
- **Sound** does the most scaring (David): analog horror, not retro and not generic screaming. Sudden sirens, warped broadcasts, tape hiss, sudden silence. Loud is a shock, but capped so it can't hurt. Also: every monster can be told by its steps. Real recordings (CC0 only, listed in CREDITS.md) and our own theme song.
- R.E.P.O. and Content Warning are the references for mood, feel and structure. Monsters,
  characters, logo and screen design are our own.
- Monsters: many, different per location, each with its own ability and design.

## Phases
| Phase | What you can do at the end |
|---|---|
| 1. Foundation | Walk, sprint, jump (done) |
| 2. Parkour and buildings | Slide and climb through endless dark buildings (done) |
| 3. Multiplayer | Four jiggly friends in one building (built; needs the server put online) |
| 4. The job | Headquarters, contracts, twelve kinds of place, loot, quota, monsters, catalyst, shop (done) |
| 5. The redo | New character, stations, elevator, cart, beam, trapping, fairer and scarier monsters, van ride, sound (built) |
| 6. First playtest | Fix what confused or bored people |
| 7. Voice | Talk to friends nearby |
| 8. More | More monsters, locations |

## Not building
- An open world, driving, or outdoor scenery seen from the van.
- Anything that needs paid hosting or paid services.
- Gamepad. (Phones and tablets are in since 0.19.0: touch controls, the same game.)
- Accounts or a database until progression needs them.
- Recording or storing voice, ever.
- Difficulty that is only bigger health bars.
