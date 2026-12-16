// Difficulty steps of the owl's letters-and-words mini-game (see "Difficulty step" in GLOSSARY.md).
// 1 hear a first letter, pick the picture; 2 see a picture, pick its first letter;
// 3 read a short word, pick the picture; 4 see a picture, pick the word;
// 5 missing letter in a short word; 6 missing letter in a longer word;
// 7 spell a short word from its letters; 8 spell a longer word, with extra letters.

export const MIN_STEP = 1;
export const MAX_STEP = 8;

const START_STEP_BY_AGE = { 4: 1, 5: 2, 6: 3, 7: 4, 8: 5, 9: 6, 10: 7 };

export function startStepForAge(age) {
  const clamped = Math.min(10, Math.max(4, Math.round(age)));
  return START_STEP_BY_AGE[clamped];
}
