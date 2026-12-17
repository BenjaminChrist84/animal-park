import { describe, expect, it } from 'vitest';
import { MAX_STEP, MIN_STEP, STEP_SETTINGS, VARIANTS, pickVariant, startStepForAge } from './steps.js';
import { GROUPS, LEVELS, REAL_SIZE_CHAINS, SETS, SIZE_THINGS, setsFor } from './groups.js';
import { MAX_ORDER_TASKS, MAX_SORT_TASKS, REAL_SIZE_LOOK, createBoard, createOddTask, createOrderTask, createSortTask, taskCountFor } from './tasks.js';
import { game } from './index.js';
import { applyRoundResult } from '../progress.js';
import { createRound } from '../round.js';
import de from '../../i18n/de.json';
import sv from '../../i18n/sv.json';

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const steps = Array.from({ length: MAX_STEP - MIN_STEP + 1 }, (_, i) => MIN_STEP + i);
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

describe('steps', () => {
  it('has a setting for every step, growing harder', () => {
    for (const step of steps.slice(1)) {
      const now = STEP_SETTINGS[step];
      const before = STEP_SETTINGS[step - 1];
      expect(now.sort.things).toBeGreaterThanOrEqual(before.sort.things);
      expect(now.order.count).toBeGreaterThanOrEqual(before.order.count);
      expect(now.odd.count).toBeGreaterThanOrEqual(before.odd.count);
      expect(now.variants.length).toBeGreaterThanOrEqual(before.variants.length);
    }
  });

  it('opens sorting and ordering at once, and all variants from step 2', () => {
    expect(STEP_SETTINGS[1].variants).toEqual(['sort', 'order']);
    for (const step of steps.slice(1)) expect(STEP_SETTINGS[step].variants).toEqual(VARIANTS);
  });

  it('has the same number of things in every basket, and groups enough for every step', () => {
    for (const step of steps) {
      const { sort, odd } = STEP_SETTINGS[step];
      expect(sort.things % sort.baskets).toBe(0);
      expect(setsFor(sort.levels, sort.baskets).length, `sort ${step}`).toBeGreaterThan(0);
      expect(setsFor(odd.levels, 2).length, `odd ${step}`).toBeGreaterThan(0);
      for (const level of [...sort.levels, ...odd.levels]) expect(LEVELS).toContain(level);
    }
  });

  it.each([[3, 1], [4, 1], [5, 2], [6, 3], [7, 4], [8, 5], [9, 6], [10, 7], [12, 7]])('starts age %i at step %i', (age, step) => {
    expect(startStepForAge(age)).toBe(step);
  });

  it('picks every open variant, and not the one of the round before', () => {
    const random = seeded(3);
    expect(new Set(Array.from({ length: 40 }, () => pickVariant(1, null, random)))).toEqual(new Set(['sort', 'order']));
    expect(new Set(Array.from({ length: 60 }, () => pickVariant(5, null, random)))).toEqual(new Set(VARIANTS));
    for (let i = 0; i < 20; i++) expect(pickVariant(5, 'odd', random)).not.toBe('odd');
  });

  it('goes up after a completed round and down after a failed one, within the steps', () => {
    let step = 3;
    let stars = 0;
    const store = { getStep: () => step, setStep: (_p, _a, value) => { step = value; }, getStars: () => stars, addStar: () => ++stars };
    const apply = (completed) => applyRoundResult(store, { profileId: 'p', animal: 'squirrel', result: { completed, mistakes: completed ? 0 : 1, total: 5 }, startStep: 3, maxStep: MAX_STEP });
    expect(apply(true)).toMatchObject({ step: 4, starEarned: true });
    expect(apply(false)).toMatchObject({ step: 3, starEarned: false });
  });

  it('is the game the registry picks up', () => {
    expect(game.maxStep).toBe(MAX_STEP);
    expect(game.startStepForAge(4)).toBe(1);
    expect(typeof game.start).toBe('function');
  });
});

describe('groups', () => {
  it('never puts a thing into two groups of one set, nor a basket picture among the things', () => {
    for (const set of SETS) {
      const all = set.groups.flatMap((group) => GROUPS[group].things);
      expect(new Set(all).size, set.groups.join()).toBe(all.length);
      for (const group of set.groups) expect(all).not.toContain(GROUPS[group].icon);
    }
  });

  it('has enough things in every group for the biggest task', () => {
    const most = Math.max(...steps.map((step) => STEP_SETTINGS[step].sort.things / STEP_SETTINGS[step].sort.baskets));
    const oddMost = Math.max(...steps.map((step) => STEP_SETTINGS[step].odd.count - 1));
    for (const [id, { things }] of Object.entries(GROUPS)) {
      expect(things.length, id).toBeGreaterThanOrEqual(Math.max(most, oddMost));
      expect(new Set(things).size, id).toBe(things.length);
    }
    expect(SIZE_THINGS.length).toBeGreaterThanOrEqual(Math.max(...steps.map((step) => STEP_SETTINGS[step].order.count)));
  });

  it('uses every group in a set', () => {
    const used = new Set(SETS.flatMap((set) => set.groups));
    expect([...used].sort()).toEqual(Object.keys(GROUPS).sort());
  });
});

describe('round length', () => {
  it('asks fewer sorting and ordering tasks, as they take many taps', () => {
    expect(taskCountFor('odd', 4)).toBe(5);
    expect(taskCountFor('sort', 4)).toBe(5);
    expect(taskCountFor('odd', 9)).toBe(15);
    expect(taskCountFor('sort', 9)).toBe(MAX_SORT_TASKS);
    expect(taskCountFor('order', 9)).toBe(MAX_ORDER_TASKS);
    expect(taskCountFor('order', 6)).toBe(Math.min(10, MAX_ORDER_TASKS));
  });
});

describe('sort tasks', () => {
  it.each(steps)('step %i: the same number of things for each basket, all from its group', (step) => {
    const { baskets, things, levels } = STEP_SETTINGS[step].sort;
    for (const seed of SEEDS) {
      const task = createSortTask(step, seeded(seed));
      expect(task.groups).toHaveLength(baskets);
      expect(task.things).toHaveLength(things);
      expect(task.things.map((thing) => thing.id)).toEqual(task.things.map((_, i) => i));
      expect(new Set(task.things.map((thing) => thing.picture)).size).toBe(things);
      const set = SETS.find((candidate) => task.groups.every((group) => candidate.groups.includes(group)) && levels.includes(candidate.level));
      expect(set).toBeTruthy();
      for (const group of task.groups) {
        const mine = task.things.filter((thing) => thing.target === group);
        expect(mine).toHaveLength(things / baskets);
        for (const thing of mine) expect(GROUPS[group].things).toContain(thing.picture);
      }
    }
  });
});

describe('order tasks', () => {
  it.each(steps)('step %i: things of growing size with one place each, mixed up', (step) => {
    const { count, smallest, reverse, real } = STEP_SETTINGS[step].order;
    const kinds = new Set();
    for (const seed of SEEDS) {
      const task = createOrderTask(step, seeded(seed));
      kinds.add(task.byRealSize ? 'real' : task.bigFirst ? 'bigFirst' : 'smallFirst');
      expect(task.places).toBe(count);
      expect(task.things.map((thing) => thing.target).sort()).toEqual(Array.from({ length: count }, (_, i) => i));
      expect(task.things.some((thing, i) => thing.target !== i)).toBe(true);
      const byPlace = [...task.things].sort((a, b) => a.target - b.target);
      const pictures = new Set(task.things.map((thing) => thing.picture));
      if (task.byRealSize) {
        // Different things drawn alike, in the order of one chain.
        expect(pictures.size).toBe(count);
        expect(task.things.every((thing) => thing.size === REAL_SIZE_LOOK)).toBe(true);
        const chain = REAL_SIZE_CHAINS.find((candidate) => candidate.includes(byPlace[0].picture));
        const positions = byPlace.map((thing) => chain.indexOf(thing.picture));
        for (let i = 1; i < count; i++) expect(positions[i]).toBeGreaterThan(positions[i - 1]);
        expect(task.promptKey).toBe('squirrel.task.orderReal');
        continue;
      }
      expect(pictures.size).toBe(1);
      const sizes = byPlace.map((thing) => thing.size);
      const growing = task.bigFirst ? [...sizes].reverse() : sizes;
      expect(growing[0]).toBeCloseTo(smallest);
      expect(growing[count - 1]).toBeCloseTo(1);
      for (let i = 1; i < count; i++) expect(growing[i]).toBeGreaterThan(growing[i - 1] + 0.08);
      expect(task.promptKey).toBe(task.bigFirst ? 'squirrel.task.orderBigFirst' : 'squirrel.task.order');
    }
    const expected = ['smallFirst', ...(reverse ? ['bigFirst'] : []), ...(real > 0 ? ['real'] : [])];
    expect([...kinds].sort()).toEqual(expected.sort());
  });

  it('has real-size chains long enough for every step', () => {
    const most = Math.max(...steps.filter((step) => STEP_SETTINGS[step].order.real > 0).map((step) => STEP_SETTINGS[step].order.count));
    expect(REAL_SIZE_CHAINS.some((chain) => chain.length >= most)).toBe(true);
  });
});

describe('odd tasks', () => {
  it.each(steps)('step %i: one picture of another group among the others', (step) => {
    const { count, levels } = STEP_SETTINGS[step].odd;
    for (const seed of SEEDS) {
      const task = createOddTask(step, seeded(seed));
      expect(task.pictures).toHaveLength(count);
      expect(new Set(task.pictures).size).toBe(count);
      expect(task.pictures).toContain(task.answer);
      expect(GROUPS[task.otherGroup].things).toContain(task.answer);
      for (const picture of task.pictures) if (picture !== task.answer) expect(GROUPS[task.group].things).toContain(picture);
      expect(SETS.some((set) => levels.includes(set.level) && set.groups.includes(task.group) && set.groups.includes(task.otherGroup))).toBe(true);
    }
  });
});

describe('board', () => {
  const task = { things: [{ id: 0, target: 'fruit' }, { id: 1, target: 'animals' }] };

  it('takes a thing only onto its own target, and is finished when all are in place', () => {
    const board = createBoard(task);
    expect(board.place(0, 'animals')).toEqual({ correct: false, finished: false });
    expect(board.isPlaced(0)).toBe(false);
    expect(board.place(0, 'fruit')).toEqual({ correct: true, finished: false });
    expect(board.place(0, 'fruit')).toBeNull();
    expect(board.place(7, 'fruit')).toBeNull();
    expect(board.place(1, 'animals')).toEqual({ correct: true, finished: true });
    expect(board.finished).toBe(true);
  });

  it('follows the quiz rule: wrong drops are one mistake per task, a star only without one', () => {
    const random = seeded(9);
    const round = createRound({ taskCount: 2, nextTask: () => createSortTask(1, random) });
    // Task 1: two wrong drops, then everything right.
    let board = createBoard(round.task);
    const [first] = round.task.things;
    const wrong = round.task.groups.find((group) => group !== first.target);
    for (let i = 0; i < 2; i++) if (!board.place(first.id, wrong).correct) round.miss();
    for (const thing of round.task.things) board.place(thing.id, thing.target);
    expect(board.finished).toBe(true);
    round.answer(round.task.answer);
    // Task 2: all right.
    board = createBoard(round.task);
    for (const thing of round.task.things) board.place(thing.id, thing.target);
    round.answer(round.task.answer);
    expect(round.result()).toEqual({ completed: false, mistakes: 1, total: 2 });
  });
});

describe('texts', () => {
  it('has every squirrel text in both languages, and a name for every group', () => {
    const keys = Object.keys(de).filter((key) => key.startsWith('squirrel.'));
    expect(keys.length).toBeGreaterThan(20);
    for (const key of keys) expect(sv[key], key).toBeTruthy();
    for (const key of Object.keys(sv).filter((k) => k.startsWith('squirrel.'))) expect(de[key], key).toBeTruthy();
    for (const group of Object.keys(GROUPS)) expect(de[`squirrel.group.${group}`], group).toBeTruthy();
    for (const key of ['squirrel.task.sort', 'squirrel.task.order', 'squirrel.task.orderBigFirst', 'squirrel.task.orderReal', 'squirrel.task.odd', 'squirrel.odd.right', 'squirrel.odd.wrong', 'squirrel.pickFirst']) {
      expect(de[key], key).toBeTruthy();
    }
  });
});
