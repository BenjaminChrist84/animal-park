// The tasks of the squirrel's sorting mini-game, one maker per variant (see steps.js).
// Sorting and ordering tasks are played on a board (see createBoard): the child taps a
// thing, then the basket or place where it goes. "What does not belong?" is one tap.
import { tasksPerRound } from '../round.js';
import { GROUPS, REAL_SIZE_CHAINS, SIZE_THINGS, pick, setsFor, shuffle } from './groups.js';
import { settingsFor } from './steps.js';

// Sorting and ordering need two taps per thing, so their rounds have fewer tasks.
export const MAX_SORT_TASKS = 6;
export const MAX_ORDER_TASKS = 8;

export function taskCountFor(variant, age) {
  const count = tasksPerRound(age);
  if (variant === 'sort') return Math.min(count, MAX_SORT_TASKS);
  if (variant === 'order') return Math.min(count, MAX_ORDER_TASKS);
  return count;
}

const withIds = (things) => things.map((thing, id) => ({ id, ...thing }));

// Sort: `baskets` groups of one set and the same number of things from each, mixed.
// Each thing's `target` is its group. `answer` names the task, so a round can tell
// tasks apart (see round.js); a finished board answers with it.
export function createSortTask(step, random = Math.random) {
  const { baskets, things: count, levels } = settingsFor(step).sort;
  const set = pick(setsFor(levels, baskets), random);
  const groups = shuffle(set.groups, random).slice(0, baskets);
  const perGroup = count / baskets;
  const things = groups.flatMap((group) => shuffle(GROUPS[group].things, random)
    .slice(0, perGroup)
    .map((picture) => ({ picture, target: group })));
  return {
    variant: 'sort',
    promptKey: 'squirrel.task.sort',
    params: {},
    groups,
    things: withIds(shuffle(things, random)),
    answer: `sort:${things.map((thing) => thing.picture).join('')}`,
  };
}

// Order: `count` things of growing size; each thing's `target` is its place in the row
// (0 on the left). The places run from small to big, or from big to small (bigFirst).
// A task by real size shows different things all alike (`real`), always small to big.
export function createOrderTask(step, random = Math.random) {
  const { count, smallest, reverse, real } = settingsFor(step).order;
  const byRealSize = random() < real;
  const bigFirst = !byRealSize && reverse && random() < 0.5;
  const picture = pick(SIZE_THINGS, random);
  const things = byRealSize
    ? realSizeRow(count, random).map((real, rank) => ({ picture: real, size: REAL_SIZE_LOOK, target: rank }))
    : Array.from({ length: count }, (_, rank) => ({
      picture,
      size: smallest + ((1 - smallest) * rank) / (count - 1),
      target: bigFirst ? count - 1 - rank : rank,
    }));
  // Shuffled, but never already in order.
  let mixedUp = shuffle(things, random);
  while (mixedUp.every((thing, i) => thing.target === i)) mixedUp = shuffle(things, random);
  return {
    variant: 'order',
    promptKey: byRealSize ? 'squirrel.task.orderReal' : bigFirst ? 'squirrel.task.orderBigFirst' : 'squirrel.task.order',
    params: {},
    byRealSize,
    bigFirst,
    places: count,
    things: withIds(mixedUp),
    answer: `order:${bigFirst}:${things.map((thing) => thing.picture).join('')}`,
  };
}

// How big things ordered by real size are drawn: all alike.
export const REAL_SIZE_LOOK = 0.8;

// `count` things of one chain, keeping their order from small to big.
function realSizeRow(count, random) {
  const chain = pick(REAL_SIZE_CHAINS.filter((candidate) => candidate.length >= count), random);
  const dropped = new Set(shuffle(chain.map((_, i) => i), random).slice(0, chain.length - count));
  return chain.filter((_, i) => !dropped.has(i));
}

// What does not belong: `count - 1` things of one group and one of another group of
// the same set. The answer is the odd picture; `group` names what the others are.
export function createOddTask(step, random = Math.random) {
  const { count, levels } = settingsFor(step).odd;
  const set = pick(setsFor(levels, 2), random);
  const [group, otherGroup] = shuffle(set.groups, random);
  const members = shuffle(GROUPS[group].things, random).slice(0, count - 1);
  const odd = pick(GROUPS[otherGroup].things, random);
  return {
    variant: 'odd',
    promptKey: 'squirrel.task.odd',
    params: {},
    group,
    otherGroup,
    pictures: shuffle([...members, odd], random),
    answer: odd,
  };
}

const MAKERS = { sort: createSortTask, order: createOrderTask, odd: createOddTask };

export function createTask(variant, step, random = Math.random) {
  return MAKERS[variant](step, random);
}

// The board of a sorting or ordering task: things are placed one by one onto their
// target (a basket or a place). place() returns null for a thing that is already in
// place or unknown, else { correct, finished }. A wrong target leaves the thing where
// it was; the game counts it as the task's mistake.
export function createBoard(task) {
  const placed = new Set();
  return {
    place(thingId, target) {
      const thing = task.things.find((candidate) => candidate.id === thingId);
      if (!thing || placed.has(thingId)) return null;
      const correct = thing.target === target;
      if (correct) placed.add(thingId);
      return { correct, finished: placed.size === task.things.length };
    },
    isPlaced: (thingId) => placed.has(thingId),
    get finished() { return placed.size === task.things.length; },
  };
}
