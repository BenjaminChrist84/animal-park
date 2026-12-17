// Difficulty steps of the squirrel's sorting mini-game (see "Difficulty step" in GLOSSARY.md).
// Every round picks one variant at random among those open at the step (see groups.js
// for the things and how close their groups are):
//   sort   put each thing into the right basket: more baskets and things, closer groups
//   order  put things in order by size: more things, sizes closer together, later
//          the order from big to small, and things drawn alike that differ in real size
//   odd    which thing does not belong? More things, closer groups
import { pick } from './groups.js';

export const MIN_STEP = 1;
export const MAX_STEP = 8;

export const VARIANTS = ['sort', 'order', 'odd'];

// sort:  baskets; things in all (the same number per basket); levels of the group sets
// order: count of things; smallest: size of the smallest thing (the biggest is 1), so a
//        higher value means sizes closer together; reverse: some tasks ask from big to
//        small; real: the share of tasks that show different things all alike, to be put
//        in order of their size in real life (a mouse, a cat, a cow)
// odd:   count of things shown (one of them does not belong); levels of the group sets
export const STEP_SETTINGS = {
  1: {
    variants: ['sort', 'order'],
    sort: { baskets: 2, things: 4, levels: ['broad'] },
    order: { count: 3, smallest: 0.4, reverse: false, real: 0 },
    odd: { count: 3, levels: ['broad'] },
  },
  2: {
    variants: VARIANTS,
    sort: { baskets: 2, things: 6, levels: ['broad'] },
    order: { count: 3, smallest: 0.45, reverse: false, real: 0 },
    odd: { count: 4, levels: ['broad'] },
  },
  3: {
    variants: VARIANTS,
    sort: { baskets: 3, things: 6, levels: ['broad'] },
    order: { count: 4, smallest: 0.4, reverse: false, real: 0 },
    odd: { count: 4, levels: ['broad', 'close'] },
  },
  4: {
    variants: VARIANTS,
    sort: { baskets: 2, things: 6, levels: ['close'] },
    order: { count: 4, smallest: 0.5, reverse: false, real: 0 },
    odd: { count: 4, levels: ['close'] },
  },
  5: {
    variants: VARIANTS,
    sort: { baskets: 3, things: 9, levels: ['broad', 'close'] },
    order: { count: 5, smallest: 0.45, reverse: false, real: 0 },
    odd: { count: 5, levels: ['close'] },
  },
  6: {
    variants: VARIANTS,
    sort: { baskets: 3, things: 9, levels: ['close', 'subtle'] },
    order: { count: 5, smallest: 0.5, reverse: false, real: 0.4 },
    odd: { count: 5, levels: ['close', 'subtle'] },
  },
  7: {
    variants: VARIANTS,
    sort: { baskets: 3, things: 12, levels: ['close', 'subtle'] },
    order: { count: 6, smallest: 0.5, reverse: true, real: 0.4 },
    odd: { count: 6, levels: ['close', 'subtle'] },
  },
  8: {
    variants: VARIANTS,
    sort: { baskets: 4, things: 12, levels: ['broad', 'close'] },
    order: { count: 6, smallest: 0.55, reverse: true, real: 0.4 },
    odd: { count: 6, levels: ['subtle', 'close'] },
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

// A random variant open at the step, if possible not the one of the round before.
export function pickVariant(step, previous = null, random = Math.random) {
  const open = settingsFor(step).variants;
  const choices = open.length > 1 ? open.filter((variant) => variant !== previous) : open;
  return pick(choices, random);
}
