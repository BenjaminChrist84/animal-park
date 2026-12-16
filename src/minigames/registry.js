// The mini-games per animal. An animal without an entry shows "coming soon".
import { createFoxTask } from './fox/tasks.js';
import { MAX_STEP as FOX_MAX_STEP, startStepForAge as foxStartStep } from './fox/steps.js';

export const MINI_GAMES = {
  fox: {
    createTask: (step) => createFoxTask(step),
    startStepForAge: foxStartStep,
    maxStep: FOX_MAX_STEP,
  },
};
