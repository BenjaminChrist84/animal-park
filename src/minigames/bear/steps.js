// Difficulty steps of the bear's Connect Four (see "Difficulty step" in GLOSSARY.md).
// The board grows from "three in a row" on a small board to the classic 7x6 game,
// and the bear plays ever more cleverly. On the first steps it warns the child
// when it could win with its next disc.

export const MIN_STEP = 1;
export const MAX_STEP = 8;

// bear: how the bear chooses (see ai.js); depth: how far it looks ahead.
export const STEP_SETTINGS = {
  1: { columns: 5, rows: 4, connect: 3, bear: 'playful', hints: true },
  2: { columns: 5, rows: 4, connect: 3, bear: 'wins', hints: true },
  3: { columns: 6, rows: 5, connect: 4, bear: 'wins', hints: true },
  4: { columns: 6, rows: 5, connect: 4, bear: 'blocks', hints: true },
  5: { columns: 7, rows: 6, connect: 4, bear: 'blocks', hints: false },
  6: { columns: 7, rows: 6, connect: 4, bear: 'thinks', depth: 2, hints: false },
  7: { columns: 7, rows: 6, connect: 4, bear: 'thinks', depth: 4, hints: false },
  8: { columns: 7, rows: 6, connect: 4, bear: 'thinks', depth: 6, hints: false },
};

const START_STEP_BY_AGE = { 4: 1, 5: 2, 6: 3, 7: 4, 8: 5, 9: 6, 10: 7 };

export function startStepForAge(age) {
  const clamped = Math.min(10, Math.max(4, Math.round(age)));
  return START_STEP_BY_AGE[clamped];
}
