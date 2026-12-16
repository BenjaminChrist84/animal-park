import { describe, expect, it } from 'vitest';
import { createStore, MEDAL_STARS } from './store.js';

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
}

const inYear = (year) => () => new Date(`${year}-06-01`);

describe('profiles', () => {
  it('stores the age as a birth year so the age grows each year', () => {
    const storage = memoryStorage();
    const profile = createStore(storage, inYear(2026)).createProfile({ name: 'Lina', age: 6, avatar: 'cat', language: 'de' });

    expect(profile.birthYear).toBe(2020);
    const nextYear = createStore(storage, inYear(2027));
    expect(nextYear.ageOf(nextYear.getProfile(profile.id))).toBe(7);
  });

  it('keeps profiles between visits in the same browser', () => {
    const storage = memoryStorage();
    createStore(storage).createProfile({ name: ' Ella ', age: 8, avatar: 'girl', language: 'sv' });

    const [profile] = createStore(storage).listProfiles();
    expect(profile).toMatchObject({ name: 'Ella', avatar: 'girl', language: 'sv' });
  });

  it('remembers a language change per profile', () => {
    const storage = memoryStorage();
    const store = createStore(storage);
    const a = store.createProfile({ name: 'A', age: 5, avatar: 'boy', language: 'de' });
    const b = store.createProfile({ name: 'B', age: 9, avatar: 'fox', language: 'de' });

    store.updateProfile(b.id, { language: 'sv' });

    const reloaded = createStore(storage);
    expect(reloaded.getProfile(a.id).language).toBe('de');
    expect(reloaded.getProfile(b.id).language).toBe('sv');
  });

  it('deletes only the chosen profile', () => {
    const store = createStore(memoryStorage());
    const a = store.createProfile({ name: 'A', age: 5, avatar: 'boy', language: 'de' });
    const b = store.createProfile({ name: 'B', age: 9, avatar: 'fox', language: 'de' });

    store.deleteProfile(a.id);

    expect(store.listProfiles().map((p) => p.id)).toEqual([b.id]);
  });

  it('starts fresh when the saved data is unreadable', () => {
    const storage = memoryStorage();
    storage.setItem('animal-park/v1', '{not json');
    expect(createStore(storage).listProfiles()).toEqual([]);
  });
});

// docs/adr/0002-progress-per-avatar-step-per-profile.md
describe('progress', () => {
  it('counts stars per avatar, so a new avatar starts at zero', () => {
    const store = createStore(memoryStorage());
    const { id } = store.createProfile({ name: 'Lina', age: 6, avatar: 'cat', language: 'de' });
    store.addStar(id, 'fox');
    store.addStar(id, 'fox');

    store.updateProfile(id, { avatar: 'girl' });
    expect(store.getStars(id, 'fox')).toBe(0);

    store.updateProfile(id, { avatar: 'cat' });
    expect(store.getStars(id, 'fox')).toBe(2);
  });

  it('keeps the difficulty step when the avatar changes', () => {
    const store = createStore(memoryStorage());
    const { id } = store.createProfile({ name: 'Lina', age: 6, avatar: 'cat', language: 'de' });
    store.setStep(id, 'fox', 4);

    store.updateProfile(id, { avatar: 'girl' });

    expect(store.getStep(id, 'fox')).toBe(4);
  });

  it('lets each avatar wear its own medal', () => {
    const store = createStore(memoryStorage());
    const { id } = store.createProfile({ name: 'Lina', age: 6, avatar: 'cat', language: 'de' });
    store.setWornMedal(id, 'fox');

    store.updateProfile(id, { avatar: 'girl' });
    expect(store.getWornMedal(id)).toBe(null);

    store.updateProfile(id, { avatar: 'cat' });
    expect(store.getWornMedal(id)).toBe('fox');
  });

  it(`awards the medal at ${MEDAL_STARS} stars`, () => {
    const store = createStore(memoryStorage());
    const { id } = store.createProfile({ name: 'Lina', age: 6, avatar: 'cat', language: 'de' });
    for (let i = 1; i < MEDAL_STARS; i++) store.addStar(id, 'owl');
    expect(store.hasMedal(id, 'owl')).toBe(false);

    store.addStar(id, 'owl');
    expect(store.hasMedal(id, 'owl')).toBe(true);
  });
});
