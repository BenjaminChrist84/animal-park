// Difficulty steps of the bee's shapes mini-game (see "Difficulty step" in GLOSSARY.md).
// Every round picks one of three variants at random; each variant grows with the step:
//   honeycomb  sort shapes into the holes of a honeycomb board; from step 3 on also
//              everyday objects ("the pizza slice is a triangle"), from step 4 counting corners
//   pattern    continue a row of shapes or fill its gap
//   build      lay shapes into the outline of a picture (a house, a rocket, a fish …)
import { pick } from './shapes.js';

export const MIN_STEP = 1;
export const MAX_STEP = 8;

export const VARIANTS = ['honeycomb', 'pattern', 'build'];

const BASIC = ['circle', 'triangle', 'square'];
const STEP_2 = [...BASIC, 'rectangle', 'heart'];
const STEP_3 = [...STEP_2, 'star', 'oval'];
const ALL = [...STEP_3, 'pentagon', 'hexagon', 'rhombus'];

// honeycomb.kinds: how often each kind of task comes up.
//   sort: a board to fill; object: which shape has the pizza slice;
//   corners: how many corners has this shape; withCorners: which shape has 5 corners.
// honeycomb.sizePairs: how many shapes come in a big and a small size.
// pattern.templates: the repeating unit, one letter per item; pattern.vary: what the items
//   differ in; pattern.gap: 'end' asks for the next item, 'any' may hide one in the middle.
// build: pieces of the picture, extra pieces that fit nowhere, turned pieces in the tray,
//   and a silhouette without inner lines.
export const STEP_SETTINGS = {
  1: {
    shapes: BASIC,
    honeycomb: { holes: 3, kinds: { sort: 1 }, rotate: false, sizePairs: 0, options: 3 },
    pattern: { templates: ['AB'], vary: ['shape'], gap: 'end', periods: 2, options: 3 },
    build: { pieces: [2, 3], extras: 0, rotate: false, silhouette: false },
  },
  2: {
    shapes: STEP_2,
    honeycomb: { holes: 4, kinds: { sort: 1 }, rotate: false, sizePairs: 0, options: 3 },
    pattern: { templates: ['AB', 'AAB', 'ABB'], vary: ['shape'], gap: 'end', periods: 2, options: 3 },
    build: { pieces: [3, 4], extras: 0, rotate: false, silhouette: false },
  },
  3: {
    shapes: STEP_3,
    honeycomb: { holes: 4, kinds: { sort: 3, object: 1 }, rotate: false, sizePairs: 0, options: 3 },
    pattern: { templates: ['ABB', 'AAB', 'ABC', 'AABB'], vary: ['shape'], gap: 'end', periods: 2, options: 4 },
    build: { pieces: [3, 5], extras: 1, rotate: false, silhouette: false },
  },
  4: {
    shapes: STEP_3,
    honeycomb: { holes: 5, kinds: { sort: 2, object: 1, corners: 1 }, rotate: true, sizePairs: 0, options: 4 },
    pattern: { templates: ['ABC', 'AABB', 'ABB', 'AAB'], vary: ['shape'], gap: 'any', periods: 2, options: 4 },
    build: { pieces: [4, 5], extras: 1, rotate: true, silhouette: false },
  },
  5: {
    shapes: ALL,
    honeycomb: { holes: 5, kinds: { sort: 2, object: 1, corners: 1 }, rotate: true, sizePairs: 1, options: 4 },
    pattern: { templates: ['AB', 'ABC', 'AABB'], vary: ['shape', 'color'], gap: 'any', periods: 2, options: 4 },
    build: { pieces: [4, 6], extras: 2, rotate: true, silhouette: false },
  },
  6: {
    shapes: ALL,
    honeycomb: { holes: 6, kinds: { sort: 2, object: 1, corners: 1, withCorners: 1 }, rotate: true, sizePairs: 1, options: 4 },
    pattern: { templates: ['ABC', 'AABB', 'ABB'], vary: ['shape', 'color', 'size'], gap: 'any', periods: 2, options: 4 },
    build: { pieces: [5, 7], extras: 2, rotate: true, silhouette: true },
  },
  7: {
    shapes: ALL,
    honeycomb: { holes: 6, kinds: { sort: 2, object: 1, corners: 1, withCorners: 1 }, rotate: true, sizePairs: 2, options: 4 },
    pattern: { templates: ['ABCD', 'AABC', 'ABCC', 'ABBC'], vary: ['shape', 'color', 'size'], gap: 'any', periods: 2, options: 4 },
    build: { pieces: [6, 8], extras: 2, rotate: true, silhouette: true },
  },
  8: {
    shapes: ALL,
    honeycomb: { holes: 7, kinds: { sort: 2, object: 1, corners: 1, withCorners: 1 }, rotate: true, sizePairs: 2, options: 5 },
    pattern: { templates: ['ABCD', 'AABC', 'ABCC', 'AABBC'], vary: ['shape', 'color', 'size'], gap: 'any', periods: 2, options: 5 },
    build: { pieces: [6, 9], extras: 3, rotate: true, silhouette: true },
  },
};

const START_STEP_BY_AGE = { 4: 1, 5: 2, 6: 3, 7: 4, 8: 5, 9: 6, 10: 7 };

export function startStepForAge(age) {
  const clamped = Math.min(10, Math.max(4, Math.round(age)));
  return START_STEP_BY_AGE[clamped];
}

export function settingsFor(step) {
  return STEP_SETTINGS[Math.min(MAX_STEP, Math.max(MIN_STEP, step))];
}

// A random variant, if possible not the one of the round before.
export function pickVariant(previous, random = Math.random) {
  const choices = VARIANTS.filter((variant) => variant !== previous);
  return pick(random, choices);
}
