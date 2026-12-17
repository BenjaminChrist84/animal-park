// Difficulty steps of the frog's tune game (see "Difficulty step" in GLOSSARY.md).
// The step sets the target length of the tune, how many little frogs sing, and
// how quickly the big frog plays.

export const MIN_STEP = 1;
export const MAX_STEP = 8;

// The tune grows to 3 tones on step 1 and two more on every step after it.
export function targetLength(step) {
  return 2 * step + 1;
}

// Few frogs for the small steps, more later: 3, 3, 4, 4, 5, 5, 6, 6.
export function frogCount(step) {
  return Math.min(6, 3 + Math.floor((step - 1) / 2));
}

// Milliseconds from one tone of the big frog to the next: calm at first, a bit quicker later.
export function toneGapMs(step) {
  return Math.round(820 - (step - 1) * 40);
}

// Step 1 is reached only by stepping down: 4 years (and younger) start on step 2.
export function startStepForAge(age) {
  const clamped = Math.min(10, Math.max(4, Math.round(age)));
  return clamped - 2;
}

// The frog's step rule, like the rabbit's: up after a completed round with at most
// one mistake, the same with more mistakes, down when the child stopped mid-round.
export function stepChange({ completed, mistakes }) {
  if (!completed) return -1;
  return mistakes <= 1 ? 1 : 0;
}
