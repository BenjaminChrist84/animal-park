import { describe, expect, it } from 'vitest';
import { MAX_STEP, MIN_STEP, PATH_FROM_STEP, STEP_SETTINGS, pathStepChange, pathsPerRound, pickVariant, startStepForAge, variantsForStep } from './steps.js';
import { REF_EMOJI, RELATION_OFFSETS, THINGS, THING_EMOJI, createWhereTask, matchingItems, slotOf } from './where.js';
import { createPathLevel, createPathRound, directionFrom, shortestPath, walk } from './path.js';
import { pathMessageKey } from './penguinGame.js';
import { game } from './index.js';
import { applyRoundResult } from '../progress.js';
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
const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);
const key = ({ col, row, layer }) => `${col},${row},${layer ?? ''}`;

function memoryStore(step = null) {
  let current = step;
  let stars = 0;
  return {
    getStep: () => current,
    setStep: (_p, _a, value) => { current = value; },
    getStars: () => stars,
    addStar: () => ++stars,
  };
}

describe('steps', () => {
  it('is a complete game entry for the registry', () => {
    expect(typeof game.start).toBe('function');
    expect(game.maxStep).toBe(MAX_STEP);
    expect(game.startStepForAge(6)).toBe(3);
  });

  it.each([[3, 1], [4, 1], [5, 2], [6, 3], [7, 4], [8, 5], [10, 7], [12, 7]])('starts age %i at step %i', (age, step) => {
    expect(startStepForAge(age)).toBe(step);
  });

  it('opens laying a path where 6-year-olds start, not before', () => {
    expect(PATH_FROM_STEP).toBe(startStepForAge(6));
    expect(variantsForStep(startStepForAge(4))).toEqual(['where']);
    expect(variantsForStep(startStepForAge(5))).toEqual(['where']);
    for (const step of steps.filter((s) => s >= PATH_FROM_STEP)) expect(variantsForStep(step)).toEqual(['where', 'path']);
    const random = seeded(4);
    const picked = new Set(Array.from({ length: 40 }, () => pickVariant(PATH_FROM_STEP, random)));
    expect([...picked].sort()).toEqual(['path', 'where']);
    expect(new Set(Array.from({ length: 40 }, () => pickVariant(1, random)))).toEqual(new Set(['where']));
  });

  it('grows harder with the step', () => {
    for (const step of steps.slice(1)) {
      const now = STEP_SETTINGS[step];
      const before = STEP_SETTINGS[step - 1];
      expect(now.where.relations.length).toBeGreaterThanOrEqual(before.where.relations.length);
      expect(now.where.items).toBeGreaterThanOrEqual(before.where.items);
      expect(now.path.width * now.path.height).toBeGreaterThanOrEqual(before.path.width * before.path.height);
      expect(now.path.length[1]).toBeGreaterThanOrEqual(before.path.length[1]);
      expect(now.path.holes).toBeGreaterThanOrEqual(before.path.holes);
    }
  });

  it('starts with above and below, adds left and right where 6-year-olds start', () => {
    expect(STEP_SETTINGS[1].where.relations).toEqual(['above', 'below']);
    for (const step of steps.filter((s) => s < startStepForAge(6))) expect(STEP_SETTINGS[step].where.relations).not.toContain('left');
    expect(STEP_SETTINGS[startStepForAge(6)].where.relations).toContain('left');
  });

  it('has fewer paths than quiz tasks per round', () => {
    expect([4, 6, 8, 10].map(pathsPerRound)).toEqual([3, 4, 5, 5]);
  });

  it('moves the step of a path round like the frog: up with at most one miss', () => {
    expect(pathStepChange({ completed: true, mistakes: 0 })).toBe(1);
    expect(pathStepChange({ completed: true, mistakes: 1 })).toBe(1);
    expect(pathStepChange({ completed: true, mistakes: 4 })).toBe(0);
    expect(pathStepChange({ completed: false, mistakes: 0 })).toBe(-1);
    expect(pathMessageKey({ mistakes: 0 })).toBe('penguin.result.pathPerfect');
    expect(pathMessageKey({ mistakes: 3 })).toBe('penguin.result.pathDone');
  });

  it('gives a star for a solved path round even with misses, and keeps the step', () => {
    const store = memoryStore(5);
    const result = { completed: true, mistakes: 3, total: 4 };
    const outcome = applyRoundResult(store, { profileId: 'p', animal: 'penguin', result: { ...result, stepChange: pathStepChange(result) }, startStep: 5, maxStep: MAX_STEP });
    expect(outcome.starEarned).toBe(true);
    expect(outcome.step).toBe(5);
  });
});

describe('where is ...?', () => {
  it.each(steps)('step %i: one right thing, the asked kind in the asked place', (step) => {
    const settings = STEP_SETTINGS[step].where;
    for (const seed of SEEDS) {
      const task = createWhereTask(step, seeded(seed));
      const { scene } = task;
      expect(scene.items).toHaveLength(settings.items);
      expect(scene.refs).toHaveLength(settings.refs);
      expect(settings.relations).toContain(task.relation);
      expect(task.promptKey).toBe(`penguin.where.${task.relation}`);
      // The answer is the only thing that fits the words.
      expect(matchingItems(task).map((item) => item.id)).toEqual([task.answer]);
      // Every thing has its own slot inside the grid; plain cells never hold a reference.
      expect(new Set(scene.items.map(key)).size).toBe(scene.items.length);
      for (const item of scene.items) {
        expect(item.col).toBeGreaterThanOrEqual(0);
        expect(item.col).toBeLessThan(scene.cols);
        expect(item.row).toBeGreaterThanOrEqual(0);
        expect(item.row).toBeLessThan(scene.rows);
        const onRef = scene.refs.some((ref) => ref.col === item.col && ref.row === item.row);
        expect(onRef).toBe(item.layer !== null);
        if (item.layer) expect(settings.relations).toContain('front');
      }
      if (!settings.mixed) expect(new Set(scene.items.map((item) => item.thing))).toEqual(new Set(['fish']));
      expect(scene.items.map((item) => item.id)).toEqual(scene.items.map((_, i) => i));
    }
  });

  it.each(steps)('step %i: puts things only on clear places next to a reference', (step) => {
    const { relations } = STEP_SETTINGS[step].where;
    const clear = new Set(['above', 'below', 'left', 'right', ...relations]);
    for (const seed of SEEDS) {
      const { scene } = createWhereTask(step, seeded(seed));
      const places = new Set(scene.refs.flatMap((ref) => [...clear].map((relation) => key(slotOf(ref, relation)))));
      for (const item of scene.items) expect(places.has(key(item))).toBe(true);
    }
  });

  it('puts things in front of or behind a reference only when asked or when clear places run out', () => {
    for (const step of steps) {
      for (const seed of SEEDS) {
        const task = createWhereTask(step, seeded(seed));
        const layered = task.scene.items.filter((item) => item.layer);
        const asked = ['front', 'behind'].includes(task.relation);
        const plain = task.scene.items.length - layered.length;
        if (asked) expect(layered.length).toBeGreaterThanOrEqual(1);
        else if (layered.length) expect(plain).toBe(4 * task.scene.refs.length - (task.scene.refs.length - 1));
      }
    }
  });

  it('puts the asked penguin first in a one-reference scene, and a second reference later', () => {
    expect(createWhereTask(1, seeded(1)).scene.refs).toEqual([{ kind: 'penguin', col: 1, row: 1 }]);
    const kinds = createWhereTask(5, seeded(2)).scene.refs.map((ref) => ref.kind);
    expect(kinds).toContain('penguin');
    expect(kinds).toHaveLength(2);
  });

  it('places something next to the asked one to tell it apart from', () => {
    for (const seed of SEEDS) {
      const task = createWhereTask(4, seeded(seed));
      const ref = task.scene.refs[0];
      const nearby = Object.keys(RELATION_OFFSETS).filter((relation) => relation !== task.relation).map((relation) => key(slotOf(ref, relation)));
      expect(task.scene.items.some((item) => item.id !== task.answer && nearby.includes(key(item)))).toBe(true);
    }
  });

  it('mixes kinds on higher steps, with the asked kind among the others', () => {
    for (const seed of SEEDS) {
      const task = createWhereTask(8, seeded(seed));
      const others = task.scene.items.filter((item) => item.id !== task.answer);
      expect(others.some((item) => item.thing === task.params.thing)).toBe(true);
      expect(others.some((item) => item.thing !== task.params.thing)).toBe(true);
    }
  });
});

describe('lay a path', () => {
  it.each(steps)('step %i: the fish can be reached in the step\'s number of steps', (step) => {
    const settings = STEP_SETTINGS[step].path;
    for (const seed of SEEDS) {
      const level = createPathLevel(step, seeded(seed));
      expect(level.width).toBe(settings.width);
      expect(level.holes).toHaveLength(settings.holes);
      expect(level.shortest).toEqual(shortestPath(level));
      expect(level.shortest.length).toBeGreaterThanOrEqual(settings.length[0]);
      expect(level.shortest.length).toBeLessThanOrEqual(settings.length[1]);
      expect(level.shortest.length).toBeLessThanOrEqual(level.maxCards);
      const straight = Math.abs(level.start.x - level.goal.x) + Math.abs(level.start.y - level.goal.y);
      if (settings.detour) expect(level.shortest.length).toBeGreaterThan(straight);
      expect(walk(level, level.shortest).outcome).toBe('goal');
    }
  });

  const level = { width: 3, height: 3, holes: [{ x: 1, y: 0 }], start: { x: 0, y: 0 }, goal: { x: 2, y: 0 }, shortest: ['down', 'right', 'right', 'up'], maxCards: 6 };

  it('walks around the hole to the fish', () => {
    expect(walk(level, ['down', 'right', 'right', 'up'])).toEqual({ cells: [{ x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }, { x: 2, y: 0 }], outcome: 'goal', failedAt: null });
  });

  it('falls into a hole or off the ice and names the card', () => {
    expect(walk(level, ['right', 'right'])).toMatchObject({ outcome: 'water', failedAt: 0, cells: [{ x: 1, y: 0 }] });
    expect(walk(level, ['down', 'left'])).toMatchObject({ outcome: 'water', failedAt: 1 });
  });

  it('stops at the fish even with cards left, and misses it when the cards run out', () => {
    expect(walk(level, ['down', 'right', 'right', 'up', 'left', 'left'])).toMatchObject({ outcome: 'goal', cells: { length: 4 } });
    expect(walk(level, ['down', 'right'])).toMatchObject({ outcome: 'short', failedAt: null });
  });

  it('turns keyboard directions into arrows', () => {
    expect(directionFrom({ x: -1, z: 0 })).toBe('left');
    expect(directionFrom({ x: 0, z: -1 })).toBe('up');
    expect(directionFrom({ x: 0, z: 1 })).toBe('down');
    expect(directionFrom({ x: 1, z: 0 })).toBe('right');
  });

  it('counts each run that misses the fish as a mistake and completes when all are solved', () => {
    const round = createPathRound({ pathCount: 2, nextLevel: () => level });
    expect(round.started).toBe(false);
    expect(round.run(['right']).outcome).toBe('water');
    expect(round.run(['down']).outcome).toBe('short');
    expect(round.failsHere).toBe(2);
    expect(round.run(level.shortest).outcome).toBe('goal');
    round.next();
    expect(round.failsHere).toBe(0);
    expect(round.finished).toBe(false);
    expect(round.result().completed).toBe(false);
    round.run(level.shortest);
    round.next();
    expect(round.finished).toBe(true);
    expect(round.result()).toEqual({ completed: true, mistakes: 2, total: 2 });
  });
});

describe('texts', () => {
  it('has every text in German and Swedish', () => {
    const keys = [
      ...Object.keys(RELATION_OFFSETS).map((relation) => `penguin.where.${relation}`),
      ...THINGS.flatMap((thing) => [`penguin.thing.${thing}`, `penguin.name.${thing}`]),
      ...Object.keys(REF_EMOJI).map((ref) => `penguin.ref.${ref}`),
      ...['left', 'up', 'down', 'right'].map((direction) => `penguin.path.arrow.${direction}`),
    ];
    for (const each of keys) {
      expect(de[each], each).toBeTruthy();
      expect(sv[each], each).toBeTruthy();
    }
    for (const thing of THINGS) expect(THING_EMOJI[thing]).toBeTruthy();
  });
});
