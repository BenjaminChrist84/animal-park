// Difficulty steps of the chameleon's colours mini-game (see "Difficulty step" in GLOSSARY.md).
// Every round picks one of three variants that suit the step:
//   camouflage: pick the colour that hides the chameleon on a place (later: mix two paints)
//   find:       tap every thing of the chameleon's colour (later: two colours at once)
//   paint:      paint an area of a picture as told (later: two instructions at once)
// The steps add colours, choices and areas, then colours that are easy to mix up,
// mixing, colour names to read instead of swatches, and two-part tasks.
import { ALL_COLORS, BASIC_COLORS, MANY_COLORS, MORE_COLORS } from './colors.js';

export const MIN_STEP = 1;
export const MAX_STEP = 8;

export const VARIANTS = ['camouflage', 'find', 'paint'];

// colors: the colours the step uses; choices: swatches to choose from when hiding;
// near: distractors are colours easy to mix up; mix: share of hiding tasks with mixing;
// words: colour names instead of swatches (hiding and painting);
// findItems / findTargets [min, max] per colour / findTwo: share of two-colour searches;
// shades: things in lighter and darker shades of their colour;
// paintAreas / palette / paintTwo: share of painting tasks with two instructions.
export const STEP_SETTINGS = {
  1: { colors: BASIC_COLORS, choices: 3, near: false, mix: 0, words: false, findItems: 5, findTargets: [2, 2], findTwo: 0, shades: false, paintAreas: 2, palette: 3, paintTwo: 0 },
  2: { colors: BASIC_COLORS, choices: 4, near: false, mix: 0, words: false, findItems: 6, findTargets: [2, 3], findTwo: 0, shades: false, paintAreas: 3, palette: 4, paintTwo: 0 },
  3: { colors: MORE_COLORS, choices: 4, near: false, mix: 0, words: false, findItems: 8, findTargets: [2, 3], findTwo: 0, shades: false, paintAreas: 3, palette: 5, paintTwo: 0 },
  4: { colors: MANY_COLORS, choices: 5, near: true, mix: 0.5, words: false, findItems: 9, findTargets: [2, 4], findTwo: 0, shades: false, paintAreas: 4, palette: 6, paintTwo: 0 },
  5: { colors: MANY_COLORS, choices: 6, near: true, mix: 0.5, words: false, findItems: 10, findTargets: [2, 3], findTwo: 0.5, shades: true, paintAreas: 4, palette: 6, paintTwo: 0.5 },
  6: { colors: ALL_COLORS, choices: 6, near: true, mix: 0.5, words: true, findItems: 12, findTargets: [2, 3], findTwo: 0.5, shades: true, paintAreas: 5, palette: 7, paintTwo: 0.5 },
  7: { colors: ALL_COLORS, choices: 7, near: true, mix: 0.6, words: true, findItems: 12, findTargets: [2, 3], findTwo: 1, shades: true, paintAreas: 5, palette: 8, paintTwo: 1 },
  8: { colors: ALL_COLORS, choices: 8, near: true, mix: 0.6, words: true, findItems: 14, findTargets: [2, 4], findTwo: 1, shades: true, paintAreas: 6, palette: 9, paintTwo: 1 },
};

const START_STEP_BY_AGE = { 4: 1, 5: 2, 6: 3, 7: 4, 8: 5, 9: 6, 10: 7 };

export function startStepForAge(age) {
  const clamped = Math.min(10, Math.max(4, Math.round(age)));
  return START_STEP_BY_AGE[clamped];
}

export function settingsForStep(step) {
  return STEP_SETTINGS[Math.min(MAX_STEP, Math.max(MIN_STEP, step))];
}

// All three variants suit every step; each grows harder with it.
export function variantsForStep() {
  return VARIANTS;
}
