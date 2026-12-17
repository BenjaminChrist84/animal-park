// The rooster's mini-game as the registry needs it (see registry.js). The registry
// loads this file only when a child comes to the rooster's stand.
import { startRoosterGame } from './roosterGame.js';
import { MAX_STEP as ROOSTER_MAX_STEP, startStepForAge as roosterStartStep } from './steps.js';

export const game = {
  start: startRoosterGame,
  startStepForAge: roosterStartStep,
  maxStep: ROOSTER_MAX_STEP,
};
