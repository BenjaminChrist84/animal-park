// The mini-games per animal. An animal without an entry shows "coming soon".
// `start` runs the game; it receives this entry as `game` (see startGame in main.js).
import { startQuizGame } from './quizGame.js';
import { createFoxTask } from './fox/tasks.js';
import { MAX_STEP as FOX_MAX_STEP, startStepForAge as foxStartStep } from './fox/steps.js';
import { createOwlTask } from './owl/tasks.js';
import { MAX_STEP as OWL_MAX_STEP, startStepForAge as owlStartStep } from './owl/steps.js';
import { startMazeGame } from './octopus/mazeGame.js';
import { MAX_STEP as OCTOPUS_MAX_STEP, startStepForAge as octopusStartStep } from './octopus/steps.js';
import { startBearGame } from './bear/bearGame.js';
import { MAX_STEP as BEAR_MAX_STEP, startStepForAge as bearStartStep } from './bear/steps.js';
import { startChameleonGame } from './chameleon/chameleonGame.js';
import { MAX_STEP as CHAMELEON_MAX_STEP, startStepForAge as chameleonStartStep } from './chameleon/steps.js';
import { startBeeGame } from './bee/beeGame.js';
import { MAX_STEP as BEE_MAX_STEP, startStepForAge as beeStartStep } from './bee/steps.js';
import { startRoosterGame } from './rooster/roosterGame.js';
import { MAX_STEP as ROOSTER_MAX_STEP, startStepForAge as roosterStartStep } from './rooster/steps.js';
import { startRabbitGame } from './rabbit/rabbitGame.js';
import { MAX_STEP as RABBIT_MAX_STEP, startStepForAge as rabbitStartStep } from './rabbit/steps.js';
import { startFrogGame } from './frog/frogGame.js';
import { MAX_STEP as FROG_MAX_STEP, startStepForAge as frogStartStep } from './frog/steps.js';
import { startElephantGame } from './elephant/elephantGame.js';
import { MAX_STEP as ELEPHANT_MAX_STEP, startStepForAge as elephantStartStep } from './elephant/steps.js';
import { startParrotGame } from './parrot/parrotGame.js';
import { MAX_STEP as PARROT_MAX_STEP, startStepForAge as parrotStartStep } from './parrot/steps.js';
import { game as squirrelGame } from './squirrel/index.js';
import { game as beaverGame } from './beaver/index.js';
import { game as penguinGame } from './penguin/index.js';
import { game as dogGame } from './dog/index.js';

export const MINI_GAMES = {
  fox: {
    start: startQuizGame,
    createTask: (step) => createFoxTask(step),
    startStepForAge: foxStartStep,
    maxStep: FOX_MAX_STEP,
  },
  owl: {
    start: startQuizGame,
    createTask: (step, language) => createOwlTask(step, language),
    startStepForAge: owlStartStep,
    maxStep: OWL_MAX_STEP,
  },
  octopus: {
    start: startMazeGame,
    startStepForAge: octopusStartStep,
    maxStep: OCTOPUS_MAX_STEP,
  },
  bear: {
    start: startBearGame,
    startStepForAge: bearStartStep,
    maxStep: BEAR_MAX_STEP,
  },
  chameleon: {
    start: startChameleonGame,
    startStepForAge: chameleonStartStep,
    maxStep: CHAMELEON_MAX_STEP,
  },
  bee: {
    start: startBeeGame,
    startStepForAge: beeStartStep,
    maxStep: BEE_MAX_STEP,
  },
  rooster: {
    start: startRoosterGame,
    startStepForAge: roosterStartStep,
    maxStep: ROOSTER_MAX_STEP,
  },
  rabbit: {
    start: startRabbitGame,
    startStepForAge: rabbitStartStep,
    maxStep: RABBIT_MAX_STEP,
  },
  frog: {
    start: startFrogGame,
    startStepForAge: frogStartStep,
    maxStep: FROG_MAX_STEP,
  },
  elephant: {
    start: startElephantGame,
    startStepForAge: elephantStartStep,
    maxStep: ELEPHANT_MAX_STEP,
  },
  parrot: {
    start: startParrotGame,
    startStepForAge: parrotStartStep,
    maxStep: PARROT_MAX_STEP,
  },
  // These four describe themselves in their own folder (null until built).
  ...(squirrelGame && { squirrel: squirrelGame }),
  ...(beaverGame && { beaver: beaverGame }),
  ...(penguinGame && { penguin: penguinGame }),
  ...(dogGame && { dog: dogGame }),
};
