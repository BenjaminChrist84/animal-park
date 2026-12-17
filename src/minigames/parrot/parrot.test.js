import { describe, expect, it } from 'vitest';
import { EASY_FROM, HARD_BELOW, createParrotTask, practiceLanguageOf, similarity, taskMode, wordPairs } from './tasks.js';
import { MAX_STEP, MIN_STEP, STEP_SETTINGS, startStepForAge } from './steps.js';
import { applyRoundResult } from '../progress.js';
import de from '../../i18n/owl/de.json';
import sv from '../../i18n/owl/sv.json';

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

const LANGUAGES = ['de', 'sv'];
const STEPS = Array.from({ length: MAX_STEP - MIN_STEP + 1 }, (_, i) => MIN_STEP + i);

function tasksFor(step, options, count = 300) {
  return Array.from({ length: count }, (_, seed) => createParrotTask(step, options, seeded(seed + 1)));
}

describe('practice language', () => {
  it('is always the language the profile has not set', () => {
    expect(practiceLanguageOf('de')).toBe('sv');
    expect(practiceLanguageOf('sv')).toBe('de');
  });

  it.each([['de', sv], ['sv', de]])('%s children hear and pick the words of the other language', (language, practised) => {
    for (const age of [4, 6, 9]) {
      for (const task of tasksFor(3, { language, age }, 100)) {
        expect(Object.values(practised)).toContain(task.answer);
        task.options.forEach((option) => expect(Object.values(practised)).toContain(option));
        if (task.spoken?.length) expect(task.spoken.every((part) => part.language === practiceLanguageOf(language))).toBe(true);
      }
    }
  });

  it('pairs every picture word with its word in the practice language', () => {
    const pairs = wordPairs('de');
    expect(pairs).toHaveLength(100);
    expect(pairs.find((p) => p.id === 'dog')).toMatchObject({ own: de.dog, word: sv.dog, emoji: '🐶' });
    expect(wordPairs('sv').find((p) => p.id === 'butterfly')).toMatchObject({ own: sv.butterfly, word: de.butterfly });
  });
});

describe('taskMode', () => {
  it.each([
    [4, true, { showWord: false, reverse: false, noVoice: false }],
    [5, true, { showWord: false, reverse: false, noVoice: false }],
    [6, true, { showWord: true, reverse: false, noVoice: false }],
    [7, true, { showWord: true, reverse: false, noVoice: false }],
    [8, true, { showWord: true, reverse: true, noVoice: false }],
    [10, true, { showWord: true, reverse: true, noVoice: false }],
    [4, false, { showWord: true, reverse: false, noVoice: true }],
    [9, false, { showWord: true, reverse: true, noVoice: true }],
  ])('age %i with voice %s', (age, hasVoice, mode) => {
    expect(taskMode({ age, hasVoice })).toEqual(mode);
  });
});

describe('startStepForAge', () => {
  it.each([[4, 1], [5, 1], [6, 2], [7, 2], [8, 3], [9, 3], [10, 4], [3, 1], [12, 4]])('age %i starts at step %i', (age, step) => {
    expect(startStepForAge(age)).toBe(step);
  });
});

describe('step rule', () => {
  function fakeStore(step) {
    const steps = {};
    let stars = 0;
    if (step !== undefined) steps.parrot = step;
    return {
      getStep: (id, animal) => steps[animal],
      setStep: (id, animal, value) => (steps[animal] = value),
      getStars: () => stars,
      addStar: () => ++stars,
    };
  }
  const apply = (store, completed) => applyRoundResult(store, { profileId: 'p', animal: 'parrot', result: { completed, mistakes: completed ? 0 : 2, total: 5 }, startStep: 1, maxStep: MAX_STEP });

  it('goes up after a round without mistakes and down after one with mistakes, within the steps', () => {
    expect(apply(fakeStore(2), true)).toMatchObject({ step: 3, starEarned: true });
    expect(apply(fakeStore(2), false)).toMatchObject({ step: 1, starEarned: false });
    expect(apply(fakeStore(MAX_STEP), true).step).toBe(MAX_STEP);
    expect(apply(fakeStore(MIN_STEP), false).step).toBe(MIN_STEP);
  });
});

describe('createParrotTask', () => {
  it.each(LANGUAGES.flatMap((language) => STEPS.map((step) => [language, step])))('%s step %i: the number of choices, unique options with the answer', (language, step) => {
    for (const age of [4, 8]) {
      for (const task of tasksFor(step, { language, age })) {
        expect(task.options).toHaveLength(STEP_SETTINGS[step].choices);
        expect(new Set(task.options).size).toBe(task.options.length);
        expect(task.options).toContain(task.answer);
      }
    }
  });

  it.each(LANGUAGES)('%s: under 6 the word is only heard, twice, and the child taps a picture', (language) => {
    for (const task of tasksFor(2, { language, age: 5 })) {
      expect(task.kind).toBe('listen');
      expect(task.text).toBeUndefined();
      expect(task.listen).toBe(true);
      expect(task.noteKey).toBeUndefined();
      expect(task.spoken).toEqual([{ text: task.answer, language: practiceLanguageOf(language) }, { text: task.answer, language: practiceLanguageOf(language) }]);
      expect(task.optionStyle).toBe('picture');
      const pair = wordPairs(language).find((p) => p.word === task.answer);
      expect(task.optionLabels[task.options.indexOf(task.answer)]).toBe(pair.emoji);
    }
  });

  it('from 6 the word is also shown written, still without the reverse direction', () => {
    for (const age of [6, 7]) {
      for (const task of tasksFor(2, { language: 'de', age })) {
        expect(task.kind).toBe('listen');
        expect(task.text).toBe(task.answer);
        expect(task.listen).toBe(true);
      }
    }
  });

  it.each(LANGUAGES)('%s: from 8 both directions are mixed within a round', (language) => {
    const tasks = tasksFor(3, { language, age: 8 });
    const reverse = tasks.filter((task) => task.kind === 'reverse');
    expect(reverse.length).toBeGreaterThan(100);
    expect(reverse.length).toBeLessThan(200);
    for (const task of reverse) {
      const pair = wordPairs(language).find((p) => p.word === task.answer);
      expect(task.params).toEqual({ word: pair.own });
      expect(task.picture).toEqual({ emoji: pair.emoji, groups: [1] });
      expect(task.optionStyle).toBe('word');
      expect(task.spoken).toBeUndefined();
    }
  });

  it('without a voice for the practice language the word is shown with a hint for parents', () => {
    for (const age of [4, 6]) {
      for (const task of tasksFor(1, { language: 'de', age, hasVoice: false })) {
        expect(task.promptKey).toBe('parrot.task.read');
        expect(task.text).toBe(task.answer);
        expect(task.listen).toBe(false);
        expect(task.spoken).toEqual([]);
        expect(task.noteKey).toBe('parrot.noVoice');
      }
    }
  });

  it('uses easy words on step 1 and hard words on steps 4 and 5', () => {
    for (const task of tasksFor(1, { language: 'de', age: 4 })) {
      const pair = wordPairs('de').find((p) => p.word === task.answer);
      expect(similarity(pair.own, pair.word)).toBeGreaterThanOrEqual(EASY_FROM);
    }
    for (const step of [4, 5]) {
      for (const task of tasksFor(step, { language: 'sv', age: 9 })) {
        const pair = wordPairs('sv').find((p) => p.word === task.answer);
        expect(similarity(pair.own, pair.word)).toBeLessThan(HARD_BELOW);
      }
    }
  });

  it('says the right word once more after a wrong answer', () => {
    const task = createParrotTask(2, { language: 'de', age: 5 }, seeded(7));
    const pair = wordPairs('de').find((p) => p.word === task.answer);
    expect(task.feedback).toEqual({
      correctKey: 'parrot.correct',
      wrongKey: 'parrot.wrong',
      params: { meaning: pair.own },
      word: { text: pair.word, language: 'sv' },
    });
  });

  it('knows how alike words look', () => {
    expect(similarity('Hund', 'hund')).toBe(1);
    expect(similarity('Banane', 'banan')).toBeGreaterThanOrEqual(EASY_FROM);
    expect(similarity('Schmetterling', 'fjäril')).toBeLessThan(HARD_BELOW);
  });
});
