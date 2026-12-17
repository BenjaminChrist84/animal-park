// Generates one task for the dog's mini-game at a given difficulty step (see steps.js):
// the dog's face or a short situation, and the feelings to choose from.
import { FEELINGS, SITUATIONS } from './feelings.js';
import { settingsFor } from './steps.js';

function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}

function shuffle(random, items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// The situations a step may ask: none before the situation steps, then only
// feelings of the step, and hard ones only when allowed.
export function situationsFor(step) {
  const { feelings, hardSituations, situationShare } = settingsFor(step);
  if (situationShare === 0) return [];
  return SITUATIONS.filter((situation) => feelings.includes(situation.feeling) && (hardSituations || !situation.hard));
}

// The right feeling and others of the step, always in the order of FEELINGS,
// so each face keeps its place on the screen.
function choicesFor(random, answer, { feelings, choices }) {
  const others = shuffle(random, feelings.filter((feeling) => feeling !== answer)).slice(0, choices - 1);
  return FEELINGS.filter((feeling) => feeling === answer || others.includes(feeling));
}

// A task as the shared quiz needs it, plus what the dog's stage draws:
//   face       { kind: 'face', feeling, subtle }
//   situation  { kind: 'situation', situation: id, scene }
export function createDogTask(step, random = Math.random) {
  const settings = settingsFor(step);
  if (random() < settings.situationShare) {
    const situation = pick(random, situationsFor(step));
    return {
      kind: 'situation',
      promptKey: `dog.situation.${situation.id}`,
      params: {},
      situation: situation.id,
      scene: situation.scene,
      options: choicesFor(random, situation.feeling, settings),
      answer: situation.feeling,
    };
  }
  const feeling = pick(random, settings.feelings);
  return {
    kind: 'face',
    promptKey: 'dog.task.face',
    params: {},
    feeling,
    subtle: settings.subtle,
    options: choicesFor(random, feeling, settings),
    answer: feeling,
  };
}
