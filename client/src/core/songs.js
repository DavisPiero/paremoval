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
