// Difficulty steps of the elephant's memory mini-game (see "Difficulty step" in GLOSSARY.md).
// Every round picks one of two variants at random; each grows with the step:
//   memory   find the pairs among cards lying face down, on several boards one after the
//            other: small boards that grow a little for the small ones, one big board at
//            the top; later all pictures of a board are of one kind
//   missing  look at a few pictures, they are covered, one disappears: which one?
//            More pictures, more choices, less time to look, later the pictures swap places
import { pick } from './pictures.js';

export const MIN_STEP = 1;
export const MAX_STEP = 8;

export const VARIANTS = ['memory', 'missing'];

// boards: the memory boards of a round, played one after the other, as pairs per board.
// Small children get more small boards instead of one big board (settled with the user);
// sameKind: all pictures of a board (memory) or of a task (missing) are of one kind
// (animals, food or things), so they look more alike;
// show: pictures to look at; options: pictures to choose from; lookMsPerPicture: time to look at each
// picture before they are covered (the child may cover them earlier);
// shuffle: the pictures come back in other places, so the gap does not give the answer away.
export const STEP_SETTINGS = {
  1: { boards: [3, 4, 4], sameKind: false, show: 3, options: 3, lookMsPerPicture: 2000, shuffle: false },
  2: { boards: [4, 4, 5], sameKind: false, show: 4, options: 3, lookMsPerPicture: 2000, shuffle: false },
  3: { boards: [5, 6], sameKind: false, show: 4, options: 4, lookMsPerPicture: 1600, shuffle: false },
  4: { boards: [6, 6], sameKind: false, show: 5, options: 4, lookMsPerPicture: 1600, shuffle: false },
  5: { boards: [6, 8], sameKind: true, show: 5, options: 4, lookMsPerPicture: 1300, shuffle: true },
  6: { boards: [8, 8], sameKind: true, show: 6, options: 5, lookMsPerPicture: 1300, shuffle: true },
  7: { boards: [12], sameKind: true, show: 7, options: 5, lookMsPerPicture: 1100, shuffle: true },
  8: { boards: [15], sameKind: true, show: 8, options: 6, lookMsPerPicture: 1100, shuffle: true },
};

// How long a memory round takes, estimated from the number of tries (two flips each).
// A child who forgets now and then needs about 2.5 tries per pair (perfect memory needs
// about 1.6); a try takes about 6.5 s: two taps with looking and searching, and the 1.3 s
// the cards of a miss stay face up. Each board adds about 5 s for the praise and the next
// board coming in. A round should take 3 to 5 minutes (GLOSSARY.md, "Round").
export const TRIES_PER_PAIR = 2.5;
export const SECONDS_PER_TRY = 6.5;
export const SECONDS_PER_BOARD = 5;

export function estimatedMemorySeconds(step) {
  const { boards } = settingsFor(step);
  const pairs = boards.reduce((sum, count) => sum + count, 0);
  return pairs * TRIES_PER_PAIR * SECONDS_PER_TRY + boards.length * SECONDS_PER_BOARD;
}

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
