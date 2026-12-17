// Difficulty steps of the dog's feelings mini-game (see "Difficulty step" in GLOSSARY.md).
// Two kinds of tasks, mixed within a round (like the fox and the owl):
//   face       the dog shows a feeling; the child taps the matching face
//   situation  a short sentence is read aloud ("The ice cream falls on the
//              ground. How does the rabbit feel?"); from step 4, where the
//              6-year-olds start
//
//   step  feelings                      choices  dog's face  situations
//   1     happy, sad, angry             3        strong      -
//   2     + scared                      3        strong      -
//   3     + surprised                   4        strong      -
//   4     the five                      4        strong      40 %, easy
//   5     the five                      5        subtle      40 %, easy
//   6     + tired                       5        subtle      50 %, easy
//   7     the six                       6        subtle      50 %, also hard ones
//
// A strong face has big signs (a tear, steam, a drop of sweat, "!", "Zzz"); a
// subtle one shows the feeling only a little, with ears, brows, mouth and tail.

export const MIN_STEP = 1;
export const MAX_STEP = 7;

const BASIC = ['happy', 'sad', 'angry'];
const FIVE = ['happy', 'sad', 'angry', 'scared', 'surprised'];
const SIX = [...FIVE, 'tired'];

export const STEP_SETTINGS = {
  1: { feelings: BASIC, choices: 3, subtle: false, situationShare: 0, hardSituations: false },
  2: { feelings: [...BASIC, 'scared'], choices: 3, subtle: false, situationShare: 0, hardSituations: false },
  3: { feelings: FIVE, choices: 4, subtle: false, situationShare: 0, hardSituations: false },
  4: { feelings: FIVE, choices: 4, subtle: false, situationShare: 0.4, hardSituations: false },
  5: { feelings: FIVE, choices: 5, subtle: true, situationShare: 0.4, hardSituations: false },
  6: { feelings: SIX, choices: 5, subtle: true, situationShare: 0.5, hardSituations: false },
  7: { feelings: SIX, choices: 6, subtle: true, situationShare: 0.5, hardSituations: true },
};

const START_STEP_BY_AGE = { 4: 1, 5: 2, 6: 4, 7: 4, 8: 5, 9: 6, 10: 6 };

export function startStepForAge(age) {
  const clamped = Math.min(10, Math.max(4, Math.round(age)));
  return START_STEP_BY_AGE[clamped];
}

export function settingsFor(step) {
  return STEP_SETTINGS[Math.min(MAX_STEP, Math.max(MIN_STEP, step))];
}
