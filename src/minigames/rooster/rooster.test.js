import { describe, expect, it } from 'vitest';
import { translate } from '../../i18n/index.js';
import { digitalTime, hourOf, minuteOf, normalize, timeOf, timePhrase } from './time.js';
import { DAY, MINUTES, createDayTask, createReadTask, createSetTask, createTask, distractors } from './tasks.js';
import { promptOf, wrongText } from './prompts.js';
import { dragHourHand, dragMinuteHand, hourAngle, minuteAngle, stepHours, stepMinutes } from './hands.js';
import { taskCountFor } from './roosterGame.js';
import { MAX_STEP, MIN_STEP, STEP_SETTINGS, VARIANTS, pickVariant, startStepForAge } from './steps.js';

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

const de = (key, params) => translate('de', key, params);
const sv = (key, params) => translate('sv', key, params);
const steps = Array.from({ length: MAX_STEP - MIN_STEP + 1 }, (_, i) => MIN_STEP + i);

describe('time', () => {
  it('counts minutes after twelve on a 12-hour face', () => {
    expect(timeOf(12, 0)).toBe(0);
    expect(timeOf(2, 30)).toBe(150);
    expect(hourOf(0)).toBe(12);
    expect(hourOf(-30)).toBe(11);
    expect(minuteOf(-30)).toBe(30);
    expect(normalize(720 + 65)).toBe(65);
    expect(digitalTime(timeOf(12, 5))).toBe('12:05');
  });
});

describe('timePhrase', () => {
  it.each([
    [3, 0, 'drei Uhr', 'klockan tre'],
    [1, 0, 'ein Uhr', 'klockan ett'],
    [12, 0, 'zwölf Uhr', 'klockan tolv'],
    [2, 30, 'halb drei', 'halv tre'],
    [12, 30, 'halb eins', 'halv ett'],
    [11, 30, 'halb zwölf', 'halv tolv'],
    [3, 15, 'Viertel nach drei', 'kvart över tre'],
    [2, 45, 'Viertel vor drei', 'kvart i tre'],
    [12, 45, 'Viertel vor eins', 'kvart i ett'],
    [3, 5, 'fünf nach drei', 'fem över tre'],
    [3, 10, 'zehn nach drei', 'tio över tre'],
    [3, 20, 'zwanzig nach drei', 'tjugo över tre'],
    [2, 25, 'fünf vor halb drei', 'fem i halv tre'],
    [2, 35, 'fünf nach halb drei', 'fem över halv tre'],
    [2, 40, 'zwanzig vor drei', 'tjugo i tre'],
    [2, 50, 'zehn vor drei', 'tio i tre'],
    [11, 55, 'fünf vor zwölf', 'fem i tolv'],
    [3, 17, '17 Minuten nach drei', '17 minuter över tre'],
    [3, 43, '17 Minuten vor vier', '17 minuter i fyra'],
  ])('%i:%i is "%s" and "%s"', (hour, minute, german, swedish) => {
    expect(timePhrase(de, timeOf(hour, minute))).toBe(german);
    expect(timePhrase(sv, timeOf(hour, minute))).toBe(swedish);
  });

  it('drops "klockan" inside a Swedish sentence', () => {
    expect(timePhrase(sv, timeOf(3, 0), 'sentence')).toBe('tre');
    expect(timePhrase(de, timeOf(1, 0), 'sentence')).toBe('ein Uhr');
    expect(timePhrase(sv, timeOf(2, 30), 'sentence')).toBe('halv tre');
  });

  it('has a phrase for every minute of the dial in both languages', () => {
    for (let total = 0; total < 720; total++) {
      for (const t of [de, sv]) expect(timePhrase(t, total)).not.toMatch(/[{}]|time\./);
    }
  });
});

describe('prompts', () => {
  it('say the time the child must find or set', () => {
    expect(promptOf(de, { kind: 'set', promptKey: 'rooster.set.time', params: { time: timeOf(2, 30) } })).toBe('Stell die Uhr auf halb drei.');
    expect(promptOf(sv, { kind: 'set', promptKey: 'rooster.set.time', params: { time: timeOf(3, 0) } })).toBe('Ställ klockan på tre.');
    expect(promptOf(sv, { kind: 'findClock', promptKey: 'rooster.read.findClock', params: { time: timeOf(3, 15) } })).toBe('Vilken klocka visar att klockan är kvart över tre?');
    expect(promptOf(de, { kind: 'after', promptKey: 'rooster.day.after', params: { activity: 'breakfast' } })).toBe('Frühstück! Und was mache ich danach?');
    expect(wrongText(de, { variant: 'set', answer: timeOf(4, 45) })).toBe('Schau mal, so ist es Viertel vor fünf.');
  });
});

describe('day tasks', () => {
  const order = DAY.map((a) => a.id);

  it('shows the pictures mixed up and expects them in the order of the day', () => {
    for (let s = 0; s < 50; s++) {
      const task = createDayTask({ cards: 5, kinds: ['order'] }, seeded(s));
      const answer = task.answer.split(',');
      expect(task.cards).toHaveLength(5);
      expect([...task.cards].sort()).toEqual([...answer].sort());
      expect(task.cards.join()).not.toBe(task.answer);
      expect(answer.map((id) => order.indexOf(id))).toEqual([...answer.map((id) => order.indexOf(id))].sort((a, b) => a - b));
    }
  });

  it('asks morning or night only about clear pictures', () => {
    for (let s = 0; s < 30; s++) {
      const task = createDayTask({ cards: 3, kinds: ['when2'] }, seeded(s));
      expect(task.options).toEqual(['morning', 'night']);
      expect(DAY.find((a) => a.id === task.activity).part).toBe(task.answer);
    }
  });

  it('knows what comes before, after, earlier and later', () => {
    for (let s = 0; s < 40; s++) {
      const after = createDayTask({ kinds: ['after'] }, seeded(s));
      expect(order.indexOf(after.answer)).toBe(order.indexOf(after.activity) + 1);
      expect(after.options).toContain(after.answer);
      expect(new Set(after.options).size).toBe(3);
      const before = createDayTask({ kinds: ['before'] }, seeded(s));
      expect(order.indexOf(before.answer)).toBe(order.indexOf(before.activity) - 1);
      const earlier = createDayTask({ kinds: ['earlier'] }, seeded(s));
      const later = createDayTask({ kinds: ['later'] }, seeded(s));
      expect(order.indexOf(earlier.answer)).toBe(Math.min(...earlier.options.map((id) => order.indexOf(id))));
      expect(order.indexOf(later.answer)).toBe(Math.max(...later.options.map((id) => order.indexOf(id))));
    }
  });
});

describe('read tasks', () => {
  it.each(steps.filter((s) => STEP_SETTINGS[s].read))('step %i: the answer is among distinct options of the right precision', (step) => {
    const settings = STEP_SETTINGS[step].read;
    for (let s = 0; s < 60; s++) {
      const task = createReadTask(settings, seeded(s * 7 + step));
      expect(task.options).toHaveLength(settings.options);
      expect(new Set(task.options).size).toBe(settings.options);
      expect(task.options).toContain(task.answer);
      if (task.kind !== 'hourLater' && settings.precision !== 'minute') {
        for (const option of task.options) expect(MINUTES[settings.precision]).toContain(option % 60);
      }
    }
  });

  it('offers the hour before and after as tricky choices for half hours', () => {
    const wrong = distractors(seeded(3), timeOf(2, 30), 'half', 6);
    expect(wrong).toEqual(expect.arrayContaining([timeOf(1, 30), timeOf(3, 30)]));
  });

  it('keeps full hours far apart on the first steps', () => {
    for (let s = 0; s < 30; s++) {
      const wrong = distractors(seeded(s), timeOf(5, 0), 'hour', 2);
      for (const t of wrong) expect([timeOf(4, 0), timeOf(6, 0)]).not.toContain(t);
    }
  });

  it('one hour later: the answer is 60 minutes on', () => {
    const task = createReadTask({ precision: 'minute', kinds: ['hourLater'], options: 4 }, seeded(5));
    expect(task.answer).toBe(normalize(task.clock + 60));
    expect(new Set(task.options).size).toBe(4);
  });
});

describe('set tasks', () => {
  it.each(steps.filter((s) => STEP_SETTINGS[s].set))('step %i: the target can be reached with the hand steps', (step) => {
    const settings = STEP_SETTINGS[step].set;
    for (let s = 0; s < 40; s++) {
      const task = createSetTask(settings, seeded(s));
      expect(normalize(task.answer - task.start) % settings.stepMinutes).toBe(0);
      expect(task.answer).not.toBe(task.start);
    }
  });
});

describe('steps', () => {
  it.each([[4, 1], [5, 2], [6, 3], [7, 4], [10, 7], [12, 7], [3, 1]])('age %i starts at step %i', (age, step) => {
    expect(startStepForAge(age)).toBe(step);
  });

  it('every step has settings for each variant it can pick', () => {
    for (const step of steps) {
      for (const variant of VARIANTS) {
        if (STEP_SETTINGS[step].weights[variant]) expect(STEP_SETTINGS[step][variant], `${step} ${variant}`).toBeTruthy();
      }
    }
  });

  it('picks only variants of the step, mostly the day for the youngest', () => {
    const counts = { day: 0, read: 0, set: 0 };
    const random = seeded(9);
    for (let i = 0; i < 300; i++) counts[pickVariant(1, random)]++;
    expect(counts.set).toBe(0);
    expect(counts.day).toBeGreaterThan(counts.read);
    for (let i = 0; i < 100; i++) expect(pickVariant(8, random)).not.toBe('day');
  });

  it('makes tasks of every variant on every step', () => {
    for (const step of steps) {
      for (const variant of VARIANTS.filter((v) => STEP_SETTINGS[step].weights[v])) {
        const task = createTask(variant, STEP_SETTINGS[step], seeded(step));
        expect(task.variant).toBe(variant);
        expect(promptOf(de, task)).not.toMatch(/[{}]/);
        expect(promptOf(sv, task)).not.toMatch(/[{}]/);
      }
    }
  });
});

describe('hands', () => {
  it('moves the minute hand in steps and the hour follows', () => {
    expect(stepMinutes(timeOf(2, 45), 1, 15)).toBe(timeOf(3, 0));
    expect(stepMinutes(timeOf(3, 0), -1, 30)).toBe(timeOf(2, 30));
    expect(stepMinutes(timeOf(12, 0), -1, 5)).toBe(timeOf(11, 55));
    expect(stepMinutes(timeOf(5, 0), 1, 60)).toBe(timeOf(6, 0));
    expect(stepHours(timeOf(12, 30), 1)).toBe(timeOf(1, 30));
  });

  it('snaps a dragged minute hand and moves the hour on across twelve', () => {
    expect(dragMinuteHand(timeOf(2, 0), 0.26, 15)).toBe(timeOf(2, 15));
    expect(dragMinuteHand(timeOf(2, 50), 0.02, 5)).toBe(timeOf(3, 0));
    expect(dragMinuteHand(timeOf(3, 5), 0.95, 5)).toBe(timeOf(2, 55));
    expect(dragMinuteHand(timeOf(3, 0), 0.5, 60)).toBe(timeOf(3, 0));
  });

  it('snaps a dragged hour hand to an hour and keeps the minutes', () => {
    expect(dragHourHand(timeOf(12, 0), 3 / 12)).toBe(timeOf(3, 0));
    expect(dragHourHand(timeOf(1, 30), 2.5 / 12)).toBe(timeOf(2, 30));
    expect(dragHourHand(timeOf(1, 0), 0.99)).toBe(timeOf(12, 0));
  });

  it('turns the hour hand with the minutes', () => {
    expect(hourAngle(timeOf(3, 0))).toBe(90);
    expect(hourAngle(timeOf(2, 30))).toBe(75);
    expect(minuteAngle(timeOf(2, 45))).toBe(270);
  });
});

describe('taskCountFor', () => {
  it('keeps rounds about the day short for older children', () => {
    expect(taskCountFor('day', 8)).toBe(8);
    expect(taskCountFor('read', 8)).toBe(15);
  });
});
