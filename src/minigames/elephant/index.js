// The elephant's mini-game as the registry needs it (see registry.js). The registry
// loads this file only when a child comes to the elephant's stand.
import { startElephantGame } from './elephantGame.js';
import { MAX_STEP as ELEPHANT_MAX_STEP, startStepForAge as elephantStartStep } from './steps.js';

export const game = {
  start: startElephantGame,
  startStepForAge: elephantStartStep,
  maxStep: ELEPHANT_MAX_STEP,
};
