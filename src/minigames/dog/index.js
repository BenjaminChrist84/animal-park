// The dog's mini-game as the registry needs it: { start, startStepForAge, maxStep }
// (see registry.js): recognise feelings, on the dog's face and in short situations.
import { startDogGame } from './dogGame.js';
import { MAX_STEP, startStepForAge } from './steps.js';

export const game = {
  start: startDogGame,
  startStepForAge,
  maxStep: MAX_STEP,
};
