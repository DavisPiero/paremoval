// What El Sibone hums: the choruses of our own songs, note for note out of build-theme.mjs and build-songs.mjs, and then what goes wrong.
// [beat, note, length] in sixteenths, an octave or two higher than he can reach (down: so many half notes lower). slow: s a sixteenth.
// off: { which note: how many half notes beside it }, held: { which note: so many times too long }, stop: he breaks off in the last note,
// laugh: and is amused. The bench listens whether it is still the tune.
export const HUMS = [
  { song: 'theme', down: 24, slow: 0.19, notes: [[0, 68, 1.8], [2, 70, 1.8], [4, 72, 3.6], [8, 68, 5], [15, 77, 1.6], [17, 75, 0.8], [18, 77, 2.6], [21, 80, 3.6], [25, 77, 0.8], [26, 75, 0.8], [27, 72, 7]], off: { 10: 1 }, laugh: true }, // Pa-re-mo-val, and its answer: it ends beside the note, and he stays there
  { song: 'theme', down: 24, slow: 0.2, notes: [[0, 72, 0.8], [1, 75, 0.8], [2, 77, 3.4], [6, 82, 1.6], [8, 80, 1.6], [10, 77, 4], [16, 68, 1.8], [18, 70, 1.8], [20, 72, 2]], stop: true }, // Pa-re-mo... and he does not say the rest
  { song: 'nightshift', down: 17, slow: 0.2, notes: [[0, 72, 2.8], [4, 72, 5], [11, 69, 1.8], [13, 66, 1.8], [15, 64, 1.8], [17, 62, 1.8], [19, 64, 6]], held: { 6: 1.3 }, off: { 3: 1 } }, // Night shift, with the strings' answer
  { song: 'nightshift', down: 19, slow: 0.2, notes: [[0, 76, 2.8], [4, 76, 5], [11, 66, 1.8], [13, 69, 1.8], [15, 71, 1.8], [17, 72, 1.8], [19, 74, 2]], stop: true },
  { song: 'error', down: 22, slow: 0.18, notes: [[0, 67, 2.7], [3, 67, 4.6], [9, 71, 2.7], [12, 71, 4.6], [18, 76, 1.6], [21, 76, 0.8], [22, 79, 1.6], [24, 78, 0.8], [25, 76, 2.4], [28, 71, 6]], off: { 9: -1 } }, // Er-ror, er-ror, and the tune of the little speaker
  { song: 'shuffle', down: 26, slow: 0.17, notes: [[0, 74, 1.8], [2, 77, 1.8], [4, 81, 3.6], [8, 80, 1.8], [10, 81, 1.8], [12, 77, 3.6], [17, 74, 1.8], [19, 77, 1.8], [21, 81, 5], [27, 82, 1.8], [29, 81, 6]], off: { 10: -1 } }, // what the xylophone plays, without the xylophone
  { song: 'shuffle', down: 29, slow: 0.17, notes: [[0, 79, 1.8], [2, 82, 1.8], [4, 86, 3.6], [8, 85, 1.8], [10, 86, 1.8], [12, 82, 3.6], [17, 81, 1.8], [19, 79, 1.8], [21, 76, 1.8], [23, 73, 1.8], [25, 69, 6]], held: { 8: 1 }, laugh: true },
  { song: 'payday', down: 26, slow: 0.19, notes: [[0, 71, 2.8], [4, 74, 4.6], [10, 72, 2.8], [14, 72, 4.6], [21, 74, 0.9], [22, 79, 2.4], [25, 78, 0.9], [26, 79, 0.9], [27, 83, 3.4], [31, 79, 2.4]], stop: true, laugh: true }, // Pay day, pay day, and the trumpet
];
