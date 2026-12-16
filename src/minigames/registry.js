// The mini-games per animal. An animal without an entry shows "coming soon".
import { createFoxTask } from './fox/tasks.js';
import { MAX_STEP as FOX_MAX_STEP, startStepForAge as foxStartStep } from './fox/steps.js';
import { createOwlTask } from './owl/tasks.js';
import { MAX_STEP as OWL_MAX_STEP, startStepForAge as owlStartStep } from './owl/steps.js';

export const MINI_GAMES = {
  fox: {
    createTask: (step) => createFoxTask(step),
    startStepForAge: foxStartStep,
    maxStep: FOX_MAX_STEP,
  },
  owl: {
    createTask: (step, language) => createOwlTask(step, language),
    startStepForAge: owlStartStep,
    maxStep: OWL_MAX_STEP,
  },
};
