// The two colleagues at headquarters who are always there, what they want fetched, and what they
// give for it. The rules are in shared/sim/errands.js, what else they say in client/src/ui/talk-lines.js.
export const STAFF = {
  hatch: { name: 'Miss Hatch', post: 'Access Control' },
  norm: { name: 'Norm', post: 'Night shift, facilities' },
};
export const STAFF_IDS = Object.keys(STAFF);
export const PASSES = { first: 1, most: 9 }; // hall passes: one to begin with, and what fits in the drawer
export const SECRET = { loot: 5, worth: 2.2, relic: 0.3, loud: 16 }; // things in a locked room; how much better than outside; that one of them is an artifact; m its door is heard

// One odd thing for every kind of place. pay: { passes, cash, kits }.
//   ask: what they say when they want it. done: when they get it.
export const ERRANDS = {
  teeth: { who: 'norm', site: 'house', name: 'Grandmother\'s other teeth', pay: { cash: 350, kits: 1 },
    ask: 'There is a set of teeth in a glass, in one of the houses. They are my grandmother\'s. Her spare ones. She says they have been talking.', done: 'That is them. Hello, Grandmother. No, they are only a co-worker.' },
  xray: { who: 'hatch', site: 'hospital', name: 'X-ray of somebody still here', pay: { passes: 1 },
    ask: 'The hospital has an X-ray of a member of staff. We do not know which. It would help us a great deal to know which of us has two hearts.', done: 'Thank you. Oh. Oh, that is mine. We will say no more about it.' },
  level: { who: 'norm', site: 'construction', name: 'Left-handed spirit level', pay: { cash: 400 },
    ask: 'I sent an apprentice for a left-handed spirit level once. As a joke. He found one. It is still on the building site, and so is he.', done: 'Look at that. Perfectly level. Whichever way you hold it. I do not like it.' },
  pigeon: { who: 'hatch', site: 'tunnel', name: 'Employee of the month', pay: { passes: 1 },
    ask: 'Our employee of the month for March 1987 is still in the tunnels. A pigeon. Stuffed, before you ask. Decorated. He never once ran in a corridor.', done: 'Sergeant. Welcome home. You see how he stands? That is posture.' },
  gumball: { who: 'norm', site: 'arcade', name: 'Gumball machine, one left', pay: { cash: 400, kits: 1 },
    ask: 'The arcade has a gumball machine with one left in it. I put a coin in when I was nine. I am still waiting. Do not look at the last one for long. It looks back.', done: 'There you are. All these years. I am not going to eat it. We are just going to sit together.' },
  applause: { who: 'norm', site: 'theatre', name: 'Applause sign', pay: { cash: 450 },
    ask: 'They have a sign at the theatre that says APPLAUSE. When it lights up, somebody claps. The theatre has been empty for thirty years.', done: 'I will hang it over the mop cupboard. A man likes to be noticed.' },
  mummycat: { who: 'hatch', site: 'museum', name: 'Mummified cat, purring', pay: { passes: 1 },
    ask: 'The museum has a cat, three thousand years old. It purrs. It is on our payroll as a night watchman, and it has not signed out.', done: 'Good puss. Sign here. A paw is fine. Three thousand years of overtime, I am not doing that sum today.' },
  headstone: { who: 'hatch', site: 'graveyard', name: 'Headstone with a typo', pay: { passes: 1 },
    ask: 'There is a small headstone in the graveyard that reads BELOVED WIFI. I ordered it. I would like it back before the family sees it.', done: 'Beloved wifi. Well. It was down a lot. Into the drawer with it.' },
  duck: { who: 'norm', site: 'fair', name: 'The duck that always wins', pay: { cash: 450 },
    ask: 'Hook-a-duck, at the fair. One duck in there always wins. Whoever hooks it, the duck wins. I want it on our side.', done: 'That is the one. Do not play cards with it. I mean it.' },
  snowman: { who: 'norm', site: 'snow', name: 'Harold', pay: { cash: 400, kits: 1 },
    ask: 'I left my lunch at the snow station in \'94. By now it has a hat, and buttons. It writes to me. His name is Harold. Bring him home.', done: 'Harold! You have not melted a bit. He says you have cold hands. That is a compliment.' },
  houseplant: { who: 'hatch', site: 'ship', name: 'The captain\'s houseplant', pay: { passes: 1 },
    ask: 'The captain of the spaceship left her houseplant behind. It has been in command ever since. It should be relieved. Politely.', done: 'At ease. It wants the window. It always wants the window. Thank you, that will be all.' },
  complaints: { who: 'hatch', site: 'underworld', name: 'Complaints box from downstairs', pay: { passes: 1 },
    ask: 'Our branch downstairs has a complaints box. Nobody has emptied it since the beginning. Fetch it. Do not read them. You are in several.', done: 'Still warm. Let me see. "Too hot." "Too hot." "Too hot." "The coffee."' },
};
export const ERRAND_IDS = Object.keys(ERRANDS);
