// Difficulty steps of the penguin's directions mini-game (see "Difficulty step" in GLOSSARY.md).
// Every round picks one of the variants open at the step, at random:
//   where   "Where is ...?": tap the thing in a place named in words (above, left of, behind, ...)
//   path    lay a row of arrow cards, then the penguin walks them over the ice floes to the fish
//           (first steps into programming; open from step 3, where 6-year-olds start)

export const MIN_STEP = 1;
export const MAX_STEP = 8;

export const VARIANTS = ['where', 'path'];

// The first step where the path variant is open.
export const PATH_FROM_STEP = 3;

// The place words of "Where is ...?". The diagonals combine two words ("above, to the left").
export const BASIC_RELATIONS = ['above', 'below'];
export const DEPTH_RELATIONS = ['front', 'behind'];
export const SIDE_RELATIONS = ['left', 'right'];
export const DIAGONAL_RELATIONS = ['aboveLeft', 'aboveRight', 'belowLeft', 'belowRight'];
const SIX = [...BASIC_RELATIONS, ...SIDE_RELATIONS, ...DEPTH_RELATIONS];

// where: relations that may be asked; refs: things in the scene the places refer to
//   (the penguin, later also a snowman or a tree); mixed: things of different kinds lie
//   around, so the child must listen to the thing too; items: things to choose from.
// path: width x height of the ice; holes: water holes in the ice; length: [min, max]
//   steps of the shortest way; detour: the straight way is blocked by a hole;
//   maxCards: how many arrow cards fit in the row.
export const STEP_SETTINGS = {
  1: {
    where: { relations: BASIC_RELATIONS, refs: 1, mixed: false, items: 3 },
    path: { width: 3, height: 3, holes: 0, length: [2, 3], detour: false, maxCards: 6 },
  },
  2: {
    where: { relations: [...BASIC_RELATIONS, ...DEPTH_RELATIONS], refs: 1, mixed: false, items: 4 },
    path: { width: 3, height: 3, holes: 0, length: [2, 3], detour: false, maxCards: 6 },
  },
  3: {
    where: { relations: [...BASIC_RELATIONS, ...SIDE_RELATIONS], refs: 1, mixed: false, items: 4 },
    path: { width: 3, height: 3, holes: 0, length: [2, 3], detour: false, maxCards: 6 },
  },
  4: {
    where: { relations: SIX, refs: 1, mixed: false, items: 5 },
    path: { width: 4, height: 3, holes: 0, length: [3, 4], detour: false, maxCards: 8 },
  },
  5: {
    where: { relations: SIX, refs: 2, mixed: false, items: 5 },
    path: { width: 4, height: 4, holes: 2, length: [4, 5], detour: false, maxCards: 9 },
  },
  6: {
    where: { relations: SIX, refs: 2, mixed: true, items: 6 },
    path: { width: 5, height: 4, holes: 3, length: [5, 7], detour: true, maxCards: 11 },
  },
  7: {
    where: { relations: [...SIX, ...DIAGONAL_RELATIONS], refs: 1, mixed: true, items: 6 },
    path: { width: 5, height: 5, holes: 4, length: [6, 8], detour: true, maxCards: 12 },
  },
  8: {
    where: { relations: [...SIX, ...DIAGONAL_RELATIONS], refs: 2, mixed: true, items: 7 },
    path: { width: 6, height: 5, holes: 5, length: [7, 9], detour: true, maxCards: 13 },
  },
};

const START_STEP_BY_AGE = { 4: 1, 5: 2, 6: 3, 7: 4, 8: 5, 9: 6, 10: 7 };

export function startStepForAge(age) {
  const clamped = Math.min(10, Math.max(4, Math.round(age)));
  return START_STEP_BY_AGE[clamped];
}

export function settingsFor(step) {
  return STEP_SETTINGS[Math.min(MAX_STEP, Math.max(MIN_STEP, step))];
}

export function variantsForStep(step) {
  return step >= PATH_FROM_STEP ? VARIANTS : ['where'];
}

export function pickVariant(step, random = Math.random) {
  const open = variantsForStep(step);
  return open[Math.floor(random() * open.length)];
}

// Paths per round: each path takes many taps (cards, go, watching the penguin),
// so fewer than the quiz's tasks per round (see "Round" in GLOSSARY.md).
export function pathsPerRound(age) {
  if (age <= 5) return 3;
  if (age <= 7) return 4;
  return 5;
}

// The path variant's step rule, like the frog's: up after a round with at most one
// run that missed the fish, the same with more, down when the child stopped mid-round.
export function pathStepChange({ completed, mistakes }) {
  if (!completed) return -1;
  return mistakes <= 1 ? 1 : 0;
}
