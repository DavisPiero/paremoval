// The songs people dance to. bpm: the dance counts in its beats. bars: how long it goes on before it starts
// again; from: which bar it starts at. Made by tools/build-theme.mjs and tools/build-songs.mjs.
export const SONGS = {
  dance: { file: 'theme', bpm: 115, from: 8, bars: 8 }, // the theme, from where the company's name is sung
  nightshift: { file: 'song-nightshift', bpm: 120, from: 0, bars: 32 },
  error: { file: 'song-error', bpm: 108, from: 0, bars: 32 },
  shuffle: { file: 'song-shuffle', bpm: 168, from: 0, bars: 48 },
  payday: { file: 'song-payday', bpm: 124, from: 0, bars: 32 },
};
export const PAD = 0.05; // s of run-in at the start of every song's file
export const beatOf = (id) => 60 / (SONGS[id]?.bpm || 115); // s

// What the loudspeaker at headquarters plays: everything above and four quiet pieces that nobody dances to (made by tools/build-songs.mjs).
export const PLAYLIST = ['theme', 'song-nightshift', 'song-error', 'song-shuffle', 'song-payday', 'song-onhold', 'song-fourth', 'song-triplicate', 'song-overtime'];
// Which one next: all of them once in an order of their own, then again in another, and never the same one twice running.
// last: what was heard just before it starts. roll: 0..1 by chance.
export function shuffled(list = PLAYLIST, last = '', roll = Math.random) {
  let left = [];
  return () => {
    if (!left.length) { left = [...list]; for (let i = left.length - 1; i > 0; i--) { const k = Math.floor(roll() * (i + 1)); [left[i], left[k]] = [left[k], left[i]]; } if (left[0] === last) left.push(left.shift()); }
    return (last = left.shift());
  };
}
