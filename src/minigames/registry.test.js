import { describe, expect, it } from 'vitest';
import { MINI_GAMES, loadMiniGame } from './registry.js';
import { STAND_LAYOUT } from '../world/parkLayout.js';

describe('mini-game registry', () => {
  it('has a mini-game for every stand on the island', () => {
    expect(Object.keys(MINI_GAMES).sort()).toEqual(STAND_LAYOUT.map((stand) => stand.id).sort());
  });

  it.each(Object.keys(MINI_GAMES))('loads the %s game with what main.js needs', async (animal) => {
    const game = await loadMiniGame(animal);
    expect(typeof game.start).toBe('function');
    expect(typeof game.startStepForAge).toBe('function');
    expect(Number.isInteger(game.maxStep)).toBe(true);
    for (let age = 4; age <= 10; age++) {
      const step = game.startStepForAge(age);
      expect(step).toBeGreaterThanOrEqual(1);
      expect(step).toBeLessThanOrEqual(game.maxStep);
    }
  });

  it('gives null for an animal without a game, and the same promise on every call', async () => {
    expect(await loadMiniGame('unicorn')).toBeNull();
    expect(loadMiniGame('fox')).toBe(loadMiniGame('fox'));
  });
});
