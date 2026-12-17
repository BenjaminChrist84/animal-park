// The frog's mini-game as the registry needs it (see registry.js). The registry
// loads this file only when a child comes to the frog's stand.
import { startFrogGame } from './frogGame.js';
import { MAX_STEP as FROG_MAX_STEP, startStepForAge as frogStartStep } from './steps.js';

export const game = {
  start: startFrogGame,
  startStepForAge: frogStartStep,
  maxStep: FROG_MAX_STEP,
};
