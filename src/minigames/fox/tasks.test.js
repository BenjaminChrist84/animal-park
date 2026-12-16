import { describe, expect, it } from 'vitest';
import { createFoxTask } from './tasks.js';
import { MAX_STEP, MIN_STEP, startStepForAge } from './steps.js';

// Small seeded generator so failures can be reproduced.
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

function tasksFor(step, count = 300) {
  return Array.from({ length: count }, (_, seed) => createFoxTask(step, seeded(seed + 1)));
}

const STEPS = Array.from({ length: MAX_STEP - MIN_STEP + 1 }, (_, i) => MIN_STEP + i);

describe('startStepForAge', () => {
  it.each([[4, 1], [5, 2], [6, 3], [7, 5], [8, 6], [9, 8], [10, 8], [3, 1], [12, 8]])(
    'age %i starts at step %i',
    (age, step) => expect(startStepForAge(age)).toBe(step),
  );
});

describe('createFoxTask', () => {
  it.each(STEPS)('step %i: the answer is one of unique, non-negative options', (step) => {
    for (const task of tasksFor(step)) {
      expect(task.options).toContain(task.answer);
      expect(new Set(task.options).size).toBe(task.options.length);
      expect(task.options.length).toBe(step <= 4 ? 3 : 4);
      for (const option of task.options) {
        expect(Number.isInteger(option)).toBe(true);
        expect(option).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it.each([[1, 5], [2, 10]])('step %i counts 1 to %i pictured objects', (step, max) => {
    for (const { promptKey, params, picture, answer } of tasksFor(step)) {
      expect(promptKey).toBe('fox.task.count');
      expect(params).toEqual({});
      expect(picture.groups).toEqual([answer]);
      expect(answer).toBeGreaterThanOrEqual(1);
      expect(answer).toBeLessThanOrEqual(max);
    }
  });

  it.each([[3, 5], [4, 10]])('step %i adds pictured groups up to %i', (step, maxSum) => {
    for (const { promptKey, params, picture, answer } of tasksFor(step)) {
      expect(promptKey).toBe('fox.task.plus');
      expect(picture.groups).toEqual([params.a, params.b]);
      expect(params.a + params.b).toBe(answer);
      expect(answer).toBeLessThanOrEqual(maxSum);
    }
  });

  it('shows pictures only up to step 4', () => {
    for (const step of STEPS) {
      for (const task of tasksFor(step, 20)) {
        if (step <= 4) expect(['🍎', '🍓', '⭐', '🐟', '🌸', '🥕']).toContain(task.picture.emoji);
        else expect(task.picture).toBeNull();
      }
    }
  });

  it('step 5 subtracts within 10 without negative results', () => {
    for (const { promptKey, params, answer } of tasksFor(5)) {
      expect(promptKey).toBe('fox.task.minus');
      expect(params.a).toBeLessThanOrEqual(10);
      expect(answer).toBe(params.a - params.b);
      expect(answer).toBeGreaterThanOrEqual(0);
    }
  });

  it.each([[6, 20], [7, 100]])('step %i adds and subtracts within %i', (step, max) => {
    const keys = new Set();
    for (const { promptKey, params, answer } of tasksFor(step)) {
      keys.add(promptKey);
      const expected = promptKey === 'fox.task.plus' ? params.a + params.b : params.a - params.b;
      expect(answer).toBe(expected);
      expect(answer).toBeGreaterThanOrEqual(0);
      expect(Math.max(params.a, params.b, answer)).toBeLessThanOrEqual(max);
    }
    expect(keys).toEqual(new Set(['fox.task.plus', 'fox.task.minus']));
  });

  it('step 8 uses the tables of 2, 5 and 10', () => {
    for (const { promptKey, params, answer } of tasksFor(8)) {
      expect(promptKey).toBe('fox.task.times');
      expect([params.a, params.b].some((f) => [2, 5, 10].includes(f))).toBe(true);
      expect(Math.max(params.a, params.b)).toBeLessThanOrEqual(10);
      expect(answer).toBe(params.a * params.b);
    }
  });

  it('step 9 uses all tables from 1 to 10', () => {
    for (const { promptKey, params, answer } of tasksFor(9)) {
      expect(promptKey).toBe('fox.task.times');
      expect(Math.min(params.a, params.b)).toBeGreaterThanOrEqual(1);
      expect(Math.max(params.a, params.b)).toBeLessThanOrEqual(10);
      expect(answer).toBe(params.a * params.b);
    }
  });

  it('step 10 mixes division without remainder and multiplication', () => {
    const keys = new Set();
    for (const { promptKey, params, answer } of tasksFor(10)) {
      keys.add(promptKey);
      if (promptKey === 'fox.task.divide') {
        expect(params.a).toBeLessThanOrEqual(100);
        expect(params.b).toBeGreaterThanOrEqual(2);
        expect(params.b).toBeLessThanOrEqual(10);
        expect(params.a % params.b).toBe(0);
        expect(answer).toBe(params.a / params.b);
      } else {
        expect(answer).toBe(params.a * params.b);
      }
    }
    expect(keys).toEqual(new Set(['fox.task.divide', 'fox.task.times']));
  });

  it('gives the same task for the same random sequence', () => {
    expect(createFoxTask(7, seeded(42))).toEqual(createFoxTask(7, seeded(42)));
  });
});
