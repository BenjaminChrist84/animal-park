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

  it('keeps course records per avatar: done once, best carrots only grow', () => {
    const storage = memoryStorage();
    const store = createStore(storage);
    const { id } = store.createProfile({ name: 'Lina', age: 6, avatar: 'cat', language: 'de' });

    expect(store.saveCourse(id, 'rabbit', 1, { done: true, carrots: 7 })).toEqual({ firstDone: true, newBest: true });
    expect(store.saveCourse(id, 'rabbit', 1, { done: true, carrots: 5 })).toEqual({ firstDone: false, newBest: false });
    expect(store.saveCourse(id, 'rabbit', 2, { done: false, carrots: 3 })).toEqual({ firstDone: false, newBest: true });
    expect(createStore(storage).getCourses(id, 'rabbit')).toEqual({
      1: { done: true, bestCarrots: 7 },
      2: { done: false, bestCarrots: 3 },
    });

    store.updateProfile(id, { avatar: 'girl' });
    expect(store.getCourses(id, 'rabbit')).toEqual({});
    store.updateProfile(id, { avatar: 'cat' });
    expect(store.getCourses(id, 'rabbit')[1].done).toBe(true);
  });

  it('reads course records of profiles saved before courses existed', () => {
    const storage = memoryStorage();
    storage.setItem('animal-park/v1', JSON.stringify({ profiles: [{ id: 'a', name: 'A', birthYear: 2019, avatar: 'boy', language: 'de', steps: {}, stars: {}, wornMedals: {} }] }));
    const store = createStore(storage);
    expect(store.getCourses('a', 'rabbit')).toEqual({});
    store.saveCourse('a', 'rabbit', 1, { done: true, carrots: 2 });
    expect(store.getCourses('a', 'rabbit')).toEqual({ 1: { done: true, bestCarrots: 2 } });
  });
});

describe('last played', () => {
  it('remembers when each animal was last played and the latest of all', () => {
    const storage = memoryStorage();
    let time = new Date('2026-12-01T10:00:00');
    const store = createStore(storage, () => time);
    const { id } = store.createProfile({ name: 'Lina', age: 6, avatar: 'cat', language: 'de' });

    expect(store.getLastPlayed(id)).toBeNull();
    store.markPlayed(id, 'fox');
    time = new Date('2026-12-03T09:00:00');
    store.markPlayed(id, 'owl');

    const reloaded = createStore(storage);
    expect(reloaded.getLastPlayed(id, 'fox')).toBe(new Date('2026-12-01T10:00:00').getTime());
    expect(reloaded.getLastPlayed(id, 'bear')).toBeNull();
    expect(reloaded.getLastPlayed(id)).toBe(new Date('2026-12-03T09:00:00').getTime());
  });

  it('reads profiles saved before "last played" existed as never played', () => {
    const storage = memoryStorage();
    storage.setItem('animal-park/v1', JSON.stringify({ profiles: [{ id: 'a', name: 'A', birthYear: 2019, avatar: 'boy', language: 'de', steps: { fox: 4 }, stars: {}, wornMedals: {} }] }));
    const store = createStore(storage);
    expect(store.getLastPlayed('a')).toBeNull();
    expect(store.getLastPlayed('a', 'fox')).toBeNull();
    store.markPlayed('a', 'fox');
    expect(store.getLastPlayed('a', 'fox')).toEqual(expect.any(Number));
  });
});

describe('challenge mode', () => {
  it('is on for new profiles and can be switched per profile', () => {
    const storage = memoryStorage();
    const store = createStore(storage);
    const lina = store.createProfile({ name: 'Lina', age: 6, avatar: 'cat', language: 'de' });
    const ella = store.createProfile({ name: 'Ella', age: 8, avatar: 'girl', language: 'sv' });
    expect(store.isChallengeMode(lina.id)).toBe(true);

    store.setChallengeMode(lina.id, false);
    const again = createStore(storage);
    expect(again.isChallengeMode(lina.id)).toBe(false);
    expect(again.isChallengeMode(ella.id)).toBe(true);
  });

  it('is on for profiles stored before the setting existed', () => {
    const storage = memoryStorage();
    const old = { id: 'old', name: 'Mo', birthYear: 2019, avatar: 'boy', language: 'de', steps: {}, stars: { boy: { fox: 3 } } };
    storage.setItem('animal-park/v1', JSON.stringify({ profiles: [old] }));
    const store = createStore(storage);
    expect(store.isChallengeMode('old')).toBe(true);
    expect(store.getTotalStars('old')).toBe(3);
  });

  it('counts the stars of all avatars and animals together', () => {
    const store = createStore(memoryStorage());
    const { id } = store.createProfile({ name: 'Lina', age: 6, avatar: 'cat', language: 'de' });
    expect(store.getTotalStars(id)).toBe(0);
    store.addStar(id, 'fox');
    store.addStar(id, 'bee');
    store.updateProfile(id, { avatar: 'girl' });
    store.addStar(id, 'fox');
    expect(store.getStars(id, 'fox')).toBe(1);
    expect(store.getTotalStars(id)).toBe(3);
  });
});

describe('switching the avatar', () => {
  function setup() {
    const storage = memoryStorage();
    const store = createStore(storage);
    const { id } = store.createProfile({ name: 'Lina', age: 6, avatar: 'cat', language: 'de' });
    return { storage, store, id };
  }

  it('starts the new avatar at 0 stars and brings the old ones back on return', () => {
    const { storage, store, id } = setup();
    for (let i = 0; i < MEDAL_STARS; i += 1) store.addStar(id, 'fox');
    store.addStar(id, 'owl');
    store.setWornMedal(id, 'fox');
    store.setStep(id, 'fox', 4);

    store.setAvatar(id, 'girl');
    expect(store.getProfile(id).avatar).toBe('girl');
    expect(store.getStars(id, 'fox')).toBe(0);
    expect(store.getWornMedal(id)).toBeNull();
    // The difficulty step belongs to the profile, and all avatars' stars still count.
    expect(store.getStep(id, 'fox')).toBe(4);
    expect(store.getTotalStars(id)).toBe(MEDAL_STARS + 1);

    const reloaded = createStore(storage);
    reloaded.setAvatar(id, 'cat');
    expect(reloaded.getStars(id, 'fox')).toBe(MEDAL_STARS);
    expect(reloaded.getWornMedal(id)).toBe('fox');
  });

  it('counts the stars and medals of each avatar over all animals', () => {
    const { store, id } = setup();
    for (let i = 0; i < MEDAL_STARS; i += 1) store.addStar(id, 'fox');
    store.addStar(id, 'owl');
    store.addStar(id, 'owl');

    expect(store.getAvatarProgress(id, 'cat')).toEqual({ stars: MEDAL_STARS + 2, medals: 1 });
    expect(store.getAvatarProgress(id, 'fox')).toEqual({ stars: 0, medals: 0 });
  });

  it('reads profiles stored without stars as 0', () => {
    const storage = memoryStorage();
    storage.setItem('animal-park/v1', JSON.stringify({ profiles: [{ id: 'a', name: 'A', birthYear: 2019, avatar: 'boy', language: 'de', steps: {} }] }));
    const store = createStore(storage);

    expect(store.getAvatarProgress('a', 'boy')).toEqual({ stars: 0, medals: 0 });
    store.setAvatar('a', 'fox');
    expect(store.getProfile('a').avatar).toBe('fox');
  });

  it('refuses an unknown avatar', () => {
    const { store, id } = setup();
    expect(() => store.setAvatar(id, 'dragon')).toThrow();
    expect(store.getProfile(id).avatar).toBe('cat');
  });
});

describe('at most five stars per animal and avatar', () => {
  const STORE_KEY = 'animal-park/v1';

  it('stores no star beyond the fifth', () => {
    const store = createStore(memoryStorage());
    const { id } = store.createProfile({ name: 'Lina', age: 6, avatar: 'cat', language: 'de' });
    for (let i = 0; i < 8; i++) store.addStar(id, 'fox');
    expect(store.getStars(id, 'fox')).toBe(MEDAL_STARS);
    expect(store.getProfile(id).stars.cat.fox).toBe(MEDAL_STARS);
    expect(store.getTotalStars(id)).toBe(MEDAL_STARS);
  });

  it('counts older data with more stars as five everywhere, without changing it', () => {
    const storage = memoryStorage();
    const store = createStore(storage);
    const { id } = store.createProfile({ name: 'Lina', age: 6, avatar: 'cat', language: 'de' });
    const data = JSON.parse(storage.getItem(STORE_KEY));
    data.profiles[0].stars = { cat: { fox: 30, owl: 2 }, fox: { bee: 7 } };
    storage.setItem(STORE_KEY, JSON.stringify(data));

    const reloaded = createStore(storage);
    expect(reloaded.getStars(id, 'fox')).toBe(MEDAL_STARS);
    expect(reloaded.hasMedal(id, 'fox')).toBe(true);
    expect(reloaded.getTotalStars(id)).toBe(5 + 2 + 5);
    expect(reloaded.getAvatarProgress(id, 'cat')).toEqual({ stars: 7, medals: 1 });
    expect(reloaded.addStar(id, 'fox')).toBe(MEDAL_STARS);
    expect(reloaded.getProfile(id).stars.cat.fox).toBe(30);
  });
});
