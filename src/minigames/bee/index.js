// The bee's mini-game as the registry needs it (see registry.js). The registry
// loads this file only when a child comes to the bee's stand.
import { startBeeGame } from './beeGame.js';
import { MAX_STEP as BEE_MAX_STEP, startStepForAge as beeStartStep } from './steps.js';

export const game = {
  start: startBeeGame,
  startStepForAge: beeStartStep,
  maxStep: BEE_MAX_STEP,
};
