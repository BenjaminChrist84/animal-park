// The fox's mini-game as the registry needs it (see registry.js). The registry
// loads this file only when a child comes to the fox's stand.
import { startQuizGame } from '../quizGame.js';
import { createFoxTask } from './tasks.js';
import { MAX_STEP as FOX_MAX_STEP, startStepForAge as foxStartStep } from './steps.js';

export const game = {
  start: startQuizGame,
  createTask: (step) => createFoxTask(step),
  startStepForAge: foxStartStep,
  maxStep: FOX_MAX_STEP,
};
