# PAREMOVAL: Master Game Development Brief

> **Superseded in part (2026-12-25).** David set a new direction: parkour movement, quota and
> loot first, trapping monsters in a catalyst, and a squishy hazmat man instead of the
> smiling hoodie character. SPEC.md wins wherever the two differ.

The original brief, kept word for word (2026-12-24). SPEC.md is the short working
version; where they differ, SPEC.md and DECISIONS.md say why.

You are the lead game developer, technical architect, gameplay designer and 3D artist responsible for developing a browser-based multiplayer horror action comedy game called PAREMOVAL.
Your task is to help design and build a fully playable 3D game using HTML, CSS, JavaScript, Three.js and supporting technologies.
The finished game will be hosted on GitHub Pages, with a separately hosted multiplayer backend.
This is a long-term project. Prioritise solid architecture, performance, maintainability and enjoyable gameplay over rushing out a large collection of unfinished features.
Do not attempt to build the entire game in one enormous response. Develop it in carefully planned, playable milestones.

## 1. GAME OVERVIEW
Name: PAREMOVAL
Genre: Multiplayer horror / action / comedy / physics-based extraction.
Players: 1–4 players.
Perspective: First-person.
Platform: Desktop browser initially.
Technology:
- HTML
- CSS
- JavaScript
- Three.js
- Node.js
- Socket.IO
- WebRTC
- Rapier.js
- Web Audio API

Hosting:
- GitHub Pages for the game client.
- Separate Node.js hosting for the multiplayer server.
- External database for persistent accounts and progression when required.

Core premise
You and your friends own a small, questionable paranormal removal company.
Your job is to investigate haunted properties, locate supernatural creatures, fight them, capture them and transport them back to your company truck.
You operate out of an old work truck and accept increasingly dangerous contracts.
Every successful mission earns money, which can be spent on equipment, weapons, upgrades and company improvements.
The game should combine:
- Cooperative exploration.
- Physics-based interactions.
- Horror encounters.
- Combat.
- Creature hunting.
- Extraction.
- Loot collection.
- Funny multiplayer situations.
- Long-term progression.

The main gameplay inspiration is R.E.P.O., particularly its physics-based interactions, cooperative chaos, extraction gameplay and proximity voice chat.
Other tonal and gameplay references include Content Warning, Bigfoot and RV There Yet.
These are references for general gameplay principles, not assets or designs to copy. PAREMOVAL must develop its own visual identity, creatures, mechanics and personality.

## 2. VISUAL IDENTITY
The visual direction is extremely important.
We want a distinctive combination of:
- Cartoon-like characters.
- Detailed, atmospheric environments.
- Horror lighting.
- Industrial equipment.
- Ridiculous character proportions.
- Genuinely unsettling creatures.
- Dark humour.

The characters should look almost absurdly out of place in their surroundings.

Player characters
Use the supplied character reference image as the primary visual reference.
Characters should resemble the weird, elongated, permanently smiling cartoon humanoid shown in the reference.
Important characteristics:
- Elongated, unusual head shape.
- Tiny black dot eyes.
- Large open smiling mouth.
- Simple cartoon hands.
- Slightly awkward proportions.
- Oversized hoodie.
- Simple dark trousers.
- Short, slightly ridiculous limbs.
- Simple, recognisable silhouette.

They should look slightly stupid and awkward, not like conventional cute mascots.

Character customisation
For the initial version, players can ONLY customise their character colour.
All characters share the same:
- Geometry.
- Proportions.
- Animations.
- Clothing design.

Colour should be changed through material properties rather than creating separate character models.
Future updates may introduce hats and additional cosmetics, but do not implement a complicated cosmetic system in the initial version.

Character animation and physics
Characters should have exaggerated physical movement.
Include:
- Loose arm swinging.
- Slight head wobble while walking.
- Bouncy movement.
- Squash and stretch when landing.
- Exaggerated knockback.
- Ragdoll reactions.
- Funny grabbing and dragging animations.
- Slightly delayed head movement when turning.

The characters should be amusing to watch even when doing ordinary things.

## 3. THE MAIN GAMEPLAY LOOP
The core gameplay loop is:
1. Players gather at company headquarters.
2. Players purchase and equip equipment.
3. The host selects a contract.
4. Everyone enters the company truck.
5. The travel phase begins.
6. The next environment is generated.
7. Players enter the location.
8. Players investigate paranormal activity.
9. Players locate and confront creatures.
10. Players weaken and capture creatures.
11. Players collect valuable objects.
12. Players extract their captured creatures and loot.
13. Players return to headquarters.
14. Rewards are calculated.
15. Players purchase upgrades and begin another contract.

The gameplay should create unpredictable cooperative situations.
Avoid repetitive encounters where players simply shoot enemies until they disappear.

## 4. PROCEDURAL ENVIRONMENTS
One of the most important technical and design decisions is procedural environment generation.
We do NOT want a massive open world.
Instead, missions should consist of relatively small, interconnected stages made from modular rooms.
The game should be able to generate a practically unlimited variety of missions using a finite collection of assets.

Environment types
Potential locations include:
- Suburban houses.
- Abandoned hotels.
- Warehouses.
- Industrial facilities.
- Office buildings.
- Underground facilities.
- Hospitals.
- Schools.
- Shops.
- Remote cabins.

Each environment should have its own room styles, props, lighting and atmosphere.

Room generation
Create a modular room generation system.
Rooms should connect through doors, corridors and other connecting spaces.
The generation system should support:
- Different room layouts.
- Random room connections.
- Randomised props.
- Randomised furniture placement.
- Different lighting configurations.
- Locked rooms.
- Secret areas.
- Loot locations.
- Creature spawn locations.
- Environmental hazards.

Use predefined room templates and modular assets rather than attempting to procedurally model entire buildings.

Performance
Only nearby rooms should need full simulation.
Distant rooms should have simplified or inactive physics and AI.
Use deterministic procedural generation with a shared mission seed so every multiplayer client sees the same environment.
The server should control the mission seed and important generation parameters.

## 5. THE COMPANY TRUCK
The truck is an important part of the game's identity.
It acts as the transportation system between headquarters and missions.
We do NOT want actual driving gameplay.
We also do NOT want to render an external driving environment.

Travel phase
The truck is a separate, lightweight Three.js scene.
Players should be able to:
- Walk around inside the truck.
- Interact with each other.
- Inspect equipment.
- View the upcoming contract.
- Use the radio.
- Throw small objects.
- Sit in different seats.

The truck interior should feel like a cramped, slightly rundown work vehicle.
Include:
- Passenger seats.
- Equipment storage.
- Rear cargo area.
- Dashboard.
- Radio.
- Mission display.
- Company branding.
- Small decorative details.

Windows
The windows must be extremely dark and heavily tinted.
There must be NO visible outdoor scenery.
No roads, trees, buildings, terrain or external environments.
Instead, create the illusion of travelling through darkness using:
- Nearly black tinted glass.
- Subtle animated rain droplets.
- Occasional water streaks.
- Soft passing white and amber lights.
- Faint interior reflections.
- Occasional brief light flashes.

The passing lights should be abstract animated effects, not actual rendered streetlights.

Truck movement
The truck should have:
- Gentle suspension movement.
- Slight camera shaking.
- Occasional stronger bumps.
- Subtle side-to-side rocking.
- Braking movement when arriving.

No vehicle physics or driving mechanics.

Loading
The truck should remain reusable between missions.
When a contract begins:
1. Load the travel scene.
2. Display the destination and contract information.
3. Begin the travel animation.
4. Generate the mission environment in the background.
5. Transition to the mission once ready.

Target travel duration: approximately 20–35 seconds.

## 6. GHOST HUNTING AND INVESTIGATION
Players should not always know what creature they are dealing with.
They must investigate their surroundings.

Paranormal evidence
Examples include:
- Furniture moving.
- Strange sounds.
- Flickering lights.
- Floating objects.
- Footprints appearing in dust.
- Unusual temperature readings.
- Strange markings.
- Objects disappearing.
- Doors opening by themselves.

Investigation equipment
Potential equipment:
- EMF detector: Detects nearby paranormal activity.
- Thermal scanner: Detects unusual temperature signatures.
- UV flashlight: Reveals supernatural markings.
- Audio recorder: Detects unusual sounds.
- Camera: Records evidence and potentially reveals hidden entities.

Investigation should be useful but not mandatory for every encounter.

## 7. COMBAT AND CAPTURE SYSTEM
This is the defining gameplay mechanic.
Players should not simply kill ghosts.
They need to weaken, restrain and physically capture them.

Main capture weapon
Create an industrial-looking paranormal containment device.
It fires an energy beam that attaches to supernatural creatures.
When connected:
- The creature is pulled towards the player.
- Its movement becomes restricted.
- Its stability decreases.
- The player must maintain the beam.

Creatures can fight back by:
- Pulling players towards them.
- Breaking the beam.
- Throwing objects.
- Charging players.
- Grabbing players.
- Escaping when restraint is lost.

The capture mechanic should feel physical and chaotic.

Capture equipment
- Paranormal capture beam.
- Energy net.
- Containment trap.
- Portable containment device.

Defensive equipment
- Electric stun baton.
- Flash devices.
- Salt launcher.
- Decoy speakers.

Investigation equipment
- EMF detector.
- Thermal scanner.
- UV flashlight.
- Audio recorder.
- Camera.

Equipment should be purchasable, upgradeable and physically represented in the game world.

Containment process
A standard capture should involve:
1. Locate the creature.
2. Weaken or destabilise it.
3. Attach a capture beam.
4. Deploy a containment trap.
5. Pull the creature towards the trap.
6. Secure the containment device.

Some creatures should require multiple players to capture.

## 8. CREATURE DESIGN
Creatures are central to the experience.
Avoid generic zombies and conventional fantasy monsters.
Each creature should have a distinct personality, appearance, movement style and encounter mechanic.

Potential starting creatures:
- The Imitator: Copies player voices, hides around corners and attempts to separate the team.
- The Heavy: A large aggressive entity that charges players and throws objects.
- The Collector: Steals equipment and hides it throughout the building.
- The Ceiling Crawler: Moves across ceilings and attacks from above.

Every creature should have:
- Unique AI behaviour.
- Unique movement.
- Unique attack patterns.
- Capture resistance.
- Distinct audio.
- Different reactions to equipment.

Avoid making difficulty simply a matter of increasing enemy health.
Introduce creatures that change how players approach encounters.

## 9. PHYSICAL EXTRACTION AND LOOT
Capturing creatures is only half the job.
Players need to transport their captured entities back to the truck.
Containment devices should have physical weight.
Some creatures may require multiple players to carry.
Containers should be capable of:
- Being dropped.
- Being damaged.
- Being dragged.
- Being physically moved.
- Losing containment integrity.

Some creatures may attempt to escape.
Buildings should also contain valuable objects.
Potential loot:
- Antiques.
- Electronics.
- Paranormal artefacts.
- Research documents.
- Rare collectibles.
- Equipment components.

Players should decide whether to leave safely or risk staying longer for additional rewards.

## 10. MISSION DIFFICULTY AND PROGRESSION
There should be no fixed final level.
The game uses a procedural contract progression system.
Difficulty should influence:
- Number of creatures.
- Creature aggression.
- Creature combinations.
- Room count.
- Environmental hazards.
- Equipment requirements.
- Haunting intensity.
- Potential rewards.

Use difficulty brackets to introduce new challenges.
Higher difficulty should introduce more complex encounters, not simply stronger enemies.

Mission modifiers
Potential modifiers:
- Power outage.
- Heavy paranormal fog.
- Unstable property.
- Multiple infestations.
- Equipment interference.
- Locked exits.
- Unusual weather conditions.
- Increased creature aggression.

Multiple modifiers can appear together.

Special contracts
Introduce occasional special missions:
- Emergency contracts.
- Multiple simultaneous infestations.
- Corporate contracts.
- Unknown entities.
- Rare creature encounters.
- High-risk extraction operations.

Progression
Players earn money from completed contracts.
Money can be spent on:
- New equipment.
- Weapon upgrades.
- Capture device upgrades.
- Improved containment.
- Better protective equipment.
- Company improvements.

Keep progression rewarding without making early equipment completely useless.

## 11. MULTIPLAYER
Multiplayer must be designed into the architecture from the beginning.
Do not build a single-player game and attempt to add multiplayer later.
Support 1–4 players.
Single-player must use the same underlying gameplay systems as multiplayer.

Architecture
The client uses Three.js and JavaScript.
The multiplayer backend uses:
- Node.js.
- Socket.IO.

The server should be authoritative over important game state.
The server manages:
- Player session state.
- Player positions and movement validation.
- Important physics interactions.
- Creature AI state.
- Mission objectives.
- Inventory.
- Captures.
- Loot.
- Rewards.
- Mission generation seed.

Clients handle:
- Rendering.
- Local camera.
- Visual effects.
- Animation presentation.
- Audio presentation.
- Interpolation.

Avoid transmitting unnecessary visual information.

Lobby system
Implement:
- Private lobbies.
- Room codes.
- Four-player maximum.
- Character colour selection.
- Ready-up system.
- Host-controlled contract selection.
- Player joining and leaving.
- Reconnection support.

Players should spawn together at headquarters.

Multiplayer physics
Important interactions must remain synchronised.
Examples:
- Picking up objects.
- Carrying containment devices.
- Opening doors.
- Using equipment.
- Grabbing creatures.
- Moving furniture.
- Deploying traps.

Avoid independently simulating important shared objects on every client without authoritative reconciliation.

Disconnections
Support temporary disconnections.
Players should be able to reconnect to their existing session when possible.
If someone permanently leaves, their equipment should drop and the remaining players should be able to continue.

## 12. PROXIMITY VOICE CHAT
Voice chat is an essential feature.
Use WebRTC for real-time voice communication.
Use Socket.IO for signalling and session coordination.
For the initial four-player version, a peer-to-peer mesh is acceptable, with STUN and TURN support.

Voice behaviour
Implement:
- Microphone permissions.
- Push-to-talk.
- Optional open microphone.
- Microphone selection.
- Microphone volume.
- Incoming voice volume.
- Individual player mute.
- Voice chat toggle.

Proximity voice
Voice volume must depend on the distance between players.
- Nearby players sound clear.
- Distant players become quieter.
- Players in other rooms sound muffled.
- Players behind walls have reduced volume.
- Very distant players become inaudible.

Use the Web Audio API for:
- Spatial positioning.
- Distance attenuation.
- Filtering.
- Muffled audio.
- Directional voice.

Players inside the truck should be able to communicate clearly.

Radio equipment
Radios should eventually be purchasable equipment.
They can extend communication range and allow players to communicate over longer distances.
Radio audio should have a compressed, slightly distorted sound.

Horror integration
Voice chat can occasionally interact with horror mechanics.
Potential ideas:
- Creatures imitating player voices.
- Radio interference.
- Distorted communication.
- Paranormal audio disruptions.

These effects should be occasional and carefully implemented.
Do not constantly interfere with players' ability to communicate.
Do not record or store voice conversations.

## 13. PHYSICS AND AUDIO
Use Rapier.js for physics.
Use physics selectively.
Physics-enabled:
- Players.
- Creatures.
- Equipment.
- Doors.
- Movable furniture.
- Containment devices.
- Important loot.

Static geometry:
- Walls.
- Floors.
- Ceilings.
- Most decorations.

Use object pooling where appropriate.
Audio should be an important part of the horror atmosphere.
Include:
- Environmental ambience.
- Footsteps.
- Creature sounds.
- Equipment sounds.
- Distant noises.
- Impacts.
- Radio effects.
- Voice chat.

Avoid relying excessively on visual jumpscares.

## 14. PERFORMANCE REQUIREMENTS
This is a browser game.
Performance must be treated as a core design requirement.
The game should run smoothly on reasonably capable desktop computers.
Prioritise:
- Low-poly geometry.
- Reusable assets.
- Shared materials.
- Instanced meshes.
- Frustum culling.
- Baked lighting where appropriate.
- Limited real-time shadows.
- Compressed textures.
- GLB assets.
- Draco or Meshopt geometry compression.
- KTX2/Basis texture compression.
- Efficient physics.
- Limited active AI.
- Room-based loading.
- Asset caching.
- Lazy loading.
- Object pooling.

Do not load every environment and creature asset at startup.
Do not simulate distant rooms unnecessarily.
Provide Low, Medium and High graphics settings.
Include a development FPS counter and performance diagnostics.
Avoid unnecessarily expensive post-processing effects.
Aim for a stable 60 FPS on capable desktop hardware, while allowing lower-end devices to reduce visual settings.

## 15. CODE ARCHITECTURE
Keep the project modular.
Do not put the entire game in one JavaScript file.
Suggested structure:

```
/paremoval
  /client
    /src
      /core /scenes /characters /multiplayer /voice /physics /creatures
      /equipment /environments /procedural /audio /ui /systems
    /public
      /models /textures /audio /fonts
  /server
    /src
      /network /lobbies /sessions /missions /creatures /physics /progression /database
  /shared
    /constants /schemas /network-events
  index.html
  package.json
  README.md
```

You may adjust this structure when technically necessary, but keep responsibilities clearly separated.
Use ES modules.
Keep shared game rules and network schemas consistent between client and server.
Never hardcode production server URLs throughout the project. Use configuration variables.

## 16. DEVELOPMENT ROADMAP
Build PAREMOVAL in the following stages.
Do not skip ahead without establishing a working foundation.

PHASE 1: PROJECT FOUNDATION
- Initialise the project.
- Set up Three.js.
- Set up the development server and build system.
- Establish the folder structure.
- Create a basic game window.
- Implement mouse movement and first-person camera.
- Implement basic player movement.
- Establish performance monitoring.

Deliverable: A working first-person browser prototype.

PHASE 2: CHARACTER AND ENVIRONMENT
- Create the smiling player character based on the supplied reference.
- Implement colour selection.
- Implement character movement and basic animations.
- Create a modular room system.
- Build a small test environment.
- Add basic lighting and atmosphere.

Deliverable: A playable character exploring a basic environment.

PHASE 3: MULTIPLAYER FOUNDATION
- Set up the Node.js server.
- Implement Socket.IO.
- Implement private lobbies.
- Implement room codes.
- Synchronise player movement.
- Support four players.
- Implement colour selection and player spawning.
- Test joining, leaving and reconnecting.

Deliverable: Four players can join the same environment and see one another moving correctly.

PHASE 4: VOICE CHAT
- Implement WebRTC.
- Set up STUN and TURN configuration.
- Implement microphone permissions.
- Implement push-to-talk.
- Implement proximity audio.
- Implement directional sound.
- Implement wall muffling.
- Test with four real players on separate internet connections.

Deliverable: Functional four-player proximity voice chat.

PHASE 5: THE TRUCK
- Create the truck interior.
- Implement player interaction.
- Add the dark tinted windows.
- Implement rain effects.
- Implement abstract passing lights.
- Add truck shaking.
- Add the destination display.
- Implement mission transitions.

Deliverable: A working multiplayer travel phase.

PHASE 6: PROCEDURAL ENVIRONMENTS
- Build modular room templates.
- Implement room connections.
- Implement deterministic generation.
- Add furniture and props.
- Implement nearby-room activation.
- Add loot placement.
- Add mission modifiers.

Deliverable: Multiple playable procedural environments.

PHASE 7: CREATURES AND COMBAT
- Implement creature AI.
- Create the first creature.
- Implement investigation equipment.
- Implement the capture weapon.
- Implement creature resistance.
- Implement physical combat.
- Implement containment traps.
- Synchronise everything in multiplayer.

Deliverable: A complete playable ghost-hunting encounter.

PHASE 8: EXTRACTION AND PROGRESSION
- Implement physical extraction.
- Implement loot collection.
- Implement mission rewards.
- Create headquarters.
- Implement the equipment shop.
- Implement upgrades.
- Implement contract progression.

Deliverable: A complete gameplay loop.

PHASE 9: POLISH AND EXPANSION
- Add additional creatures.
- Add environment variety.
- Add sound design.
- Add additional equipment.
- Improve animations.
- Add graphics settings.
- Optimise performance.
- Improve UI.
- Test multiplayer stability.

## 17. IMPORTANT DEVELOPMENT INSTRUCTIONS
These instructions take priority throughout development.
Do not overcomplicate the first prototype.
Build a small, working game before expanding it.
Do not create placeholder systems that pretend to work.
If a feature is not implemented, clearly identify it as unfinished.
Do not replace functional code with simplified mock-ups without explaining why.
Do not create unnecessary dependencies.
Do not introduce complicated systems before their prerequisites are working.
Test each milestone before moving on.
When modifying existing code, preserve working systems and avoid unnecessary rewrites.
When a bug appears, investigate the actual cause rather than repeatedly rewriting unrelated code.
Keep the game playable after every major development stage.
Prioritise multiplayer compatibility when designing gameplay systems.
Do not sacrifice performance for unnecessary visual complexity.
If a technical decision is uncertain, explain the options and recommend the most practical approach.

## 18. YOUR FIRST TASK
Before writing large amounts of code:
1. Analyse this entire design brief.
2. Identify potential technical problems.
3. Recommend the final technology architecture.
4. Confirm how GitHub Pages and the separate multiplayer backend will work together.
5. Identify any important missing systems.
6. Present a practical development plan.
7. Establish the initial project structure.

Then begin PHASE 1.
Do not attempt to implement all nine phases immediately.
Your immediate goal is to establish a clean, scalable foundation for PAREMOVAL.
Remember: We are building a game, not a technical demonstration. Every system should eventually contribute to making the game fun to play with friends.
