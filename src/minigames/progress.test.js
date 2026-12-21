import { describe, expect, it } from 'vitest';
import { createStore, MEDAL_STARS } from '../storage/store.js';
import { applyRoundResult, encouragementKey } from './progress.js';

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
}

function setup() {
  const store = createStore(memoryStorage());
  const { id } = store.createProfile({ name: 'Lina', age: 6, avatar: 'cat', language: 'de' });
  const play = (completed, extra = {}) =>
    applyRoundResult(store, {
      profileId: id,
      animal: 'fox',
      result: { completed, mistakes: completed ? 0 : 2, total: 10 },
      startStep: 3,
      maxStep: 10,
      ...extra,
    });
  return { store, id, play };
}

describe('applyRoundResult', () => {
  it('keeps the step when the round asks for it (a draw)', () => {
    const { store, id, play } = setup();
    play(true);
    const outcome = applyRoundResult(store, {
      profileId: id, animal: 'fox', result: { completed: false, mistakes: 1, total: 1, keepStep: true }, startStep: 3, maxStep: 10,
    });
    expect(outcome.step).toBe(4);
    expect(outcome.starEarned).toBe(false);
  });

  it('lets the round decide on the star and the step change', () => {
    const { store, id, play } = setup();
    const replay = play(true, { result: { completed: true, mistakes: 3, total: 1, star: false, stepChange: 0 } });
    expect(replay).toMatchObject({ starEarned: false, stars: 0, previousStep: 3, step: 3 });
    const quit = play(false, { result: { completed: false, mistakes: 0, total: 1, stepChange: -1 } });
    expect(quit).toMatchObject({ starEarned: false, step: 2 });
    expect(store.getStars(id, 'fox')).toBe(0);
  });

  it('starts from the start step and goes up with a star after a completed round', () => {
    const { store, id, play } = setup();
    expect(play(true)).toEqual({ starEarned: true, allStarsAlready: false, standOpened: null, stars: 1, medalEarned: false, previousStep: 3, step: 4 });
    expect(store.getStep(id, 'fox')).toBe(4);
  });

  it('goes down without a star after a failed round', () => {
    const { store, id, play } = setup();
    play(true);
    expect(play(false)).toEqual({ starEarned: false, allStarsAlready: false, standOpened: null, stars: 1, medalEarned: false, previousStep: 4, step: 3 });
    expect(store.getStars(id, 'fox')).toBe(1);
  });

  it('keeps the step within the limits', () => {
    const { play } = setup();
    expect(play(true, { startStep: 10 }).step).toBe(10);
    expect(play(false, { startStep: 1, minStep: 1 }).step).toBe(9);

    const other = setup();
    expect(other.play(false, { startStep: 1 }).step).toBe(1);
  });

  it(`earns the medal exactly once, at ${MEDAL_STARS} stars`, () => {
    const { play } = setup();
    const medals = Array.from({ length: MEDAL_STARS + 2 }, () => play(true).medalEarned);
    expect(medals.filter(Boolean)).toHaveLength(1);
    expect(medals[MEDAL_STARS - 1]).toBe(true);
  });

  it('counts stars per avatar but keeps the step', () => {
    const { store, id, play } = setup();
    play(true);
    store.updateProfile(id, { avatar: 'girl' });

    expect(play(true)).toMatchObject({ stars: 1, previousStep: 4, step: 5 });
  });
});

describe('encouragementKey', () => {
  it.each([
    [0, 10, 'result.perfect'],
    [1, 10, 'result.almost'],
    [3, 10, 'result.good'],
    [4, 10, 'result.keepGoing'],
    [2, 5, 'result.keepGoing'],
  ])('%i of %i mistakes gives %s', (mistakes, total, key) => {
    expect(encouragementKey({ completed: mistakes === 0, mistakes, total })).toBe(key);
  });
});

describe('applyRoundResult and "last played"', () => {
  it('remembers when the round with the animal ended', () => {
    const { store, id, play } = setup();
    expect(store.getLastPlayed(id, 'fox')).toBeNull();
    play(false);
    expect(store.getLastPlayed(id, 'fox')).toEqual(expect.any(Number));
  });
});

describe('applyRoundResult in challenge mode', () => {
  it('names the stand that the second star opens', () => {
    const { play } = setup();
    expect(play(true).standOpened).toBeNull();
    expect(play(true).standOpened).toBe('fox');
    expect(play(false).standOpened).toBeNull();
    expect(play(true).standOpened).toBeNull();
    expect(play(true).standOpened).toBe('owl');
  });

  it('opens nothing new when challenge mode is off', () => {
    const { store, id, play } = setup();
    store.setChallengeMode(id, false);
    play(true);
    expect(play(true).standOpened).toBeNull();
  });
});

describe('applyRoundResult with all five stars', () => {
  it('earns the medal at the fifth star and praise instead of a star after it', () => {
    const { store, id, play } = setup();
    for (let i = 0; i < MEDAL_STARS - 1; i++) play(true);
    const fifth = play(true);
    expect(fifth).toMatchObject({ starEarned: true, medalEarned: true, allStarsAlready: false, stars: MEDAL_STARS });

    const sixth = play(true);
    expect(sixth).toMatchObject({ starEarned: false, medalEarned: false, allStarsAlready: true, stars: MEDAL_STARS });
    expect(store.getStars(id, 'fox')).toBe(MEDAL_STARS);
  });

  it('gives no praise for a round that is not completed', () => {
    const { play } = setup();
    for (let i = 0; i < MEDAL_STARS; i++) play(true);
    expect(play(false)).toMatchObject({ starEarned: false, allStarsAlready: false });
  });
});
