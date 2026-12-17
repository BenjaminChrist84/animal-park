// The chameleon's mini-game as the registry needs it (see registry.js). The registry
// loads this file only when a child comes to the chameleon's stand.
import { startChameleonGame } from './chameleonGame.js';
import { MAX_STEP as CHAMELEON_MAX_STEP, startStepForAge as chameleonStartStep } from './steps.js';

export const game = {
  start: startChameleonGame,
  startStepForAge: chameleonStartStep,
  maxStep: CHAMELEON_MAX_STEP,
};
