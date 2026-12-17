// The owl's mini-game as the registry needs it (see registry.js). The registry
// loads this file only when a child comes to the owl's stand.
import { startQuizGame } from '../quizGame.js';
import { createOwlTask } from './tasks.js';
import { MAX_STEP as OWL_MAX_STEP, startStepForAge as owlStartStep } from './steps.js';

export const game = {
  start: startQuizGame,
  createTask: (step, language) => createOwlTask(step, language),
  startStepForAge: owlStartStep,
  maxStep: OWL_MAX_STEP,
};
