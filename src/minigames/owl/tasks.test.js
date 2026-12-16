import { describe, expect, it } from 'vitest';
import { createOwlTask } from './tasks.js';
import { MAX_STEP, MIN_STEP, startStepForAge } from './steps.js';
import { PICTURES } from './pictures.js';
import { lettersOf, startsClearly, wordsFor } from './words.js';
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
const CASES = LANGUAGES.flatMap((language) => STEPS.map((step) => [language, step]));

function tasksFor(step, language, count = 300) {
  return Array.from({ length: count }, (_, seed) => createOwlTask(step, language, seeded(seed + 1)));
}

const lengthOf = (word) => lettersOf(word).length;

describe('word lists', () => {
  it.each([['de', de], ['sv', sv]])('%s has a word for each of the 100 pictures', (language, words) => {
    expect(Object.keys(PICTURES)).toHaveLength(100);
    expect(Object.keys(words).sort()).toEqual(Object.keys(PICTURES).sort());
    const lower = Object.values(words).map((w) => w.toLowerCase());
    expect(new Set(lower).size).toBe(100);
    for (const word of Object.values(words)) {
      expect(word).toBe(word.normalize('NFC'));
      expect(word).toMatch(/^\p{L}+$/u);
    }
  });

  it('has a different picture for every word', () => {
    expect(new Set(Object.values(PICTURES)).size).toBe(100);
  });

  it('leaves out words whose first letter sounds different', () => {
    expect(startsClearly('Schaf', 'de')).toBe(false);
    expect(startsClearly('Eule', 'de')).toBe(false);
    expect(startsClearly('Hund', 'de')).toBe(true);
    expect(startsClearly('sked', 'sv')).toBe(false);
    expect(startsClearly('stjärna', 'sv')).toBe(false);
    expect(startsClearly('get', 'sv')).toBe(false);
    expect(startsClearly('katt', 'sv')).toBe(true);
  });
});

describe('startStepForAge', () => {
  it.each([[4, 1], [5, 2], [6, 3], [7, 4], [8, 5], [9, 6], [10, 7], [3, 1], [12, 7]])(
    'age %i starts at step %i',
    (age, step) => expect(startStepForAge(age)).toBe(step),
  );
});

describe('createOwlTask', () => {
  it.each(CASES)('%s step %i: options are unique and the answer can be given', (language, step) => {
    for (const task of tasksFor(step, language)) {
      expect(new Set(task.options).size).toBe(task.options.length);
      if (task.spell) {
        expect(task.optionLabels.slice().sort()).toEqual(expect.arrayContaining(lettersOf(task.answer).sort()));
      } else {
        expect(task.options).toContain(task.answer);
        expect(task.options.length).toBe(step <= 5 ? 3 : 4);
      }
    }
  });

  it.each(LANGUAGES)('%s step 1: pictures as answers, only one starts with the letter', (language) => {
    const words = wordsFor(language);
    for (const task of tasksFor(1, language)) {
      expect(task.optionStyle).toBe('picture');
      const starts = task.options.filter((w) => w[0].toUpperCase().normalize('NFD')[0] === task.params.letter.normalize('NFD')[0]);
      expect(starts).toEqual([task.answer]);
      task.options.forEach((w, i) => expect(task.optionLabels[i]).toBe(words.find((e) => e.word === w).emoji));
      expect(startsClearly(task.answer, language)).toBe(true);
    }
  });

  it.each(LANGUAGES)('%s step 2: the first letter of the pictured word', (language) => {
    for (const task of tasksFor(2, language)) {
      expect(task.answer).toBe(task.params.word[0].toUpperCase());
      expect(task.picture.emoji).toBeTruthy();
    }
  });

  it.each(LANGUAGES)('%s step 3: a short word is shown but not read aloud', (language) => {
    for (const task of tasksFor(3, language)) {
      expect(task.text).toBe(task.answer);
      expect(lengthOf(task.answer)).toBeLessThanOrEqual(4);
      expect(task.params).toEqual({});
    }
  });

  it.each(LANGUAGES)('%s step 4: the word for a picture', (language) => {
    const words = wordsFor(language);
    for (const task of tasksFor(4, language)) {
      expect(words.find((e) => e.word === task.answer).emoji).toBe(task.picture.emoji);
      expect(task.params).toEqual({});
    }
  });

  it.each(CASES.filter(([, step]) => step === 5 || step === 6))('%s step %i: one letter is missing, never the first', (language, step) => {
    const known = new Set(wordsFor(language).map((e) => e.word.toLowerCase()));
    for (const task of tasksFor(step, language)) {
      const letters = lettersOf(task.params.word);
      const position = lettersOf(task.text).indexOf('_');
      expect(position).toBeGreaterThan(0);
      expect(letters[position]).toBe(task.answer);
      if (step === 5) expect(letters.length).toBeLessThanOrEqual(4);
      else expect(letters.length).toBeGreaterThanOrEqual(5);
      for (const option of task.options.filter((o) => o !== task.answer)) {
        const other = letters.map((l, i) => (i === position ? option : l)).join('').toLowerCase();
        expect(known.has(other)).toBe(false);
      }
    }
  });

  it.each([['de', 7], ['sv', 7], ['de', 8], ['sv', 8]])('%s step %i: spell from shuffled letters', (language, step) => {
    for (const task of tasksFor(step, language)) {
      const length = lengthOf(task.answer);
      expect(task.spell).toBe(true);
      expect(task.options).toEqual(task.optionLabels.map((_, i) => i));
      expect(task.optionLabels).toHaveLength(length + (step === 8 ? 2 : 0));
      if (step === 7) expect(length).toBeLessThanOrEqual(4);
      else expect(length).toBeGreaterThanOrEqual(5);
    }
  });

  it('uses the words of the given language', () => {
    expect(Object.values(sv)).toContain(createOwlTask(4, 'sv', seeded(3)).answer);
    expect(Object.values(de)).toContain(createOwlTask(4, 'de', seeded(3)).answer);
  });
});
