// The octopus's mini-game as the registry needs it (see registry.js). The registry
// loads this file only when a child comes to the octopus's stand.
import { startMazeGame } from './mazeGame.js';
import { MAX_STEP as OCTOPUS_MAX_STEP, startStepForAge as octopusStartStep } from './steps.js';

export const game = {
  start: startMazeGame,
  startStepForAge: octopusStartStep,
  maxStep: OCTOPUS_MAX_STEP,
};
