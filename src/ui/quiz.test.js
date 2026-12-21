import { describe, expect, it } from 'vitest';
import { dropKind } from './quiz.js';
import { createOwlTask } from '../minigames/owl/tasks.js';
import { MAX_STEP, MIN_STEP } from '../minigames/owl/steps.js';

describe('dropKind', () => {
  it('lets the owl\'s letter tiles be dragged only where the word has a gap or slots', () => {
    for (let step = MIN_STEP; step <= MAX_STEP; step++) {
      for (let i = 0; i < 20; i++) {
        const task = createOwlTask(step, 'de');
        // Steps 5 and 6 are the missing letter, 7 and 8 spelling.
        const expected = step >= 7 ? 'slot' : step >= 5 ? 'gap' : null;
        expect(dropKind(task), `step ${step}`).toBe(expected);
      }
    }
  });

  it('drops a spelling tile into a slot and a missing letter into the gap', () => {
    expect(dropKind({ spell: true, options: [0, 1] })).toBe('slot');
    expect(dropKind({ text: 'H_nd', options: ['a', 'e'] })).toBe('gap');
  });

  it('keeps quizzes without a place to drop on tap-only', () => {
    expect(dropKind({ options: [3, 4, 5] })).toBeNull();
    expect(dropKind({ text: 'Hund', options: ['H', 'B'] })).toBeNull();
    expect(dropKind({ picture: { emoji: '🍎', groups: [2, 3] }, options: [4, 5, 6] })).toBeNull();
  });
});
