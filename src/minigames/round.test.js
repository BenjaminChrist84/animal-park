import { describe, expect, it } from 'vitest';
import { createRound, tasksPerRound } from './round.js';

function taskSequence(answers) {
  let i = 0;
  return () => {
    const answer = answers[i++ % answers.length];
    return { promptKey: 'test', params: { answer }, answer };
  };
}

describe('tasksPerRound', () => {
  it.each([[4, 5], [5, 5], [6, 10], [7, 10], [8, 15], [10, 15]])('age %i plays %i tasks', (age, count) => {
    expect(tasksPerRound(age)).toBe(count);
  });
});

describe('createRound', () => {
  it('counts mistakes and gives one try per task', () => {
    const round = createRound({ taskCount: 3, nextTask: taskSequence([1, 2, 3]) });

    expect(round.answer(1)).toEqual({ correct: true, answer: 1 });
    expect(round.index).toBe(1);
    expect(round.answer(9)).toEqual({ correct: false, answer: 2 });
    expect(round.mistakes).toBe(1);
    expect(round.task.answer).toBe(3);
    expect(round.finished).toBe(false);
  });

  it('finishes after the last task and reports the result', () => {
    const round = createRound({ taskCount: 2, nextTask: taskSequence([1, 2]) });
    expect(() => round.result()).toThrow();

    round.answer(1);
    round.answer(2);

    expect(round.finished).toBe(true);
    expect(round.task).toBeNull();
    expect(round.result()).toEqual({ completed: true, mistakes: 0, total: 2 });
    expect(() => round.answer(1)).toThrow();
  });

  it('is not completed with a mistake', () => {
    const round = createRound({ taskCount: 1, nextTask: taskSequence([4]) });
    round.answer(5);
    expect(round.result()).toEqual({ completed: false, mistakes: 1, total: 1 });
  });

  it('counts slips inside a task as one mistake, and the task goes on', () => {
    const round = createRound({ taskCount: 2, nextTask: taskSequence([1, 2]) });
    round.miss();
    round.miss();
    expect(round.index).toBe(0);
    expect(round.answer(1)).toEqual({ correct: true, answer: 1 });
    round.answer(2);
    expect(round.result()).toEqual({ completed: false, mistakes: 1, total: 2 });
  });

  it('does not repeat a task of the same round', () => {
    const round = createRound({ taskCount: 3, nextTask: taskSequence([1, 2, 1, 2, 3]) });
    round.answer(1);
    round.answer(2);
    expect(round.task.answer).toBe(3);
  });

  it('does not give the same task twice in a row', () => {
    const round = createRound({ taskCount: 3, nextTask: taskSequence([1, 1, 1, 2, 3]) });
    expect(round.task.answer).toBe(1);
    round.answer(1);
    expect(round.task.answer).toBe(2);
  });
});
