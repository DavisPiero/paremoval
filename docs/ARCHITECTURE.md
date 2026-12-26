# PAREMOVAL: architecture and plan

> **The phase plan in section 5 was replaced on 2026-12-25.** The current one is in SPEC.md.
> The technical sections still hold, but the capture beam is no longer the core mechanic.

Written 2026-12-24 in answer to section 18 of BRIEF.md. Plain language first; the
technical words are in brackets for whoever builds it.

## 1. The shape of the thing

```
 GitHub Pages (free, static)              Game server (Node.js, free host that sleeps)
 ┌─────────────────────────┐   wss://     ┌──────────────────────────────────┐
 │ client: Three.js page   │◄────────────►│ Socket.IO: lobbies, room codes   │
 │  - draws everything     │  inputs up,  │ runs the SAME simulation code    │
 │  - plays sound          │  state down  │  (shared/sim) as the boss of     │
 │  - predicts own player  │              │  players, objects, creatures     │
 │  - runs shared/sim too  │              │ relays voice "handshakes"        │
 └───────────┬─────────────┘              └──────────────────────────────────┘
             │  voice goes player-to-player (WebRTC), never through our server,
             └──── except through a TURN relay when home routers block it.
```

**One simulation, three places.** All game rules (movement, physics, later
creatures, captures, loot) live in `shared/sim/`, which never touches Three.js,
the screen or the network. The same files run:

1. in the browser, for single-player and to predict your own movement instantly;
2. on the server, as the authority in multiplayer;
3. in Node benches (`npm run bench`), so we can measure feel as numbers.

This is the brief's "single-player uses the same systems as multiplayer", taken
literally. A bonus: **single-player works on GitHub Pages with no server at all**,
so the game is playable even when the server is asleep or down.

## 2. How GitHub Pages and the server work together

- GitHub Pages serves only files: HTML, JavaScript, models, sounds. It cannot run
  a server. The built client (`npm run build` → `dist/`) goes there.
- The multiplayer server is a separate Node.js program on a host that runs
  programs. **Decision (David, 2026-12-25): free hosting only; the server going to
  sleep is fine.** Recommendation: Render's free web service (supports Socket.IO).
  It sleeps after about 15 minutes with nobody connected and takes up to a minute
  to wake, so the client must say "Waking the server, this can take a minute"
  instead of looking broken. Single-player never needs the server, so it is
  never affected.
- The client finds the server through one setting, `VITE_SERVER_URL`, set per
  build in a `.env` file (see `.env.example`). No server address is written
  anywhere in the code.
- Pages is `https://`, so the server must be `https://`/`wss://` too (browsers
  block mixing). Both recommended hosts give that for free. The server must also
  allow the Pages address (CORS).
- Microphones only work on `https://` pages or `localhost`, so voice works on
  Pages and in local testing, not from a plain IP address.

The repo is public (David, 2026-12-25), and the game is live at
https://davispiero.github.io/paremoval/. `.github/workflows/pages.yml` builds and
publishes it on every push to main; the build's server address comes from the
repository variable `SERVER_URL` (Settings → Secrets and variables → Actions → Variables).

## 3. Technical problems I can see coming

Ranked by how much they could hurt.

1. **Holding and carrying things over the network.** R.E.P.O.-style carrying
   only feels good if the object in your hands moves the instant you move. If the
   server is the only one simulating it, everything you carry lags by your ping.
   Plan: the server stays the authority, but the client predicts the object it
   is holding and gets corrected gently. Prototype this early (Phase 3) with one
   box, because the whole game rests on it.
2. **The capture beam is the core of the game and the biggest design unknown.**
   The roadmap doesn't reach it until Phase 7, after the truck and procedural
   levels. If the tug-of-war isn't fun, we find out very late. Recommendation: a
   rough capture-beam test against one dumb creature in a hand-built room right
   after multiplayer works (see the plan below).
3. **The Imitator vs "do not record voice".** Copying a player's voice means
   capturing some of it. The cleanest honest version: keep the last few seconds
   of each voice only in memory on the listener's own computer, never saved,
   never sent anywhere, and play a distorted snippet back from the creature's
   position. That's still "capturing" in a sense, so it needs your call, plus a
   settings switch to turn it off. Not needed before Phase 7.
4. **Voice through Web Audio has a known Chrome quirk.** Remote WebRTC audio only
   flows into Web Audio if it's also attached to a muted `<audio>` element.
   Known fix, but it's the kind of thing that costs a day if you don't know it.
5. **TURN relays.** About 1 in 5 home connections can't connect player-to-player
   and need a relay. Free only: a hosted free tier (metered.ca or Cloudflare's
   free allowance); the server hands out short-lived logins so they never sit in
   the client code. If a free tier runs out, those players lose voice but can
   still play.
6. **"Behind a wall" muffling.** Casting rays through the level for every pair of
   players every frame is wasteful. Plan: use the room graph the generator
   already knows (same room = clear, next room = muffled, further = quiet), plus
   one ray a few times a second.
7. **Ragdolls on four screens.** Real ragdolls are many joints, and keeping them
   identical across clients is expensive. Plan: ragdolls are visual only; each
   client animates its own, and only the body's main position is shared.
8. **Physics doesn't match exactly across machines.** We never rely on two
   computers simulating the same thing identically. The server is the truth;
   clients correct towards it. Level generation is different: it must match
   exactly, so it uses our own seeded random numbers (`seededRandom` in
   `shared/sim/math.js`), never `Math.random`.
9. **Download size.** Rapier ships as a 1.8 MB (compressed) bundle with the
   physics engine embedded. Fine now. Later: switch to the separate `.wasm`
   build and load levels and creatures lazily, as the brief says.
10. **Socket.IO is TCP**, so one lost packet holds up the ones behind it. For
    four co-op players on reasonable connections that's acceptable. If it ever
    shows, state can move to a WebRTC data channel without changing game code.

## 4. Missing systems the brief doesn't cover

These will be needed. Most need a design call from you when we get there.

- **Getting hurt, getting downed, being revived, everyone dying.** What happens
  when a creature wins? Can a downed player be carried to the truck? (R.E.P.O.'s
  carry-the-head idea is the kind of funny we want, but we need our own version.)
- **Mission fail and the risk/reward of staying.** Is there a timer, a rising
  threat, a "the building wakes up" moment? The brief says "decide whether to
  leave or stay" but nothing pushes players to leave.
- **Whose company is it?** Money and upgrades must be saved somewhere. Until
  accounts exist: the host's browser keeps the company save, and everyone plays
  in the host's company. Accounts and a database only if we need them.
- **Settings menu**, key rebinding, mouse sensitivity, volume sliders.
- **First-time player onboarding.** A new player needs to learn the beam, the
  trap and carrying without reading a manual. Headquarters can double as the
  tutorial space.
- **Version check.** A player with an old cached client joining a newer server
  must get "please refresh", not strange bugs.
- **Joining mid-mission.** Allowed (spawn at the truck) or not?
- **Friendly fire and griefing.** Can you beam your friends? (Probably yes,
  because it's funny, but with limits.)
- **Subtitles or visual cues for important sounds**, so the horror still works for
  someone playing quietly.
- **Where sound comes from.** Synthesised in code, recorded by you, or CC0
  libraries? NIGHTSHIFT used all three under rules; same here?

## 5. Development plan

The brief's nine phases, kept in order, with three changes (marked ★). Each phase
ends with something you can play and a test that proves it.

| Phase | What you can do at the end | How we know it works |
|---|---|---|
| **1. Foundation** (done) | Walk, sprint, jump around a grey test yard in first person | movement bench (13 checks), headless smoke test, F3 panel |
| **2. Character and room** | See your smiling hoodie guy (in a mirror/third-person check), pick his colour, walk a lit test room with a door | screenshots against your reference, bench still passes |
| **3. Multiplayer** | 4 browsers in one room via a room code, see each other move, leave and rejoin. ★ Plus: one physics box everyone can push, pick up and throw | 4-bot headless test with fake lag; measured correction size |
| ★ **3.5 Capture-beam test** | Beam one simple creature in a hand-built room and drag it into a trap, with a friend | play it; if it's not fun, we redesign now, not in Phase 7 |
| **4. Voice** | Talk to friends; quieter with distance, muffled behind walls | real test with 4 people on different internet connections |
| **5. Truck** | Ride in the dark truck with rain and passing lights, arrive at a mission | 20–35 s travel measured; all four arrive together |
| **6. Procedural buildings** | A new house every mission from rooms, doors, props, loot | the same seed gives the same building on every client (checked by a test) |
| **7. Creatures and combat** | Investigate, find, weaken and capture a creature | creature bench: capture time with 1, 2 and 4 bots |
| **8. Extraction and progression** | Full loop: HQ → contract → truck → mission → back → shop | a bot plays a whole loop |
| **9. Polish** | More creatures, places, sound, settings | FPS on every quality level measured on your machine |

★ **First playtest:** after Phase 3.5, put it in front of one person who has never
seen it (Arlo?) and ask where they first got stuck.

## 6. Folder structure

The brief's structure, with folders created only when they have real code in them
(git can't store empty folders, and empty folders pretend to be progress).

```
client/            the browser game (Vite serves and builds it)
  index.html
  src/core/        config and URL switches, renderer and graphics presets, fixed-step loop
  src/input/       keyboard and mouse → one input command per tick
  src/scenes/      draws a level from its box list
  src/ui/          start overlay, F3 performance panel, styles
  public/          models, textures, sounds, fonts (later)
shared/            runs in the browser AND on the server; no Three.js, no DOM
  constants/       tick rate, movement numbers
  schemas/         the input command (what the client sends the server)
  sim/             physics loading, the simulation, player movement, maths, seeded random
  levels/          the Phase 1 test yard (colliders and visuals from one list)
server/            the multiplayer server (see server/README.md)
tools/             move-bench.mjs, smoke.mjs
docs/              this file
```

Still to come, when their phase arrives: `client/src/{characters,multiplayer,voice,
creatures,equipment,environments,procedural,audio,systems}`,
`server/src/{network,lobbies,sessions,missions,creatures,physics,progression,database}`,
`shared/network-events`.
