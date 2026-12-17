import { describe, expect, it } from 'vitest';
import { MAX_STEP, MIN_STEP, frogCount, startStepForAge, stepChange, targetLength, toneGapMs } from './steps.js';
import { createTune, createTuneRound } from './tune.js';
import { frogFrequencies, frogNotes } from './notes.js';
import { applyRoundResult } from '../progress.js';

const STEPS = Array.from({ length: MAX_STEP - MIN_STEP + 1 }, (_, i) => i + MIN_STEP);

// A seeded random generator, so the tunes in the tests are always the same.
function seeded(seed = 1) {
  let a = seed;
  return () => {
    a = (a * 16807) % 2147483647;
    return a / 2147483647;
  };
}

// Taps the whole part the big frog plays now, without mistakes; returns the last outcome.
function repeatPlayed(round) {
  let outcome;
  for (const frog of round.played) outcome = round.tap(frog);
  return outcome;
}

function memoryStore() {
  const steps = new Map();
  const stars = new Map();
  return {
    getStep: (p, a) => steps.get(`${p}/${a}`),
    setStep: (p, a, s) => steps.set(`${p}/${a}`, s),
    getStars: (p, a) => stars.get(`${p}/${a}`) ?? 0,
    addStar: (p, a) => {
      stars.set(`${p}/${a}`, (stars.get(`${p}/${a}`) ?? 0) + 1);
      return stars.get(`${p}/${a}`);
    },
  };
}

describe('frog difficulty steps', () => {
  it('grows the target length by two tones per step, from 3 to 17', () => {
    expect(STEPS.map(targetLength)).toEqual([3, 5, 7, 9, 11, 13, 15, 17]);
  });

  it('starts 4-year-olds on step 2 and adds one step per year up to step 8', () => {
    expect([4, 5, 6, 7, 8, 9, 10].map(startStepForAge)).toEqual([2, 3, 4, 5, 6, 7, 8]);
    expect(startStepForAge(3)).toBe(2);
    expect(startStepForAge(12)).toBe(8);
  });

  it('never starts on step 1: that is reached only by stepping down', () => {
    for (let age = 0; age <= 15; age++) expect(startStepForAge(age)).toBeGreaterThan(1);
  });

  it('uses few frogs on small steps and more later, each with its own tone', () => {
    expect(STEPS.map(frogCount)).toEqual([3, 3, 4, 4, 5, 5, 6, 6]);
    for (const step of STEPS) {
      const frequencies = frogFrequencies(frogCount(step));
      expect(frequencies).toHaveLength(frogCount(step));
      // From low (left) to high (right), all different.
      for (let i = 1; i < frequencies.length; i++) expect(frequencies[i]).toBeGreaterThan(frequencies[i - 1]);
    }
    expect(frogNotes(3)).toEqual(['C5', 'E5', 'G5']);
    expect(frogFrequencies(6)[0]).toBeCloseTo(523.25, 1);
  });

  it('plays calmly on small steps and a bit quicker later', () => {
    for (let i = 1; i < STEPS.length; i++) expect(toneGapMs(STEPS[i])).toBeLessThan(toneGapMs(STEPS[i - 1]));
    expect(toneGapMs(MAX_STEP)).toBeGreaterThanOrEqual(500);
  });

  it('goes up with at most one mistake, stays with more, and goes down when stopped', () => {
    expect(stepChange({ completed: true, mistakes: 0 })).toBe(1);
    expect(stepChange({ completed: true, mistakes: 1 })).toBe(1);
    expect(stepChange({ completed: true, mistakes: 2 })).toBe(0);
    expect(stepChange({ completed: true, mistakes: 7 })).toBe(0);
    expect(stepChange({ completed: false, mistakes: 0 })).toBe(-1);
  });
});

describe('frog tune', () => {
  it('uses only the frogs there are and never the same frog twice in a row', () => {
    const random = seeded(7);
    for (const frogs of [3, 4, 5, 6]) {
      const tune = createTune(200, frogs, random);
      expect(tune).toHaveLength(200);
      for (let i = 0; i < tune.length; i++) {
        expect(tune[i]).toBeGreaterThanOrEqual(0);
        expect(tune[i]).toBeLessThan(frogs);
        if (i > 0) expect(tune[i]).not.toBe(tune[i - 1]);
      }
      // Every frog gets to sing.
      expect(new Set(tune).size).toBe(frogs);
    }
  });

  it('grows by one tone after each right repeat until the target length', () => {
    const round = createTuneRound({ targetLength: 5, frogs: 4, random: seeded(3) });
    const tune = round.tune;
    expect(tune).toHaveLength(5);
    expect(round.played).toEqual(tune.slice(0, 1));
    for (let length = 1; length < 5; length++) {
      expect(round.length).toBe(length);
      expect(repeatPlayed(round)).toBe('grown');
      // The tune keeps its beginning and adds one tone at the end.
      expect(round.played).toEqual(tune.slice(0, length + 1));
    }
    expect(round.completed).toBe(false);
    expect(repeatPlayed(round)).toBe('done');
    expect(round.completed).toBe(true);
    expect(round.result()).toMatchObject({ completed: true, mistakes: 0, total: 5, stepChange: 1, messageKey: 'frog.result.perfect' });
  });

  it('says "right" for each correct tone before the end of the part', () => {
    const round = createTuneRound({ targetLength: 3, frogs: 3, random: seeded(5) });
    repeatPlayed(round);
    repeatPlayed(round);
    expect(round.tap(round.tune[0])).toBe('right');
    expect(round.position).toBe(1);
    expect(round.tap(round.tune[1])).toBe('right');
    expect(round.tap(round.tune[2])).toBe('done');
  });

  it('counts a wrong tone as one mistake and lets the child try the same tones again', () => {
    const round = createTuneRound({ targetLength: 3, frogs: 3, random: seeded(11) });
    repeatPlayed(round); // now two tones
    const [first, second] = round.played;
    expect(round.started).toBe(true);
    expect(round.tap(first)).toBe('right');
    const wrong = [0, 1, 2].find((frog) => frog !== second);
    expect(round.tap(wrong)).toBe('wrong');
    expect(round.mistakes).toBe(1);
    // No game over: the same part again, from its beginning.
    expect(round.length).toBe(2);
    expect(round.position).toBe(0);
    expect(round.played).toEqual([first, second]);
    expect(repeatPlayed(round)).toBe('grown');
    expect(repeatPlayed(round)).toBe('done');
    // A completed round earns a star whatever the mistakes; one mistake still goes up.
    expect(round.result()).toMatchObject({ completed: true, mistakes: 1, stepChange: 1, messageKey: 'frog.result.done' });
  });

  it('keeps the step after a completed round with more than one mistake', () => {
    const round = createTuneRound({ targetLength: 3, frogs: 3, random: seeded(2) });
    const wrong = (round.tune[0] + 1) % 3;
    round.tap(wrong);
    round.tap(wrong);
    while (!round.completed) repeatPlayed(round);
    expect(round.result()).toMatchObject({ completed: true, mistakes: 2, stepChange: 0 });
  });

  it('starts the part again without a mistake when the child wants to listen again', () => {
    const round = createTuneRound({ targetLength: 3, frogs: 3, random: seeded(9) });
    repeatPlayed(round);
    round.tap(round.tune[0]);
    round.listenAgain();
    expect(round.position).toBe(0);
    expect(round.mistakes).toBe(0);
    expect(repeatPlayed(round)).toBe('grown');
  });

  it('has not started before the first tap', () => {
    const round = createTuneRound({ targetLength: 3, frogs: 3 });
    expect(round.started).toBe(false);
    expect(round.result()).toMatchObject({ completed: false, stepChange: -1 });
  });

  it('gives a star for a completed round and moves the step by the frog rule', () => {
    const store = memoryStore();
    const startStep = startStepForAge(6);
    const round = createTuneRound({ targetLength: targetLength(startStep), frogs: frogCount(startStep), random: seeded(4) });
    while (!round.completed) repeatPlayed(round);
    const outcome = applyRoundResult(store, { profileId: 'p', animal: 'frog', result: round.result(), startStep, maxStep: MAX_STEP });
    expect(outcome).toMatchObject({ starEarned: true, stars: 1, previousStep: 4, step: 5 });
  });
});
