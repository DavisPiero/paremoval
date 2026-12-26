# Work in progress (2026-12-26, eighth session). Branch `session-3-looks-and-sound`

David's orders for this session (his words, all in ONE session, lots of screenshot updates, merge and push by myself when done):
1. Replace ALL sounds with real ones, cart above all. **Built** (`tools/build-sounds.mjs`, `core/sounds.js`, `core/sound.js` rewritten; `core/foley.js` + stations + menu still use old names → rewrite them, delete `synth.js`, redo `sound-bench.mjs`).
2. Theme song for main menu and HQ, Ghostbusters-like, our own tune. **Built** (`tools/build-theme.mjs`); must be hooked up (`getSound().music(level, muffle)`), music slider in settings.
3. Graphics: better textures, modelling, room variation, LIGHTING (everything really responds to light), HQ above all.
4. Mantle animation: arms going out feel stiff.
5. Remodel all five monsters: good geometry, textures, animation. **The Matron rips her face bandages off when she first sees you, horrible face underneath.**
6. Catalysts are now **traps** (T sets one, E picks up, loot beside it is bait; walked into = stuns + alarms and is spent; on a zapped monster it folds into a catalyst round it). Rules **built and tested** (`job.js`, view.traps, view.alarm). Drawing (`scenes/trap.js`) and HUD alarm marker still to do.
Set aside (not asked for any more in this session): bowling, bait noise, cart ride.

Plan for light: photographed materials (Poly Haven, CC0) with normal/roughness; a grid of light probes per place worked out in a web worker (two bounces, `scenes/gi.js`), used by every material; suit lamp bounces off what it hits; ambient occlusion and glow in `post.js`.
Models: Poly Haven glTF (CC0) for HQ and loot; monsters made in Blender by script. Freesound and OpenGameArt forbid robots: do not fetch from them. Sources go in CREDITS.md.
A `vite --open` process on this machine is David's own game: leave it.
