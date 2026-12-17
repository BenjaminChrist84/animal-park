import { describe, expect, it } from 'vitest';
import { createStore, MEDAL_STARS } from '../storage/store.js';
import { buildOverview, changeStep, clampStep } from './overview.js';

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
}

const games = {
  fox: { maxStep: 10, startStepForAge: (age) => age - 3 },
  owl: { maxStep: 8, startStepForAge: () => 2 },
  rooster: null,
};

function setup() {
  const store = createStore(memoryStorage(), () => new Date('2026-12-17T12:00:00'));
  const profile = store.createProfile({ name: 'Lina', age: 6, avatar: 'cat', language: 'de' });
  return { store, profile };
}

describe('clampStep', () => {
  it('keeps the step within 1 and the highest step', () => {
    expect(clampStep(0, 8)).toBe(1);
    expect(clampStep(9, 8)).toBe(8);
    expect(clampStep(4, 8)).toBe(4);
  });
});

describe('buildOverview', () => {
  it('shows the starting step for the age for an animal never played', () => {
    const { store, profile } = setup();
    const { animals, lastPlayed } = buildOverview(store, profile, games);

    expect(animals.map((row) => row.animal)).toEqual(['fox', 'owl']);
    expect(animals[0]).toEqual({ animal: 'fox', stars: 0, medal: false, step: 3, maxStep: 10, isStartStep: true, lastPlayed: null });
    expect(lastPlayed).toBeNull();
  });

  it('shows stored steps, stars, medals and when an animal was last played', () => {
    const { store, profile } = setup();
    store.setStep(profile.id, 'owl', 5);
    for (let i = 0; i < MEDAL_STARS; i += 1) store.addStar(profile.id, 'owl');
    store.markPlayed(profile.id, 'owl');

    const owl = buildOverview(store, profile, games).animals[1];
    expect(owl).toMatchObject({ step: 5, maxStep: 8, isStartStep: false, stars: MEDAL_STARS, medal: true });
    expect(owl.lastPlayed).toBe(new Date('2026-12-17T12:00:00').getTime());
    expect(buildOverview(store, profile, games).lastPlayed).toBe(owl.lastPlayed);
  });
});

describe('changeStep', () => {
  it('stores the changed step, also for an animal still at its starting step', () => {
    const { store, profile } = setup();
    const [fox] = buildOverview(store, profile, games).animals;

    expect(changeStep(store, profile.id, fox, +1)).toBe(4);
    expect(store.getStep(profile.id, 'fox')).toBe(4);
    expect(buildOverview(store, profile, games).animals[0].isStartStep).toBe(false);
  });

  it('does not go below 1 or above the highest step', () => {
    const { store, profile } = setup();
    expect(changeStep(store, profile.id, { animal: 'owl', step: 1, maxStep: 8 }, -1)).toBe(1);
    expect(changeStep(store, profile.id, { animal: 'owl', step: 8, maxStep: 8 }, +1)).toBe(8);
    expect(store.getStep(profile.id, 'owl')).toBeUndefined();
  });
});
