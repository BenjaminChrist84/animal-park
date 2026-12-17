// The squirrel's mini-game as the registry needs it: { start, startStepForAge, maxStep }
// (see registry.js): sorting things into baskets, putting them in order by size, and
// finding the one that does not belong.
import { startSquirrelGame } from './squirrelGame.js';
import { MAX_STEP, startStepForAge } from './steps.js';

export const game = {
  start: startSquirrelGame,
  startStepForAge,
  maxStep: MAX_STEP,
};
