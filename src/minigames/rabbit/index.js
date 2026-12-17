// The rabbit's mini-game as the registry needs it (see registry.js). The registry
// loads this file only when a child comes to the rabbit's stand.
import { startRabbitGame } from './rabbitGame.js';
import { MAX_STEP as RABBIT_MAX_STEP, startStepForAge as rabbitStartStep } from './steps.js';

export const game = {
  start: startRabbitGame,
  startStepForAge: rabbitStartStep,
  maxStep: RABBIT_MAX_STEP,
};
