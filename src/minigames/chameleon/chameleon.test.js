import { describe, expect, it } from 'vitest';
import { BASIC_COLORS, COLORS, MIXES, PLACES, THINGS, mixOf } from './colors.js';
import { MAX_STEP, MIN_STEP, STEP_SETTINGS, VARIANTS, startStepForAge } from './steps.js';
import { createCamouflageTask, createFindTask, createPaintTask, createTask, pickVariant } from './tasks.js';
import de from '../../i18n/de.json';
import sv from '../../i18n/sv.json';
import { taskCountFor } from './chameleonGame.js';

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

describe('step settings', () => {
  it('has a setting for every step, with growing colours and choices', () => {
    for (const step of steps.slice(1)) {
      const now = STEP_SETTINGS[step];
      const before = STEP_SETTINGS[step - 1];
      expect(now.colors.length).toBeGreaterThanOrEqual(before.colors.length);
      expect(now.choices).toBeGreaterThanOrEqual(before.choices);
      expect(now.findItems).toBeGreaterThanOrEqual(before.findItems);
      expect(now.paintAreas).toBeGreaterThanOrEqual(before.paintAreas);
      expect(now.choices).toBeLessThanOrEqual(now.colors.length);
      expect(now.palette).toBeLessThanOrEqual(now.colors.length);
    }
  });

  it('starts 4-year-olds with the basic colours, swatches and nothing to read', () => {
    const first = STEP_SETTINGS[startStepForAge(4)];
    expect(first.colors).toEqual(BASIC_COLORS);
    expect(first.words).toBe(false);
    expect(first.mix).toBe(0);
  });

  it.each([[3, 1], [4, 1], [5, 2], [7, 4], [10, 7], [12, 7]])('starts age %i at step %i', (age, step) => {
    expect(startStepForAge(age)).toBe(step);
  });

  it('only asks for reading on the high steps', () => {
    for (const step of steps) expect(STEP_SETTINGS[step].words).toBe(step >= 6);
  });
});

describe('colours', () => {
  it('knows a place for every colour and a mix for the mixed colours', () => {
    for (const color of Object.keys(COLORS)) expect(PLACES[color]?.length).toBeGreaterThan(0);
    expect(mixOf('yellow', 'blue')).toBe('green');
    expect(mixOf('red', 'blue')).toBe('purple');
    expect(mixOf('red', 'green')).toBeNull();
  });

  it('names every colour, place and thing in both languages', () => {
    const ids = [
      ...Object.keys(COLORS).map((c) => `chameleon.color.${c}`),
      ...Object.values(PLACES).flat().map((p) => `chameleon.place.${p}`),
      ...THINGS.map((thing) => `chameleon.thing.${thing}`),
    ];
    for (const key of ids) {
      expect(de[key], key).toBeTruthy();
      expect(sv[key], key).toBeTruthy();
    }
  });
});

describe('camouflage tasks', () => {
  it.each(steps)('step %i: offers the right colour among distinct choices', (step) => {
    for (const seed of SEEDS) {
      const task = createCamouflageTask(step, seeded(seed));
      const settings = STEP_SETTINGS[step];
      expect(new Set(task.options).size).toBe(task.options.length);
      expect(task.options).toHaveLength(settings.choices);
      for (const color of task.options) expect(settings.colors).toContain(color);
      expect(PLACES[task.color]).toContain(task.place);
      if (task.mix) {
        expect(task.answer).toBe([...MIXES[task.color]].sort().join('+'));
        for (const part of MIXES[task.color]) expect(task.options).toContain(part);
        expect(task.options).not.toContain(task.color);
      } else {
        expect(task.options).toContain(task.answer);
        expect(task.answer).toBe(task.color);
      }
    }
  });

  it('mixes only from step 4 on, and on those steps sometimes', () => {
    for (const step of [1, 2, 3]) expect(SEEDS.some((s) => createCamouflageTask(step, seeded(s)).mix)).toBe(false);
    for (const step of [4, 6, 8]) expect(SEEDS.some((s) => createCamouflageTask(step, seeded(s)).mix)).toBe(true);
  });
});

describe('find tasks', () => {
  it.each(steps)('step %i: hides the targets among other colours', (step) => {
    const settings = STEP_SETTINGS[step];
    for (const seed of SEEDS) {
      const task = createFindTask(step, seeded(seed));
      expect(task.items).toHaveLength(settings.findItems);
      const targets = task.items.filter((item) => task.colors.includes(item.color));
      expect(targets.length).toBeGreaterThanOrEqual(2);
      for (const color of task.colors) expect(task.items.some((item) => item.color === color)).toBe(true);
      expect(targets.length).toBeLessThan(task.items.length);
      for (const item of task.items) {
        expect(THINGS).toContain(item.thing);
        expect(settings.colors).toContain(item.color);
        if (!settings.shades) expect(item.shade).toBe(0);
      }
    }
  });

  it('looks for two colours only on the high steps', () => {
    for (const step of [1, 2, 3, 4]) expect(SEEDS.every((s) => createFindTask(step, seeded(s)).colors.length === 1)).toBe(true);
    for (const step of [7, 8]) expect(SEEDS.every((s) => createFindTask(step, seeded(s)).colors.length === 2)).toBe(true);
  });
});

describe('paint tasks', () => {
  it.each(steps)('step %i: asks for areas of the picture in colours of the palette', (step) => {
    const settings = STEP_SETTINGS[step];
    for (const seed of SEEDS) {
      const task = createPaintTask(step, seeded(seed));
      expect(task.areas).toHaveLength(settings.paintAreas);
      expect(new Set(task.areas).size).toBe(task.areas.length);
      expect(task.palette).toHaveLength(settings.palette);
      expect(new Set(task.palette).size).toBe(task.palette.length);
      for (const goal of task.goals) {
        expect(task.areas).toContain(goal.thing);
        expect(task.palette).toContain(goal.color);
      }
      expect(task.goals).toHaveLength(task.promptKey === 'chameleon.task.paintTwo' ? 2 : 1);
    }
  });

  it('gives two instructions at once only from step 5 on', () => {
    for (const step of [1, 2, 3, 4]) expect(SEEDS.every((s) => createPaintTask(step, seeded(s)).goals.length === 1)).toBe(true);
    for (const step of [7, 8]) expect(SEEDS.every((s) => createPaintTask(step, seeded(s)).goals.length === 2)).toBe(true);
  });
});

describe('variants', () => {
  it('picks every variant now and then', () => {
    const picked = new Set(SEEDS.map((s) => pickVariant(1, seeded(s))));
    expect([...picked].sort()).toEqual([...VARIANTS].sort());
  });

  it('creates a task of the chosen variant', () => {
    for (const variant of VARIANTS) expect(createTask(variant, 3, seeded(1)).variant).toBe(variant);
    expect(() => createTask('juggle', 1)).toThrow();
  });
});

describe('taskCountFor', () => {
  it('keeps finding rounds short for older children', () => {
    expect(taskCountFor('find', 10)).toBe(8);
    expect(taskCountFor('find', 4)).toBe(5);
    expect(taskCountFor('paint', 10)).toBe(15);
  });
});
