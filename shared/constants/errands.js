// The two colleagues at headquarters who are always there, what they want fetched, and what they
// give for it. The rules are in shared/sim/errands.js, what else they say in client/src/ui/talk-lines.js.
export const STAFF = {
  hatch: { name: 'Miss Hatch', post: 'Intern, Access Control' },
  norm: { name: 'Norm', post: 'Night shift, facilities' },
};
export const STAFF_IDS = Object.keys(STAFF);
export const PASSES = { first: 1, most: 9 }; // hall passes: one to begin with, and what fits in the drawer
export const SECRET = { loot: 5, worth: 2.2, relic: 0.3, loud: 16 }; // things in a locked room; how much better than outside; that one of them is an artifact; m its door is heard

// One odd thing for every kind of place. pay: { passes, cash, kits }.
//   ask: what they say when they want it. done: when they get it.
export const ERRANDS = {
  teeth: { who: 'norm', site: 'house', name: 'Grandmother\'s other teeth', pay: { cash: 350, kits: 1 },
    ask: 'There is a set of teeth in a glass, in one of the houses. My grandmother\'s, her spare ones. She says they tell the best jokes, and she wants them back for Sunday.', done: 'That is them! Hello, Grandmother! No, no, this is a friend from work. She says you have a lovely smile.' },
  xray: { who: 'hatch', site: 'hospital', name: 'X-ray of somebody still here', pay: { passes: 1 },
    ask: 'There is an X-ray in the hospital of somebody who works here, and that somebody has TWO hearts! Nobody knows who! I have to know who!', done: 'You got it! Okay, okay, hold it up to the light. Oh. Oh! It is me! That explains the stairs!' },
  level: { who: 'norm', site: 'construction', name: 'Left-handed spirit level', pay: { cash: 400 },
    ask: 'I once sent an apprentice for a left-handed spirit level. As a joke. And he found one! It is still on the building site. I owe that lad a drink.', done: 'Look at that! Perfectly level, whichever way you hold it. I am going to check every shelf in this place.' },
  pigeon: { who: 'hatch', site: 'tunnel', name: 'Employee of the month', pay: { passes: 1 },
    ask: 'The employee of the month for March 1987 is still down in the tunnels! He is a pigeon! He is stuffed, and he has a MEDAL!', done: 'Sergeant! Welcome home! Look how he stands! I am going to stand like that from now on!' },
  gumball: { who: 'norm', site: 'arcade', name: 'Gumball machine, one left', pay: { cash: 400, kits: 1 },
    ask: 'The arcade has a gumball machine with one left in it. I put my coin in when I was nine. I have a very good feeling about this year.', done: 'There you are! Fifty years, and worth every minute. I am not going to eat it. We are going to sit and enjoy each other.' },
  applause: { who: 'norm', site: 'theatre', name: 'Applause sign', pay: { cash: 450 },
    ask: 'The theatre has a sign that says APPLAUSE. When it lights up, somebody claps. In an empty theatre! Is that not the kindest ghost you ever heard of?', done: 'I will hang it over the coffee machine. From now on, every one of you gets a hand in the morning.' },
  mummycat: { who: 'hatch', site: 'museum', name: 'Mummified cat, purring', pay: { passes: 1 },
    ask: 'The museum has a cat that is three thousand years old, and it PURRS! It is on our payroll as a night watchman! I want to meet it so badly!', done: 'Hello, you! Oh, it is dusty. Sign here, a paw is fine. Three thousand years of overtime! We are getting you SO much fish!' },
  headstone: { who: 'hatch', site: 'graveyard', name: 'Headstone with a typo', pay: { passes: 1 },
    ask: 'Okay, so, I ordered a headstone, and I may have typed BELOVED WIFI. It is in the graveyard. Please get it before the family sees it. Please please please.', done: 'Beloved wifi! You are a lifesaver! I am keeping it on my desk. It is honestly how I feel.' },
  duck: { who: 'norm', site: 'fair', name: 'The duck that always wins', pay: { cash: 450 },
    ask: 'Hook-a-duck, at the fair. One duck in there always wins. Forty years I have lost to that duck, and I have never met a better sport. I want it on our team.', done: 'That is the champion! Welcome aboard, old friend. Do not play cards with it, mind. It cleaned me out in \'79.' },
  snowman: { who: 'norm', site: 'snow', name: 'Harold', pay: { cash: 400, kits: 1 },
    ask: 'I left my lunch at the snow station in \'94. By now it has a hat, and buttons, and it sends me a card every Christmas. His name is Harold. Bring him home!', done: 'Harold! You have not melted a bit! Come here! He says you have cold hands. From him, that is love.' },
  houseplant: { who: 'hatch', site: 'ship', name: 'The captain\'s houseplant', pay: { passes: 1 },
    ask: 'The captain of the spaceship left her houseplant behind, and it has been in command ever since! It got PROMOTED! I am an intern and I have so many questions for it!', done: 'At ease! Sir! Madam! It wants the window. You can have MY window! I do not have a window! I will get a window!' },
  complaints: { who: 'hatch', site: 'underworld', name: 'Complaints box from downstairs', pay: { passes: 1 },
    ask: 'Our branch downstairs has a complaints box, and nobody has emptied it since the beginning! I love post! Do not read them, though. You are in several.', done: 'Ooh, still warm! "Too hot." "Too hot." "Too hot." "The intern waved at me and it was nice." I am going to CRY!' },
};
export const ERRAND_IDS = Object.keys(ERRANDS);
