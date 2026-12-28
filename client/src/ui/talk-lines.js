// What Miss Hatch and Norm say. Nothing here decides anything: talk.js shows it, sim/errands.js
// has the rules. Every list is walked through in turn, so nobody hears the same thing twice in a row.
// She is the intern: young, quick, delighted to have a job here at all. He has forty years behind him
// and is glad of every face that comes back. Neither of them ever gets you down.
export const HELLO = {
  hatch: ['Hi! You are the new crew! I made you a file! It has a sticker on it!', 'I am so glad somebody came back. I mean came. Came in. Welcome!'],
  norm: ['Well, look at you! New faces! Come in, come in, mind the wet bit.', 'I am Norm. I do the floors. Forty years, and I still get excited when that door goes up.'],
};
export const FIRST = {
  hatch: ['I am Hatch! Miss Hatch, on the door sign. I am the intern. I am also all of Access Control. It is a small department.', 'So! Some buildings have a room that is not on the plan. How good is that? The door takes a hall pass, and I am allowed to give you ONE. Here! It opens one door!', 'You can earn more by fetching me things. It is not a bribe, I checked. There is a form and it is MY form.'],
  norm: ['Now and then I spot something in the paperwork that I used to own, or would love to. You find it, I pay for it, everybody is happy.', 'I have forty years of tips in a sock. What would I spend it on, if not on you lot?'],
};
// By how the last job went. The first that fits is used.
export const AFTER = {
  hatch: {
    lost: ['You came back! That is the main thing! It is literally the first box on the form!', 'No goods, no quota, but SO many steps. I counted. You should be proud.', 'Okay, that one went badly. I have filed it under "Practice". Next one is the real one!'],
    left: ['One of you is still out there! It is fine! I sent a postcard!', 'You went out as a group and came back as an anecdote. I love anecdotes!'],
    good: ['QUOTA! I rang the bell! We do not have a bell! I rang something!', 'You filled the lift! I did a little run round the desk. Do not tell me I run indoors.', 'That was amazing. I wrote "amazing" in the file, and then I underlined it, and then I went through the paper.', 'I told the hat department about you. They read my reports now! They have a waiting list for you!'],
    none: ['First day! Mine was Tuesday! It is going to be great!', 'No accidents yet! Shall I put up a sign? We have a sign!'],
  },
  norm: {
    lost: ['Rough one? Sit down, sit down. You are home, that is what counts. The van I can clean.', 'I lost a whole floor once. Number nine. Turned up in the end, happy as anything. So will your luck.'],
    left: ['One short tonight? They always turn up. I keep a plate warm. It is the wrong plate, but it is warm.', 'I got left behind once. Lovely week. Do go and fetch them, though.'],
    good: ['There they are! All your arms on, and pockets full! Did my heart good to hear that lift.', 'Listen to that van creak! That is the sound of a proper haul. Well done, well done.', 'The hat people came down in person to ask your size. Forty years, never seen them smile before.', 'I would clap, but there is the mop. Hold the mop. There. Bravo!'],
    none: ['Your first day! Oh, I envy you. You still get to see it all for the first time.', 'There is coffee in the lounge. It is from Tuesday, but it was a very good Tuesday.'],
  },
};
// Small talk. day: only from that day on.
export const CHAT = {
  hatch: [
    ['Have you tried the training room? I did the loop in nine seconds! Then I did it with my eyes open!', 'happy'], ['Nothing that hunts goes into a locked room. They respect a door! Is that not the sweetest thing?', 'smile'], ['This is my third coffee. The first two are still working. I can hear colours!', 'whee'],
    ['Do not feed the elevator. I fed the elevator. We are friends now, but do not.', 'sneaky'], ['The sign says days without an accident. I am in charge of the number! It has been very easy so far!', 'happy'], ['If you get locked in, just open the door! From the inside it is free! I tested it! Twice! By accident!', 'smile'],
    ['Someone LIVES in the lost property room. I left him a biscuit. He left me a biscuit back. It is the same biscuit.', 'happy'], ['Day {day}! That is the longest anyone has stayed since I started! I made you a badge! It is still wet!', 'happy', 4],
  ],
  norm: [
    ['I mopped this bit yesterday, and it said thank you. Lovely floor, this.', 'happy'], ['I named every monster on that poster wall. The one that eats people is Kevin.', 'happy'], ['Do try the sofa. I warmed it up for you.', 'smile'], ['Miss Hatch is a marvel. I was that quick once. Then I sat down, in 1986.', 'smile'],
    ['If the lights go out in there, stand still and think of soup. Works every time. Tomato, if you can.', 'smile'], ['Sometimes I waltz with the mop when nobody is looking. She leads.', 'happy'], ['They offered me retirement. I said, and miss you lot coming home? Not for all the carpet in the world.', 'smile'], ['Day {day}! I baked a cake. It did not go well, so I baked it again. Third floor smelled wonderful.', 'happy', 6],
  ],
};
export const WAITING = { hatch: ['Any luck? No? That is okay! I believe in you SO much!', 'I cleared a whole drawer for it! I drew a little outline!'], norm: ['No hurry at all. Half the fun is looking forward to it.', 'Still out there, is it? Then it is having an adventure. Good for it.'] };
export const DONE = { hatch: ['That is everything for today! Come back tomorrow! I will be here! I am always here!', 'Nothing on the list! I have NEVER had nothing on the list! I am going to frame it!'], norm: ['Nothing I need today. I have a mop, a tune, and good company. Rich man, me.', 'All done for today, bless you. Go and have a run round the training room, while your knees still like you.'] };
export const YES = { hatch: ['YES! Okay! It has a yellow claim tag on it. Bring it up in the elevator, in the cart or in your beam. I already put the address on your board!'], norm: ['Would you? You are a treasure. It has a yellow tag on it. Put it in the elevator and it is as good as home. The address is on the board.'] };
export const NO = { hatch: ['Totally fine! I will ask again! I am very good at asking again!'], norm: ['Right you are. It will keep, and so will I.'] };
export const DROP = { hatch: ['That is okay! Giving up is just finishing early!'], norm: ['Not to worry. You came back, and that is worth more than any old thing of mine.'] };
export const PASSES = ['Rooms that are not on the plan! About one building in two has one. Look for a yellow and black door with a slot. You cannot miss it. I missed it, but you cannot!', 'One pass opens one door, for all of you. The things in there are better than the things outside, and they do not count for your quota. Take them anyway! I would!'];
