// The beaver's mini-game as the registry needs it: { start, startStepForAge, maxStep }
// (see registry.js): puzzles that the beaver builds with the child.
import { startBeaverGame } from './beaverGame.js';
import { MAX_STEP, startStepForAge } from './steps.js';

export const game = {
  start: startBeaverGame,
  startStepForAge,
  maxStep: MAX_STEP,
};
