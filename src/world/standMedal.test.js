import { describe, expect, it } from 'vitest';
import { createStore } from '../storage/store.js';
import { MEDAL_SIZE, medalNail, medalStands } from './standMedal.js';

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
}

const ANIMALS = ['fox', 'owl', 'octopus', 'rooster'];

function storeWith(stars, avatar = 'cat') {
  const storage = memoryStorage();
  const profile = { id: 'p1', name: 'Lina', birthYear: 2020, avatar, language: 'de', steps: {}, stars, wornMedals: {}, courses: {}, lastPlayed: {} };
  storage.setItem('animal-park/v1', JSON.stringify({ profiles: [profile] }));
  return createStore(storage);
}

describe('stand medals', () => {
  it('hangs a medal at the stands where the current avatar has five stars', () => {
    const store = storeWith({ cat: { fox: 5, owl: 7, octopus: 4 }, fox: { rooster: 5 } });
    const medals = medalStands(ANIMALS, (animal) => store.hasMedal('p1', animal));
    expect([...medals].sort()).toEqual(['fox', 'owl']);
  });

  it('shows the other avatar\'s medals after a switch, and none for a fresh one', () => {
    const store = storeWith({ cat: { fox: 5 }, fox: { rooster: 5 } });
    store.setAvatar('p1', 'fox');
    expect([...medalStands(ANIMALS, (animal) => store.hasMedal('p1', animal))]).toEqual(['rooster']);
    store.setAvatar('p1', 'girl');
    expect(medalStands(ANIMALS, (animal) => store.hasMedal('p1', animal)).size).toBe(0);
  });

  it('hangs the medal from the sign, or from the rooster\'s clock, above the awning', () => {
    for (const id of ['fox', 'rooster']) {
      const [x, y, z] = medalNail(id);
      expect(Math.abs(x)).toBeLessThan(0.9);
      // The disc stays above the awning, which is at about y 2.92 under the sign's front.
      const { scale, radius, hang } = MEDAL_SIZE;
      expect(y - (hang + radius) * scale).toBeGreaterThan(2.92);
      expect(z).toBeGreaterThan(-0.58);
    }
    expect(medalNail('rooster')).not.toEqual(medalNail('fox'));
  });
});
