import { describe, expect, it } from 'vitest';
import { FEELINGS, FEELING_EMOJIS, SITUATIONS } from './feelings.js';
import { MAX_STEP, MIN_STEP, STEP_SETTINGS, settingsFor, startStepForAge } from './steps.js';
import { createDogTask, situationsFor } from './tasks.js';
import { withTexts } from './dogGame.js';
import { game } from './index.js';
import { createRound, tasksPerRound } from '../round.js';
import { applyRoundResult } from '../progress.js';
import { translate } from '../../i18n/index.js';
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

const STEPS = Array.from({ length: MAX_STEP - MIN_STEP + 1 }, (_, i) => MIN_STEP + i);
const tasksFor = (step, count = 400) => Array.from({ length: count }, (_, seed) => createDogTask(step, seeded(seed + 1)));

describe('steps', () => {
  it('has a setting for every step, never getting easier', () => {
    for (const step of STEPS.slice(1)) {
      const now = STEP_SETTINGS[step];
      const before = STEP_SETTINGS[step - 1];
      expect(now.feelings.length).toBeGreaterThanOrEqual(before.feelings.length);
      expect(now.choices).toBeGreaterThanOrEqual(before.choices);
      expect(now.situationShare).toBeGreaterThanOrEqual(before.situationShare);
      expect(now.choices).toBeLessThanOrEqual(now.feelings.length);
    }
  });

  it('starts with the five agreed feelings and adds tired only at the high steps', () => {
    expect(STEP_SETTINGS[3].feelings).toEqual(['happy', 'sad', 'angry', 'scared', 'surprised']);
    for (const step of STEPS) expect(STEP_SETTINGS[step].feelings.includes('tired')).toBe(step >= 6);
  });

  it.each([[3, 1], [4, 1], [5, 2], [6, 4], [7, 4], [8, 5], [9, 6], [10, 6], [12, 6]])('starts age %i at step %i', (age, step) => {
    expect(startStepForAge(age)).toBe(step);
  });

  it('brings situations from the step where the 6-year-olds start', () => {
    for (const step of STEPS) expect(settingsFor(step).situationShare > 0).toBe(step >= startStepForAge(6));
  });

  it('keeps steps outside the table in range', () => {
    expect(settingsFor(0)).toBe(STEP_SETTINGS[MIN_STEP]);
    expect(settingsFor(99)).toBe(STEP_SETTINGS[MAX_STEP]);
  });

  it('goes up after a completed round and down after a failed one', () => {
    const steps = new Map();
    const store = {
      getStep: () => steps.get('x') ?? null,
      setStep: (_p, _a, value) => steps.set('x', value),
      getStars: () => 0,
      addStar: () => 1,
    };
    const options = { profileId: 'p', animal: 'dog', startStep: game.startStepForAge(6), maxStep: game.maxStep };
    applyRoundResult(store, { ...options, result: { completed: true, mistakes: 0 } });
    expect(steps.get('x')).toBe(5);
    applyRoundResult(store, { ...options, result: { completed: false, mistakes: 2 } });
    expect(steps.get('x')).toBe(4);
  });
});

describe('feelings and situations', () => {
  it('has an answer face for every feeling', () => {
    for (const feeling of FEELINGS) expect(FEELING_EMOJIS[feeling]).toBeTruthy();
  });

  it('has situations for every feeling, with unique ids', () => {
    for (const feeling of FEELINGS) expect(SITUATIONS.some((s) => s.feeling === feeling && !s.hard)).toBe(true);
    expect(new Set(SITUATIONS.map((s) => s.id)).size).toBe(SITUATIONS.length);
  });

  it('never gives the answer away in the pictures of a situation', () => {
    const faces = Object.values(FEELING_EMOJIS);
    for (const situation of SITUATIONS) {
      expect(situation.scene.length).toBeGreaterThan(0);
      for (const picture of situation.scene) expect(faces).not.toContain(picture);
    }
  });

  it('has every text in German and Swedish', () => {
    const keys = [
      'dog.task.face', 'dog.correct.dog', 'dog.wrong.dog', 'dog.correct.situation', 'dog.wrong.situation',
      ...FEELINGS.map((feeling) => `dog.feeling.${feeling}`),
      ...SITUATIONS.map((situation) => `dog.situation.${situation.id}`),
    ];
    for (const key of keys) {
      expect(de[key], key).toBeTruthy();
      expect(sv[key], key).toBeTruthy();
    }
  });
});

describe('tasks', () => {
  it.each(STEPS)('step %i: the right feeling is among the choices, all from the step', (step) => {
    const { feelings, choices } = settingsFor(step);
    for (const task of tasksFor(step)) {
      expect(task.options).toContain(task.answer);
      expect(task.options).toHaveLength(choices);
      expect(new Set(task.options).size).toBe(choices);
      for (const option of task.options) expect(feelings).toContain(option);
      // The faces keep their places on the screen.
      expect(task.options).toEqual(FEELINGS.filter((feeling) => task.options.includes(feeling)));
    }
  });

  it.each(STEPS)('step %i: situations only from step 4, hard ones only at the top', (step) => {
    const tasks = tasksFor(step);
    const situations = tasks.filter((task) => task.kind === 'situation');
    const { situationShare, subtle, hardSituations } = settingsFor(step);
    if (situationShare === 0) expect(situations).toHaveLength(0);
    else expect(situations.length / tasks.length).toBeCloseTo(situationShare, 1);
    for (const task of situations) {
      const situation = SITUATIONS.find((s) => s.id === task.situation);
      expect(task.answer).toBe(situation.feeling);
      expect(task.promptKey).toBe(`dog.situation.${situation.id}`);
      if (!hardSituations) expect(situation.hard).toBeFalsy();
    }
    for (const task of tasks.filter((t) => t.kind === 'face')) {
      expect(task.subtle).toBe(subtle);
      expect(task.answer).toBe(task.feeling);
    }
  });

  it('asks every feeling of a step and every situation it may', () => {
    for (const step of STEPS) {
      const tasks = tasksFor(step, 1500);
      const asked = new Set(tasks.filter((t) => t.kind === 'face').map((t) => t.feeling));
      expect([...asked].sort()).toEqual([...settingsFor(step).feelings].sort());
      const told = new Set(tasks.filter((t) => t.kind === 'situation').map((t) => t.situation));
      expect(told.size).toBe(situationsFor(step).length);
    }
    expect(situationsFor(7).some((s) => s.hard)).toBe(true);
  });

  it('makes a round of the length for the age', () => {
    for (const age of [4, 6, 9]) {
      const round = createRound({ taskCount: tasksPerRound(age), nextTask: () => createDogTask(startStepForAge(age)) });
      let count = 0;
      while (!round.finished) {
        round.answer(round.task.answer);
        count++;
      }
      expect(count).toBe(tasksPerRound(age));
      expect(round.result()).toEqual({ completed: true, mistakes: 0, total: count });
    }
  });
});

describe('texts of a task', () => {
  const t = (language) => (key, params) => translate(language, key, params);

  it('labels each answer face with its name and names the right feeling after an answer', () => {
    const task = withTexts({ kind: 'face', feeling: 'sad', options: ['happy', 'sad', 'angry'], answer: 'sad' }, t('de'));
    expect(task.optionLabels).toEqual(['😄\nfröhlich', '😢\ntraurig', '😠\nwütend']);
    expect(translate('de', task.feedback.wrongKey, task.feedback.params)).toBe('Schau mal genau: Der Hund ist traurig.');
    expect(translate('de', task.feedback.correctKey, task.feedback.params)).toBe('Genau! Der Hund ist traurig.');
  });

  it('speaks of the situation, not the dog, after a situation', () => {
    const task = withTexts({ kind: 'situation', situation: 'thunder', options: ['happy', 'scared'], answer: 'scared' }, t('sv'));
    expect(translate('sv', task.feedback.wrongKey, task.feedback.params)).toBe('Hm, jag tror att man blir rädd då.');
  });
});
