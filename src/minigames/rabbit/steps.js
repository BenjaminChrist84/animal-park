// Difficulty steps of the rabbit's jump-and-run (see "Difficulty step" and "Course" in
// GLOSSARY.md). The layout of a course never changes; the step sets how fast the
// rabbit runs, which holes and traps are there (each has its own first step in
// courses.js) and, from step 5 on (about 8 years), a generous timer.

export const MIN_STEP = 1;
export const MAX_STEP = 8;

// speed: running speed in pixels per second (a tile is 16 pixels).
// timerFactor: the timer is the plain running time times this, plus TIMER_EXTRA_S.
export const STEP_SETTINGS = {
  1: { speed: 76, timerFactor: null },
  2: { speed: 84, timerFactor: null },
  3: { speed: 92, timerFactor: null },
  4: { speed: 100, timerFactor: null },
  5: { speed: 108, timerFactor: 1.7 },
  6: { speed: 116, timerFactor: 1.6 },
  7: { speed: 124, timerFactor: 1.5 },
  8: { speed: 132, timerFactor: 1.45 },
};

const TIMER_EXTRA_S = 15;

const START_STEP_BY_AGE = { 4: 1, 5: 2, 6: 3, 7: 4, 8: 5, 9: 6, 10: 7 };

export function startStepForAge(age) {
  const clamped = Math.min(10, Math.max(4, Math.round(age)));
  return START_STEP_BY_AGE[clamped];
}

// Seconds on the timer for a course of `length` pixels, or null when the step has none.
// Rounded up to whole 5 seconds, so the clock starts on a friendly number.
export function timerSeconds(length, step) {
  const { speed, timerFactor } = STEP_SETTINGS[step];
  if (!timerFactor) return null;
  return Math.ceil(((length / speed) * timerFactor + TIMER_EXTRA_S) / 5) * 5;
}

// The rabbit's own step rule: up after a course with at most one mistake, the same
// after more mistakes, down when the time ran out or the child stopped mid-course.
export function stepChange({ completed, mistakes }) {
  if (!completed) return -1;
  return mistakes <= 1 ? 1 : 0;
}
