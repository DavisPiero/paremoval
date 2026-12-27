// What Miss Hatch and Norm say. Nothing here decides anything: talk.js shows it, sim/errands.js
// has the rules. Every list is walked through in turn, so nobody hears the same thing twice in a row.
export const HELLO = {
  hatch: ['Name? No, do not tell me. I have it here. I have had it here since before you applied.', 'No running. No sliding. No climbing on the furniture. How is the job?'],
  norm: ['Oh. You are new. Or I am old. It is one of those.', 'I am Norm. I do the floors. At night. It is always night, have you noticed that?'],
};
export const FIRST = {
  hatch: ['Hatch. Miss Hatch. Access Control. If it is locked, that is me.', 'Now and then one of our buildings has a room that is not on the plan. The door takes a hall pass. Here is one. ONE. It is good for one door.', 'You want more, you do me a small favour now and then. That is not a bribe. There is a form.'],
  norm: ['People leave things behind in buildings. I miss them. The things, mostly.', 'I have some money put by, forty years of it. I would sooner have my things. Perhaps you could look.'],
};
// By how the last job went. The first that fits is used.
export const AFTER = {
  hatch: {
    lost: ['I have filed your last job under "Weather".', 'No goods, no quota, and mud on my corridor. Two of those I can forgive.', 'They tell me you came back without anything. Including your dignity. Sign here.'],
    left: ['You left a colleague behind. There is a fee for that. There is also a form.', 'You went out as a group and came back as an anecdote.'],
    good: ['Quota met. I have looked for the mistake. I will keep looking.', 'You filled the lift and nobody ran. I was told nobody ran.', 'Adequate. I have put an exclamation mark behind it in the file.', 'Good work gets noticed, you know. The hat department reads my reports. They read nothing else.'],
    none: ['You have not been anywhere yet. Best record in the company.', 'No accidents today. It is early.'],
  },
  norm: {
    lost: ['Heard you had a bad one. I cleaned the van. I did not ask what that was.', 'You lose some. I lost a whole floor once. Number nine. Still looking.'],
    left: ['One short, coming home. I set the table for all of you anyway.', 'You forgot somebody. It happens. They forgot me for a year.'],
    good: ['You are back. All your arms on. That is nice.', 'Good haul, they say. The hat people came down to ask your size. They never come down.', 'I heard the lift from here. It sounded heavy. That is the good sound.', 'You did well. I would clap, but there is the mop.'],
    none: ['First day? Keep to the walls. No. Not those walls.', 'Coffee is in the lounge. It is from Tuesday. It does not say which one.'],
  },
};
// Small talk. day: only from that day on.
export const CHAT = {
  hatch: [
    ['The thing in the shop asked me for a hall pass. I asked it for a surname. We have reached an understanding.', 'stern'], ['Nothing that hunts goes into a locked room. They respect a door. More than I can say for some.', 'calm'], ['I had a legs department once. Budget cuts. I find the wheels more punctual.', 'calm'],
    ['Do not feed the elevator.', 'stern'], ['The sign says "days since last accident". It does not say whose days.', 'calm'], ['If you find yourself locked in, simply open the door. From the inside it is free. I am strict, not a monster.', 'smile'],
    ['Somebody has been in the lost property room. Somebody LIVES in the lost property room.', 'stern'], ['Day {day}. You have outlasted the previous crew by all of them.', 'calm', 4],
  ],
  norm: [
    ['I mopped this bit yesterday. It mopped back.', 'gloom'], ['Never look in the bucket when it is quiet.', 'gloom'], ['There are twelve monsters on that poster wall. I count them every night. Some nights there are eleven.', 'scared'], ['You can sit on the sofa, you know. Nobody does. It gets lonely.', 'gloom'],
    ['I had a dream that I went home. Awful. Carpets everywhere.', 'gloom'], ['Miss Hatch is all right, underneath. Underneath there are wheels.', 'smile'], ['If the lights go out in there, stand still and think of soup. It does not help. But, soup.', 'calm'], ['Day {day}. I had a plant that lasted that long.', 'smile', 6],
  ],
};
export const WAITING = { hatch: ['Still looking? It will not come by post.', 'I have left a gap for it in the drawer. The gap is judging you.'], norm: ['No hurry. I have been waiting for longer than that for a bus.', 'Not yet? No. Well. I will be here. That is rather the problem.'] };
export const DONE = { hatch: ['That will be all for today. Come back tomorrow. Walk.', 'Nothing today. I am enjoying the drawer.'], norm: ['I do not need anything today. It is an odd feeling. I may sit down.', 'Nothing today, thank you. I am happy. This is what it looks like.'] };
export const YES = { hatch: ['Splendid. It wears a yellow claim tag. Bring it up in the elevator, in the cart or in your beam. And I had the address put on your board.'], norm: ['Would you? It has a yellow tag on it. I tie them on in my sleep. Put it in the elevator and it is as good as home. The address is on the board.'] };
export const NO = { hatch: ['Noted. With the time.'], norm: ['No. No, of course. I will just stand here, then.'] };
export const DROP = { hatch: ['Giving up is also a decision. A small one.'], norm: ['That is all right. It has been lost before. It is good at it.'] };
export const PASSES = ['Rooms that are not on the plan. About one building in two has one. The door is yellow and black, with a slot, and you cannot mistake it for anything reasonable.', 'One pass opens one door, for all of you. What is in there is better than what is outside, and nothing in there counts on your quota. Take it anyway.'];
