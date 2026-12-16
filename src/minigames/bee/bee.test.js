import { describe, expect, it } from 'vitest';
import { MAX_STEP, MIN_STEP, STEP_SETTINGS, VARIANTS, pickVariant, settingsFor, startStepForAge } from './steps.js';
import { CORNERS, SHAPES } from './shapes.js';
import { OBJECTS, cornersTask, objectTask, sortTask, withCornersTask } from './honeycomb.js';
import { createPatternTask, parseItem, patternItems } from './patterns.js';
import { PICTURES, createBuildTask } from './pictures.js';
import { createBeeTask, createPlacement } from './tasks.js';
import de from '../../i18n/de.json';
import sv from '../../i18n/sv.json';
import { taskCountFor } from './beeGame.js';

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
const many = (fn, times = 200) => Array.from({ length: times }, (_, i) => fn(seeded(i + 1)));

describe('steps', () => {
  it('starts 4-year-olds on step 1 and grows with the age', () => {
    expect(startStepForAge(4)).toBe(1);
    expect(startStepForAge(3)).toBe(1);
    expect(startStepForAge(10)).toBe(7);
    expect(startStepForAge(12)).toBe(7);
    for (let age = 4; age < 10; age++) expect(startStepForAge(age + 1)).toBeGreaterThanOrEqual(startStepForAge(age));
  });

  it('has settings for every step and clamps outside steps', () => {
    for (const step of steps) expect(STEP_SETTINGS[step]).toBeDefined();
    expect(settingsFor(0)).toBe(STEP_SETTINGS[MIN_STEP]);
    expect(settingsFor(99)).toBe(STEP_SETTINGS[MAX_STEP]);
  });

  it('starts with circle, triangle and square only', () => {
    expect(STEP_SETTINGS[1].shapes).toEqual(['circle', 'triangle', 'square']);
    expect(STEP_SETTINGS[MAX_STEP].shapes.sort()).toEqual([...SHAPES].sort());
  });

  it('never picks the same variant twice in a row', () => {
    for (const random of many((r) => r, 50)) {
      const first = pickVariant(null, random);
      expect(VARIANTS).toContain(first);
      expect(pickVariant(first, random)).not.toBe(first);
    }
  });
});

describe('honeycomb', () => {
  it.each(steps)('step %i: a sort board has one fitting piece per hole', (step) => {
    const settings = STEP_SETTINGS[step];
    for (const task of many((r) => sortTask(settings, r), 50)) {
      expect(task.slots).toHaveLength(settings.honeycomb.holes);
      expect(task.pieces).toHaveLength(task.slots.length);
      for (const slot of task.slots) expect(settings.shapes).toContain(slot.shape);
      const placement = createPlacement(task);
      // Lay every piece into the first empty hole it fits.
      for (const piece of task.pieces) {
        const index = placement.emptySlots().find((i) => placement.place(piece.id, i) === 'placed');
        expect(index).toBeDefined();
      }
      expect(placement.done).toBe(true);
    }
  });

  it('turns no holes on the low steps and has small holes from step 5', () => {
    const low = many((r) => sortTask(STEP_SETTINGS[2], r), 30);
    expect(low.every((task) => task.slots.every((slot) => slot.r === 0 && slot.size === 'big'))).toBe(true);
    const high = sortTask(STEP_SETTINGS[7], seeded(3));
    expect(high.slots.filter((slot) => slot.size === 'small')).toHaveLength(2);
    expect(high.promptKey).toBe('bee.task.sortSizes');
  });

  it('only asks sort tasks on steps 1 and 2', () => {
    for (const step of [1, 2]) {
      for (const task of many((r) => createBeeTask('honeycomb', step, r), 30)) expect(task.kind).toBe('sort');
    }
    const kinds = new Set(many((r) => createBeeTask('honeycomb', 8, r)).map((task) => task.promptKey));
    expect(kinds).toEqual(new Set(['bee.task.sortSizes', 'bee.task.object', 'bee.task.corners', 'bee.task.withCorners']));
  });

  it.each([3, 5, 8])('step %i: everyday objects have their shape among the options', (step) => {
    const settings = STEP_SETTINGS[step];
    for (const task of many((r) => objectTask(settings, r))) {
      expect(task.options).toContain(task.answer);
      expect(new Set(task.options).size).toBe(settings.honeycomb.options);
      expect(OBJECTS.find((o) => o.id === task.params.object).shape).toBe(task.answer);
      if (task.answer === 'circle') expect(task.options).not.toContain('oval');
    }
  });

  it('counts corners right and offers one shape with the asked number', () => {
    const settings = STEP_SETTINGS[8];
    for (const task of many((r) => cornersTask(settings, r))) {
      expect(task.answer).toBe(CORNERS[task.params.shape]);
      expect(task.options).toContain(task.answer);
      expect(task.options).toEqual([...task.options].sort((a, b) => a - b));
    }
    for (const task of many((r) => withCornersTask(settings, r))) {
      const matching = task.options.filter((shape) => CORNERS[shape] === task.params.count);
      expect(matching).toEqual([task.answer]);
      expect(task.params.count).toBeGreaterThan(0);
    }
  });
});

describe('patterns', () => {
  it.each(steps)('step %i: the hidden item follows the pattern and is the only right option', (step) => {
    const settings = STEP_SETTINGS[step];
    for (const task of many((r) => createPatternTask(settings, r))) {
      const { row, gap } = task.display;
      // Find the period from the visible items and check the hidden one against it.
      const consistent = (p) => row.every((key, i) => i === gap || row.every((other, j) => j === gap || (j - i) % p !== 0 || other === key));
      const period = [1, 2, 3, 4, 5].find(consistent);
      expect(period).toBeDefined();
      const twin = row.find((key, i) => i !== gap && Math.abs(i - gap) % period === 0);
      expect(twin).toBe(task.answer);
      expect(task.options).toContain(task.answer);
      expect(new Set(task.options).size).toBe(task.options.length);
      expect(task.options.length).toBe(settings.pattern.options);
    }
  });

  it('asks for the next item on low steps and may hide one in the middle later', () => {
    expect(many((r) => createPatternTask(STEP_SETTINGS[2], r)).every((task) => task.promptKey === 'bee.task.patternNext')).toBe(true);
    expect(many((r) => createPatternTask(STEP_SETTINGS[6], r)).some((task) => task.promptKey === 'bee.task.patternGap')).toBe(true);
  });

  it('makes colour matter from step 5 and size from step 6', () => {
    for (const random of many((r) => r, 50)) {
      const items = patternItems(['A', 'B', 'C'], STEP_SETTINGS[6], random);
      expect(new Set(items.map((item) => item.shape)).size).toBeLessThan(3);
    }
    const low = createPatternTask(STEP_SETTINGS[1], seeded(9));
    expect(low.options.map(parseItem).every((item) => item.size === 'big')).toBe(true);
    expect(new Set(low.options.map((key) => parseItem(key).shape)).size).toBe(low.options.length);
  });
});

describe('build', () => {
  it('has pictures for every step', () => {
    for (const step of steps) expect(() => createBuildTask(STEP_SETTINGS[step], seeded(step))).not.toThrow();
  });

  it.each(steps)('step %i: every slot gets a piece and extra pieces fit nowhere', (step) => {
    const settings = STEP_SETTINGS[step];
    for (const task of many((r) => createBuildTask(settings, r), 50)) {
      const [min, max] = settings.build.pieces;
      expect(task.slots.length).toBeGreaterThanOrEqual(min);
      expect(task.slots.length).toBeLessThanOrEqual(max);
      expect(task.pieces).toHaveLength(task.slots.length + settings.build.extras);
      for (const slot of task.slots) expect(settings.shapes).toContain(slot.shape);
      const placement = createPlacement(task);
      for (const piece of task.pieces.filter((p) => p.id.startsWith('p'))) {
        expect(placement.emptySlots().some((i) => placement.place(piece.id, i) === 'placed')).toBe(true);
      }
      expect(placement.done).toBe(true);
      for (const extra of task.pieces.filter((p) => p.id.startsWith('x'))) {
        expect(task.slots.some((slot) => slot.shape === extra.shape)).toBe(false);
      }
    }
  });

  it('keeps all picture parts inside the frame', () => {
    for (const parts of Object.values(PICTURES)) {
      for (const p of parts) {
        expect(p.x).toBeGreaterThan(0);
        expect(p.x).toBeLessThan(100);
        expect(p.y).toBeGreaterThan(0);
        expect(p.y).toBeLessThan(100);
      }
    }
  });
});

describe('placement', () => {
  const task = { slots: [{ shape: 'circle', size: 'big' }, { shape: 'circle', size: 'small' }], pieces: [{ id: 'a', shape: 'circle', size: 'small' }, { id: 'b', shape: 'circle', size: 'big' }] };

  it('refuses a piece of the wrong size and a filled slot', () => {
    const placement = createPlacement(task);
    expect(placement.place('a', 0)).toBe('wrong');
    expect(placement.place('a', 1)).toBe('placed');
    expect(placement.place('b', 1)).toBe('busy');
    expect(placement.place('a', 0)).toBe('busy');
    expect(placement.done).toBe(false);
    expect(placement.place('b', 0)).toBe('placed');
    expect(placement.done).toBe(true);
    expect(placement.freePieces()).toEqual([]);
  });
});

describe('texts', () => {
  it('names every shape, object and picture in both languages', () => {
    const keys = [
      ...SHAPES.map((shape) => `bee.shape.${shape}`),
      ...OBJECTS.map((object) => `bee.object.${object.id}`),
      ...Object.keys(PICTURES).map((picture) => `bee.picture.${picture}`),
    ];
    for (const key of keys) {
      expect(de[key], key).toBeTruthy();
      expect(sv[key], key).toBeTruthy();
    }
  });
});

describe('taskCountFor', () => {
  it('keeps building rounds short for older children', () => {
    expect(taskCountFor('build', 10)).toBe(6);
    expect(taskCountFor('build', 4)).toBe(5);
    expect(taskCountFor('pattern', 10)).toBe(15);
  });
});
