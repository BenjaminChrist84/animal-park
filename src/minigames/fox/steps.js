// Difficulty steps of the fox's maths mini-game (see "Difficulty step" in GLOSSARY.md).
// 1 count 1–5, 2 count 1–10, 3 plus to 5, 4 plus to 10, 5 minus within 10,
// 6 plus/minus within 20, 7 plus/minus within 100, 8 tables 2/5/10,
// 9 all tables 1–10, 10 division without remainder mixed with multiplication.

export const MIN_STEP = 1;
export const MAX_STEP = 10;

const START_STEP_BY_AGE = { 4: 1, 5: 2, 6: 3, 7: 5, 8: 6, 9: 8, 10: 8 };

export function startStepForAge(age) {
  const clamped = Math.min(10, Math.max(4, Math.round(age)));
  return START_STEP_BY_AGE[clamped];
}
