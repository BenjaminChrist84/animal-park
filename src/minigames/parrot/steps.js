// Difficulty steps of the parrot's words-in-the-practice-language mini-game
// (see "Difficulty step" in GLOSSARY.md). Every step uses the owl's picture words.
// A word is "easy" when it sounds and looks almost the same in German and Swedish
// (Banane, banan) and "hard" when it does not (Schmetterling, fjäril).
//
//   step  choices  words
//   1     3        easy
//   2     3        any
//   3     4        any
//   4     4        hard
//   5     6        hard
//
// The age adds to every step: from 6 the word is also shown written, from 8 half
// of the tasks go the other way (see tasks.js).

export const MIN_STEP = 1;
export const MAX_STEP = 5;

export const STEP_SETTINGS = {
  1: { choices: 3, words: 'easy' },
  2: { choices: 3, words: 'any' },
  3: { choices: 4, words: 'any' },
  4: { choices: 4, words: 'hard' },
  5: { choices: 6, words: 'hard' },
};

const START_STEP_BY_AGE = { 4: 1, 5: 1, 6: 2, 7: 2, 8: 3, 9: 3, 10: 4 };

export function startStepForAge(age) {
  const clamped = Math.min(10, Math.max(4, Math.round(age)));
  return START_STEP_BY_AGE[clamped];
}
