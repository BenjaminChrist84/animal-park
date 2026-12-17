// The parrot's mini-game as the registry needs it (see registry.js). The registry
// loads this file only when a child comes to the parrot's stand.
import { startParrotGame } from './parrotGame.js';
import { MAX_STEP as PARROT_MAX_STEP, startStepForAge as parrotStartStep } from './steps.js';

export const game = {
  start: startParrotGame,
  startStepForAge: parrotStartStep,
  maxStep: PARROT_MAX_STEP,
};
