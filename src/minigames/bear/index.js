// The bear's mini-game as the registry needs it (see registry.js). The registry
// loads this file only when a child comes to the bear's stand.
import { startBearGame } from './bearGame.js';
import { MAX_STEP as BEAR_MAX_STEP, startStepForAge as bearStartStep } from './steps.js';

export const game = {
  start: startBearGame,
  startStepForAge: bearStartStep,
  maxStep: BEAR_MAX_STEP,
};
