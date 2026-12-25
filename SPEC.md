# PAREMOVAL: spec

The short working version of BRIEF.md. If this and the brief disagree, this wins, and
DECISIONS.md says why.

## What makes it fun
1. **Chaos with friends.** The best moments are four idiots failing together: someone
   drops the creature's container down the stairs while another is screaming in proximity
   chat. Every system should make more of these moments, not fewer.
2. **Catching is a tug-of-war, not a shooting gallery.** You weaken a creature, latch a
   beam on, and physically haul it into a trap while it fights back. It should
   usually need two people and go wrong in funny ways.
3. **Everything has weight.** Carrying, dropping, throwing, dragging. Objects and bodies
   react physically and a bit too much.
4. **Scary, then funny, then scary.** Real dread from light, sound and creatures that
   change how you play, broken by your own ridiculous smiling characters.
5. **Greed versus safety.** One more room might mean more loot or a dead team. Leaving is
   always a choice.
6. **Every building is new.** The same rooms reshuffled with new layouts, props, lights and
   creature mixes, so you never learn a map by heart.

## How it should feel to move (Phase 1, measured by `npm run bench`)
- Walk 4.2 m/s, sprint 6.6 m/s. You reach full speed in about a tenth of a second and stop
  in under 20 cm: responsive, not floaty.
- Jump clears a 1 m crate. Gravity is stronger than real life, so jumps are short and snappy.
- You walk up steps up to 30 cm and slopes up to 45° without jumping, and slide along walls
  instead of sticking to them.
- A little forgiveness: a jump still works for 0.1 s after you walk off a ledge, and a jump
  pressed just before landing still happens.

## Not building
- An open world, or any outdoor scenery seen from the truck.
- Driving, or vehicle physics.
- Anything that needs paid hosting or paid services.
- Cosmetics beyond character colour (for the first version).
- Mobile, touch or gamepad (desktop browser first).
- Accounts or a database until progression needs them.
- Recording or storing voice, ever.
- Difficulty that is only bigger health bars.
