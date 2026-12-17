// Difficulty steps of the beaver's puzzle game (see "Difficulty step" in GLOSSARY.md).
// The step sets how many pieces a picture is cut into, how clearly the finished
// picture shows faintly in the frame, and how many pictures make one round.
//
// A round is about 3 to 5 minutes: three small puzzles, two middle ones or one big one.
// From step 6 on the frame stays empty; only a small "box lid" picture beside it
// shows what the finished picture looks like, as on a real puzzle box.

export const MIN_STEP = 1;
export const MAX_STEP = 8;

// cols x rows: the grid of pieces (the pictures are 4 : 3);
// preview: how strongly the finished picture shows in the frame (0 = not at all);
// puzzles: pictures per round.
export const STEP_SETTINGS = {
  1: { cols: 2, rows: 2, preview: 0.45, puzzles: 3 },
  2: { cols: 3, rows: 2, preview: 0.45, puzzles: 3 },
  3: { cols: 3, rows: 3, preview: 0.3, puzzles: 2 },
  4: { cols: 4, rows: 3, preview: 0.3, puzzles: 2 },
  5: { cols: 4, rows: 4, preview: 0.18, puzzles: 1 },
  6: { cols: 4, rows: 4, preview: 0, puzzles: 1 },
  7: { cols: 5, rows: 4, preview: 0, puzzles: 1 },
  8: { cols: 6, rows: 4, preview: 0, puzzles: 1 },
};

const START_STEP_BY_AGE = { 4: 1, 5: 2, 6: 3, 7: 4, 8: 5, 9: 6, 10: 7 };

export function startStepForAge(age) {
  const clamped = Math.min(10, Math.max(4, Math.round(age)));
  return START_STEP_BY_AGE[clamped];
}

export function settingsFor(step) {
  return STEP_SETTINGS[Math.min(MAX_STEP, Math.max(MIN_STEP, step))];
}

export const pieceCount = (step) => settingsFor(step).cols * settingsFor(step).rows;

// The beaver's step rule, like the rabbit's and the frog's: up after a finished
// round with at most one mistake, the same with more mistakes, down when the
// child stopped in the middle of a round.
export function stepChange({ completed, mistakes }) {
  if (!completed) return -1;
  return mistakes <= 1 ? 1 : 0;
}
