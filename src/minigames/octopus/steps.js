// Difficulty steps of the octopus maze (see "Difficulty step" in GLOSSARY.md):
// the maze grows, and from step 4 on pearls must be collected before the goal.

export const MIN_STEP = 1;
export const MAX_STEP = 8;

export const STEP_SETTINGS = {
  1: { width: 3, height: 3, pearls: 0 },
  2: { width: 4, height: 4, pearls: 0 },
  3: { width: 5, height: 5, pearls: 0 },
  4: { width: 5, height: 5, pearls: 2 },
  5: { width: 6, height: 6, pearls: 3 },
  6: { width: 7, height: 7, pearls: 3 },
  7: { width: 8, height: 8, pearls: 4 },
  8: { width: 9, height: 9, pearls: 5 },
};

const START_STEP_BY_AGE = { 4: 1, 5: 2, 6: 3, 7: 4, 8: 5, 9: 6, 10: 7 };

export function startStepForAge(age) {
  const clamped = Math.min(10, Math.max(4, Math.round(age)));
  return START_STEP_BY_AGE[clamped];
}
