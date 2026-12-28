// What the clever monsters say out loud. The simulation picks the moment and the line (so the whole
// crew hears the same one), the client plays the recording `<kind>Say<Moment><number>`, for example
// lodgerSayLocker2. Made by tools/build-voices.mjs. A new line goes at the END of its list.
//   spot: it has just seen you. hunt: it is after you. locker: it knows you are in there. search: it is looking.
//   noise: it heard something. lost: you got away, for now. loose: out of a trap, or out of the can.
//   risen: it was never dead. hit: it has just got you. dark: said to nobody in particular, from far off.
export const VOICES = {
  lodger: { // El Sibone: old, dry, patient, amused. Whistles first.
    spot: ['There you are.', 'I have been counting your steps.', 'Run. I like it when they run.'],
    hunt: ['You are getting tired. I am not.', 'I can hear your heart from here.', 'Every door leads back to me.'],
    locker: ['You thought you could hide from me?', 'Do you think I am a fool?', 'I can smell you through the door.', 'Knock, knock.', 'That is my locker you are standing in.', 'Shall I open it? Or will you?'],
    search: ['I know you are in here.', 'Come out. I only want your bones.', 'You breathe very loudly.'],
    noise: ['Clumsy.', 'I heard that.', 'Put it down. It is not yours.'],
    lost: ['I will wait. I am good at it.', 'You have to come out some time.'],
    loose: ['Did you think that would hold me?', 'I have been in better cages.'],
    risen: ['Were you going to leave without saying goodbye?', 'You should have checked.'],
    hit: ['One more for the sack.', 'Shh. Shh. Nearly over.'],
    dark: ['I counted four of you. Now I count again.', 'One of you is walking behind the others.'],
  },
  matron: { // The Matron: kind, clipped, a bedside voice that is wrong underneath.
    spot: ['There is my patient.', 'You are out of bed.', 'Oh, you are bleeding. Good.'],
    hunt: ['Hold still. This will hurt.', 'Do not run. You will open the stitches.', 'The doctor is not coming.'],
    locker: ['Visiting hours are over.', 'I can hear you holding your breath. Count to ten for me.', 'Patients do not belong in cupboards.'],
    search: ['Time for your medicine.', 'Nobody leaves without a signature.', 'Where does it hurt?'],
    noise: ['Quiet on the ward.', 'Somebody is awake.'],
    lost: ['I will be back to check on you.', 'Rest now. While you can.'],
    loose: ['That was very naughty.', 'Restraints are for patients.'],
    risen: ['No pulse. I never had one.', 'You did not check my chart.'],
    hit: ['There. That will not heal.', 'Just a little scratch.'],
    dark: ['Bed nine is empty again.', 'Next, please.'],
  },
  clown: { // Mister Jolly: sing-song, delighted, and suddenly not.
    spot: ['Peekaboo!', 'A volunteer! We have a volunteer!', 'I see you, I see you, I see you.'],
    hunt: ['Do not make me chase you. I love to chase you!', 'Smile! Smile! SMILE!', 'Nobody leaves before the ending.'],
    locker: ['Is there room in there for two?', 'Knock, knock. Say who is there. Say it.', 'That is where I sleep.'],
    search: ['Ready or not.', 'Warm. Warmer. Warmer.', 'I will find your funny bone.'],
    noise: ['Was that a laugh? Was that a laugh?', 'Somebody dropped a clue!'],
    lost: ['Encore! Encore!', 'You are no fun. I will make you fun.'],
    loose: ['Ta-da!', 'And for my next trick.'],
    risen: ['Got you! Oh, your face!', 'I died. Did you clap?'],
    hit: ['Why are you not laughing?', 'That is the punchline.'],
    dark: ['Who wants a balloon?', 'I know a joke about you.'],
  },
  landlord: { // The Landlord: huge, slow, polite, certain. A voice under the floor.
    spot: ['You are late.', 'Thief.', 'Everything you are holding is mine.'],
    hunt: ['You signed. You all signed.', 'Put it back.', 'There is no door here that I did not hang.'],
    locker: ['You are behind on the rent for that box.', 'I own the walls. I own the door. I own you.', 'You think that is a hiding place? It is a filing cabinet.'],
    search: ['I will have an inspection.', 'I can feel you walking on my floors.', 'Nobody lives here for free.'],
    noise: ['Careful with that.', 'What have you broken?'],
    lost: ['I have forever. How long have you got?', 'It goes on your account.'],
    loose: ['You cannot evict me.', 'That trap was mine as well.'],
    risen: ['I do not end. I am renewed.', 'You will find that in the small print.'],
    hit: ['Paid.', 'That is the interest.'],
    dark: ['Collection day.', 'Someone is in arrears.'],
  },
  mascot: { // Uncle Barnaby: a cheerful worn-out tape of a mascot, and under it, somebody who is trapped in there.
    spot: ['Hey there, birthday friend!', 'I remember you.', 'You left me in here.'],
    hunt: ['Nobody came. Nobody came for me.', 'Come and join the party!', 'It is so dark inside him.'],
    locker: ['Hide and seek is my favourite.', 'I hid too. Nobody ever found me.', 'I can see your lights.'],
    search: ['Come out and play.', 'We are still singing. Can you hear us?', 'He will not let me stop.'],
    noise: ['Is somebody there? Please?', 'Uncle Barnaby heard that!'],
    lost: ['Do not leave me alone again.', 'The party never ends.'],
    loose: ['You cannot switch us off.', 'It hurts when he moves.'],
    risen: ['We always come back.', 'I have died before. It did not help.'],
    hit: ['Now you can stay too.', 'Happy birthday.'],
    dark: ['Stop looking at the cameras.', 'I want to go home.'],
  },
  exhibit: { // The Exhibit: once a man, now half dinosaur. Few words, forced through the wrong throat.
    spot: ['Meat.', 'I see. I see you.', 'Not. In. Glass.'],
    hunt: ['Run. Run. Run.', 'I was a man.', 'Hungry. So long. Hungry.'],
    locker: ['Tin. Soft inside.', 'Smell you. In there.', 'Open. Or I open.'],
    search: ['Where. Where.', 'Little. Warm. Thing.', 'They looked at me. Now I look.'],
    noise: ['Hear that.', 'There.'],
    lost: ['Not far. Never far.', 'Remember. Your smell.'],
    loose: ['No more cages.', 'Broke it. Break you.'],
    risen: ['Not. Extinct.', 'Slept. Long time. Not dead.'],
    hit: ['Kill. No. No. Sorry.', 'Mine.'],
    dark: ['Please do not touch the exhibits.', 'My name was. My name was.'],
  },
};
export const TALKERS = Object.keys(VOICES);
export const voiceFile = (kind, moment, n) => `${kind}Say${moment[0].toUpperCase()}${moment.slice(1)}${n}`;
