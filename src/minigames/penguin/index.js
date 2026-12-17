// The penguin's mini-game as the registry needs it: { start, startStepForAge, maxStep }
// (see registry.js): directions, with "Where is ...?" and "Lay a path" (penguinGame.js).
import { startPenguinGame } from './penguinGame.js';
import { MAX_STEP, startStepForAge } from './steps.js';

export const game = {
  start: startPenguinGame,
  startStepForAge,
  maxStep: MAX_STEP,
};
