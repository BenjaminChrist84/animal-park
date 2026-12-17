import { describe, expect, it } from 'vitest';
import { MAX_STEP, MIN_STEP, STEP_SETTINGS, VARIANTS, pickVariant, startStepForAge } from './steps.js';
import { ALL_PICTURES, KINDS, emojiOf, kindOf } from './pictures.js';
import { createMemoryDeck, createMissingTask } from './tasks.js';
import { MAX_MISTAKES, createMemoryBoard } from './memory.js';
import { memoryMessageKey } from './elephantGame.js';
import { applyRoundResult } from '../progress.js';
import { createRound } from '../round.js';
import { boardColumns } from '../../ui/elephant.js';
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

// A board with known places: a a b b c c (ids 0..5).
const knownBoard = () => createMemoryBoard(['a', 'a', 'b', 'b', 'c', 'c'].map((picture, id) => ({ id, picture })));

function memoryStore(step = null) {
  const steps = new Map();
  let stars = 0;
  return {
    getStep: () => steps.get('x') ?? step,
    setStep: (_p, _a, value) => steps.set('x', value),
    getStars: () => stars,
    addStar: () => ++stars,
  };
}

describe('steps', () => {
  it('has a setting for every step, growing harder', () => {
    for (const step of steps.slice(1)) {
      const now = STEP_SETTINGS[step];
      const before = STEP_SETTINGS[step - 1];
      expect(now.pairs).toBeGreaterThanOrEqual(before.pairs);
      expect(now.show).toBeGreaterThanOrEqual(before.show);
      expect(now.options).toBeGreaterThanOrEqual(before.options);
      expect(now.lookMsPerPicture).toBeLessThanOrEqual(before.lookMsPerPicture);
    }
  });

  it.each([[3, 1], [4, 1], [5, 2], [6, 3], [7, 4], [10, 7], [12, 7]])('starts age %i at step %i', (age, step) => {
    expect(startStepForAge(age)).toBe(step);
  });

  it('picks both variants', () => {
    const random = seeded(3);
    const picked = new Set(Array.from({ length: 40 }, () => pickVariant(random)));
    expect([...picked].sort()).toEqual([...VARIANTS].sort());
  });

  it('goes up after a completed round and down after a failed one, within the steps', () => {
    const store = memoryStore(3);
    const apply = (completed) => applyRoundResult(store, { profileId: 'p', animal: 'elephant', result: { completed, mistakes: 0, total: 3 }, startStep: 3, maxStep: MAX_STEP });
    expect(apply(true).step).toBe(4);
    expect(apply(false).step).toBe(3);
    const top = memoryStore(MAX_STEP);
    expect(applyRoundResult(top, { profileId: 'p', animal: 'elephant', result: { completed: true }, startStep: 1, maxStep: MAX_STEP }).step).toBe(MAX_STEP);
  });
});

describe('pictures', () => {
  it('has an emoji for every picture, and each picture in one kind only', () => {
    for (const id of ALL_PICTURES) expect(emojiOf(id), id).toBeTruthy();
    expect(new Set(ALL_PICTURES).size).toBe(ALL_PICTURES.length);
  });

  it('has enough pictures of each kind for the hardest step', () => {
    const hardest = STEP_SETTINGS[MAX_STEP];
    for (const list of Object.values(KINDS)) {
      expect(list.length).toBeGreaterThanOrEqual(hardest.pairs);
      expect(list.length).toBeGreaterThanOrEqual(hardest.show + hardest.options - 1);
    }
  });
});

describe('memory deck', () => {
  it.each(steps)('step %i: every picture exactly twice, as many pairs as the step says', (step) => {
    for (const seed of SEEDS) {
      const cards = createMemoryDeck(step, seeded(seed));
      expect(cards).toHaveLength(STEP_SETTINGS[step].pairs * 2);
      expect(cards.map((card) => card.id)).toEqual(cards.map((_, i) => i));
      const counts = {};
      for (const { picture } of cards) counts[picture] = (counts[picture] ?? 0) + 1;
      expect(Object.values(counts).every((count) => count === 2)).toBe(true);
      if (STEP_SETTINGS[step].sameKind) expect(new Set(cards.map((card) => kindOf(card.picture))).size).toBe(1);
    }
  });

  it('lays out every board size in a grid', () => {
    for (const step of steps) {
      const count = STEP_SETTINGS[step].pairs * 2;
      expect(count % boardColumns(count)).toBe(0);
    }
  });
});

describe('memory board', () => {
  it('finds a pair without mistakes', () => {
    const board = knownBoard();
    expect(board.turn(0)).toMatchObject({ kind: 'first' });
    expect(board.turn(1)).toMatchObject({ kind: 'pair', mistake: false, cards: [0, 1] });
    expect(board.pairsFound).toBe(1);
    expect(board.isMatched(0)).toBe(true);
  });

  it('counts no mistake when both cards were new', () => {
    const board = knownBoard();
    board.turn(0);
    expect(board.turn(2)).toMatchObject({ kind: 'noPair', mistake: false, reason: null });
    expect(board.mistakes).toBe(0);
  });

  it('counts a mistake when the second card was seen before', () => {
    const board = knownBoard();
    board.turn(0);
    board.turn(2);
    board.hide();
    board.turn(4); // new card c; its partner 5 is unknown
    expect(board.turn(2)).toMatchObject({ kind: 'noPair', mistake: true, reason: 'seenCard' });
    expect(board.mistakes).toBe(1);
  });

  it('counts a mistake when the partner of the first card was seen before', () => {
    const board = knownBoard();
    board.turn(0); // a
    board.turn(2); // b
    board.hide();
    board.turn(3); // b again: its partner 2 is known
    expect(board.turn(4)).toMatchObject({ kind: 'noPair', mistake: true, reason: 'seenPartner' });
  });

  it('counts at most one mistake per try', () => {
    const board = knownBoard();
    board.turn(0);
    board.turn(2);
    board.hide();
    board.turn(3);
    board.turn(0); // both reasons at once
    expect(board.mistakes).toBe(1);
  });

  it('ignores cards that are up, found, or while two are up', () => {
    const board = knownBoard();
    board.turn(0);
    expect(board.turn(0)).toBeNull();
    board.turn(2);
    expect(board.turn(4)).toBeNull();
    board.hide();
    board.turn(0);
    board.turn(1);
    expect(board.turn(1)).toBeNull();
  });

  // Plays a whole board: `wrongTries` tries with a known card first, then all pairs.
  function play(wrongTries) {
    const board = knownBoard();
    board.turn(0);
    board.turn(2);
    board.hide();
    for (let i = 0; i < wrongTries; i++) {
      board.turn(0);
      board.turn(2);
      board.hide();
    }
    for (const [a, b] of [[0, 1], [2, 3], [4, 5]]) {
      board.turn(a);
      board.turn(b);
    }
    return board;
  }

  it(`is completed with up to ${MAX_MISTAKES} mistakes`, () => {
    expect(MAX_MISTAKES).toBe(3);
    expect(play(0).result()).toEqual({ completed: true, mistakes: 0, total: 3 });
    expect(play(3).result()).toEqual({ completed: true, mistakes: 3, total: 3 });
    expect(play(4).result()).toEqual({ completed: false, mistakes: 4, total: 3 });
  });

  it('has no result before all pairs are found', () => {
    expect(() => knownBoard().result()).toThrow();
  });

  it('closes with its own words, not the quiz ones', () => {
    expect(memoryMessageKey({ completed: true })).toBe('elephant.result.memoryStar');
    expect(memoryMessageKey({ completed: false })).toBe('elephant.result.memoryTry');
  });
});

describe('what is missing', () => {
  it.each(steps)('step %i: one picture goes missing and is among the options', (step) => {
    const settings = STEP_SETTINGS[step];
    for (const seed of SEEDS) {
      const task = createMissingTask(step, seeded(seed));
      expect(task.shown).toHaveLength(settings.show);
      expect(new Set(task.shown).size).toBe(settings.show);
      expect(task.shown).toContain(task.answer);
      expect(task.after.filter(Boolean).sort()).toEqual(task.shown.filter((id) => id !== task.answer).sort());
      expect(task.after.includes(null)).toBe(!settings.shuffle);
      if (!settings.shuffle) expect(task.shown[task.after.indexOf(null)]).toBe(task.answer);
      expect(task.options).toHaveLength(settings.options);
      expect(new Set(task.options).size).toBe(settings.options);
      expect(task.options).toContain(task.answer);
      // The other choices were never shown, so only the missing picture is right.
      for (const id of task.options) if (id !== task.answer) expect(task.shown).not.toContain(id);
      expect(task.lookMs).toBe(settings.lookMsPerPicture * settings.show);
      if (settings.sameKind) expect(new Set([...task.shown, ...task.options].map(kindOf)).size).toBe(1);
    }
  });

  it('follows the quiz rule: every wrong picture is a mistake, a star only without one', () => {
    const random = seeded(5);
    const round = createRound({ taskCount: 3, nextTask: () => createMissingTask(1, random) });
    round.answer(round.task.answer);
    round.answer(round.task.options.find((id) => id !== round.task.answer));
    round.answer(round.task.answer);
    expect(round.result()).toEqual({ completed: false, mistakes: 1, total: 3 });
  });
});

describe('texts', () => {
  it('has every elephant text in both languages', () => {
    const keys = Object.keys(de).filter((key) => key.startsWith('elephant.'));
    expect(keys.length).toBeGreaterThan(10);
    for (const key of keys) expect(sv[key], key).toBeTruthy();
    for (const key of ['elephant.task.memory', 'elephant.task.look', 'elephant.task.missing', 'elephant.result.memoryStar', 'elephant.result.memoryTry', 'elephant.mistake.seenCard', 'elephant.mistake.seenPartner']) {
      expect(de[key], key).toBeTruthy();
    }
  });
});
