# How a monster is made

Each one is a file in `art/creatures/`: its proportions, skeleton, clay, hard parts, and its own clips. No two share a skeleton or a walk.

    sh art/run.sh yeti            all of it: clay, clean mesh, three levels of detail, picture, skeleton, clips (25 to 100 s)
    sh art/run.sh yeti clips      only the movement again (3 s)
    node tools/monster-shot.mjs yeti turn,clips,walk,run,black     look at it (`all black`: every outline side by side)
    node tools/monster-game.mjs yeti                               the same one in the running game: noticing, doorway, trap, scare
    node tools/monster-cost.mjs [/old/copy] [low|high]             what four of them cost to draw and move

- Blender runs without a window, with its own empty settings; it never opens other projects. `art/clay.py` models, `art/motion.py` moves, `art/build.py` bakes and exports, `tools/pack-monsters.mjs` packs into `client/public/monsters/`. The `.blend` files land in `art/blend/` (git-ignored; open them to look).
- Faces -z, right hand +x, metres. Soft parts that touch at rest grow together: keep hands 5 cm off the body, and use a `cut` for things that open.
- `c.how` says how it carries itself: weight, turning, which joints look at you, how it ducks under a door (2.2 m).
- `client/src/scenes/monsters.js` picks the clip for a state (`DOES`, `INSTEAD`), then adds what a clip cannot know: where you are, doorways, floor, momentum, hanging cloth and hair. Far away it is a simpler mesh and moves less often.
- The outline test comes first: if two are alike in black, change the proportions, not the surface.
- David's own pictures (`Reference/`, never published) win over anything found online.
