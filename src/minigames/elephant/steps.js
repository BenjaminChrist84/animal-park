// Difficulty steps of the elephant's memory mini-game (see "Difficulty step" in GLOSSARY.md).
// Every round picks one of two variants at random; each grows with the step:
//   memory   find the pairs among cards lying face down: more pairs, later all of one kind
//   missing  look at a few pictures, they are covered, one disappears: which one?
//            More pictures, more choices, less time to look, later the pictures swap places
import { pick } from './pictures.js';

export const MIN_STEP = 1;
export const MAX_STEP = 8;

export const VARIANTS = ['memory', 'missing'];

// pairs: pairs on the memory board; sameKind: all pictures of a round (memory) or of a task
// (missing) are of one kind (animals, food or things), so they look more alike;
// show: pictures to look at; options: pictures to choose from; lookMsPerPicture: time to look at each
// picture before they are covered (the child may cover them earlier);
// shuffle: the pictures come back in other places, so the gap does not give the answer away.
export const STEP_SETTINGS = {
  1: { pairs: 3, sameKind: false, show: 3, options: 3, lookMsPerPicture: 2000, shuffle: false },
  2: { pairs: 4, sameKind: false, show: 4, options: 3, lookMsPerPicture: 2000, shuffle: false },
  3: { pairs: 5, sameKind: false, show: 4, options: 4, lookMsPerPicture: 1600, shuffle: false },
  4: { pairs: 6, sameKind: false, show: 5, options: 4, lookMsPerPicture: 1600, shuffle: false },
  5: { pairs: 6, sameKind: true, show: 5, options: 4, lookMsPerPicture: 1300, shuffle: true },
  6: { pairs: 8, sameKind: true, show: 6, options: 5, lookMsPerPicture: 1300, shuffle: true },
  7: { pairs: 9, sameKind: true, show: 7, options: 5, lookMsPerPicture: 1100, shuffle: true },
  8: { pairs: 10, sameKind: true, show: 8, options: 6, lookMsPerPicture: 1100, shuffle: true },
};

const START_STEP_BY_AGE = { 4: 1, 5: 2, 6: 3, 7: 4, 8: 5, 9: 6, 10: 7 };

export function startStepForAge(age) {
  const clamped = Math.min(10, Math.max(4, Math.round(age)));
  return START_STEP_BY_AGE[clamped];
}

export function settingsFor(step) {
  return STEP_SETTINGS[Math.min(MAX_STEP, Math.max(MIN_STEP, step))];
}

// Both variants suit every step.
export function pickVariant(random = Math.random) {
  return pick(VARIANTS, random);
}
