// Everything Charon says. The recordings are made from these very lines (tools/speak.mjs), so what you
// read is what you hear: change a line and rebuild it with `node tools/build-sounds.mjs 'charon*'`.
// He is one of us, more or less: a robot, cheerful and polite, in the worst place there is.
export const CHARON = {
  greet: ['Hello, friend! Sit down, sit down. No charge today.', 'Welcome aboard! Mind the hands. They only want to say hello.', 'Good evening! You are early. Most people are.', 'Oh, a living one! How lovely. Please, take a seat.'],
  depart: ['Off we go! Please keep your arms inside the boat.', 'All aboard the only ferry with a hundred percent of its passengers.', 'Here we go! Next landing in a moment.'],
  ride: ['On your left, fire. On your right, more building.', 'If you see something you like, just take it. Nobody ever came back for it.', 'I used to work in removals too. It is very steady work.', 'Lovely and warm today, is it not?', 'I have rowed this river ten thousand years. I still wave at everyone.', 'Please do not feed the hands.'],
  arrive: ['Here we are! Step out, or stay for the next one.', 'This is a landing. Mind the gap. It is lava.', 'We have arrived! Five stars would be very kind.'],
  leave: ['Goodbye! Do come again. Everyone does.', 'Take care out there. I mean that.'],
  coming: ['I am on my way! Please do not swim.', 'Coming, coming! Wait right there.'],
  fallen: ['Oh dear. That was not the boat.', 'Oh no! I always say, please wait for the ferry.'],
  monster: ['Do not look now, but somebody is behind you. In the boat, please!', 'Oh, it is him again. Quickly, sit down!'],
  idle: ['No hurry. I have all the time there is.', 'The boat is free, if you are going round.', 'Hello! It is only me. I am the friendly one.'],
};
// One long list: a line's number is its number in the recording.
export const CHARON_LINES = Object.values(CHARON).flat();
export const firstOf = (kind) => { let n = 0; for (const [k, list] of Object.entries(CHARON)) { if (k === kind) return n; n += list.length; } return -1; };
// How often he speaks. gap: s between any two lines (longer than the longest). again: s before the same kind. near: m, who hears and reads him.
export const TALK = { gap: 5.6, near: 15, close: 8, again: { greet: 0, depart: 25, ride: 9, arrive: 12, leave: 12, coming: 10, fallen: 8, monster: 30, idle: 55 } };
