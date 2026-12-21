// Persists profiles and their progress in the browser (see GLOSSARY.md).
// Stars belong to profile + avatar + animal, the difficulty step to profile + animal
// (docs/adr/0002-progress-per-avatar-step-per-profile.md). Course records of a
// mini-game with courses (the rabbit) belong to profile + avatar + animal, like stars.
// Challenge mode (GLOSSARY.md) is a setting per profile; which stands it opens is
// never stored but computed from the stars of all avatars (src/progress/stands.js).

const STORAGE_KEY = 'animal-park/v1';

export const MEDAL_STARS = 5;

// An avatar collects at most MEDAL_STARS stars per animal (docs/adr/0002, addendum on the
// limit). Older data may hold more; everything counts it as MEDAL_STARS.
export function cappedStars(count) {
  return Math.min(Number(count) || 0, MEDAL_STARS);
}
export const AVATARS = ['girl', 'boy', 'cat', 'fox'];
export const MIN_AGE = 4;
export const MAX_AGE = 10;

function emptyState() {
  return { profiles: [] };
}

// crypto.randomUUID is missing on plain-http LAN addresses, which is how a tablet
// reaches the dev server, so build the id ourselves.
function createId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function createStore(storage = globalThis.localStorage, now = () => new Date()) {
  let state = load();

  function load() {
    try {
      const raw = storage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed && Array.isArray(parsed.profiles)) return parsed;
    } catch {
      // Unreadable data: start fresh rather than crash the app for a child.
    }
    return emptyState();
  }

  function save() {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function find(id) {
    const profile = state.profiles.find((p) => p.id === id);
    if (!profile) throw new Error(`Unknown profile: ${id}`);
    return profile;
  }

  function birthYearFor(age) {
    return now().getFullYear() - age;
  }

  return {
    listProfiles() {
      return state.profiles;
    },

    getProfile(id) {
      return find(id);
    },

    createProfile({ name, age, avatar, language }) {
      const profile = {
        id: createId(),
        name: name.trim(),
        // The child is asked for an age; the birth year lets it grow on its own.
        birthYear: birthYearFor(age),
        avatar,
        language,
        steps: {}, // animal -> difficulty step
        stars: {}, // avatar -> animal -> stars
        wornMedals: {}, // avatar -> animal whose medal the avatar wears
        courses: {}, // avatar -> animal -> course number -> { done, bestCarrots }
        lastPlayed: {}, // animal -> when its last round ended, in ms since 1970
        challengeMode: true, // stands open one by one with stars (GLOSSARY.md)
      };
      state.profiles.push(profile);
      save();
      return profile;
    },

    updateProfile(id, changes) {
      const profile = find(id);
      const { age, ...rest } = changes;
      Object.assign(profile, rest);
      if (age !== undefined) profile.birthYear = birthYearFor(age);
      save();
      return profile;
    },

    deleteProfile(id) {
      state.profiles = state.profiles.filter((p) => p.id !== id);
      save();
    },

    ageOf(profile) {
      return now().getFullYear() - profile.birthYear;
    },

    // Switches the profile's avatar. Stars, medals and courses stay with each avatar,
    // so switching back brings them back; the difficulty steps stay with the profile.
    setAvatar(id, avatar) {
      if (!AVATARS.includes(avatar)) throw new Error(`Unknown avatar: ${avatar}`);
      find(id).avatar = avatar;
      save();
    },

    // What `avatar` of the profile has collected over all animals: its stars and its
    // medals (animals with at least MEDAL_STARS stars). The avatar chooser shows it.
    getAvatarProgress(id, avatar) {
      let stars = 0;
      let medals = 0;
      for (const count of Object.values(find(id).stars?.[avatar] ?? {})) {
        const n = cappedStars(count);
        stars += n;
        if (n >= MEDAL_STARS) medals += 1;
      }
      return { stars, medals };
    },

    getStars(id, animal) {
      const profile = find(id);
      return cappedStars(profile.stars[profile.avatar]?.[animal]);
    },

    // Stores one more star, unless the avatar already has all MEDAL_STARS for the animal.
    // Returns the (capped) stars afterwards.
    addStar(id, animal) {
      const profile = find(id);
      const byAnimal = (profile.stars[profile.avatar] ??= {});
      if (cappedStars(byAnimal[animal]) >= MEDAL_STARS) return MEDAL_STARS;
      byAnimal[animal] = cappedStars(byAnimal[animal]) + 1;
      save();
      return byAnimal[animal];
    },

    // The stars of all the profile's avatars and all animals together: they open
    // the stands in challenge mode (docs/adr/0002, addendum).
    getTotalStars(id) {
      let total = 0;
      for (const byAnimal of Object.values(find(id).stars ?? {})) {
        for (const stars of Object.values(byAnimal ?? {})) total += cappedStars(stars);
      }
      return total;
    },

    // Profiles stored before challenge mode existed have no setting: it is on.
    isChallengeMode(id) {
      return find(id).challengeMode !== false;
    },

    setChallengeMode(id, on) {
      find(id).challengeMode = Boolean(on);
      save();
    },

    hasMedal(id, animal) {
      return this.getStars(id, animal) >= MEDAL_STARS;
    },

    // Medals belong to the avatar, like stars, so each avatar wears its own.
    getWornMedal(id) {
      const profile = find(id);
      return profile.wornMedals?.[profile.avatar] ?? null;
    },

    setWornMedal(id, animal) {
      const profile = find(id);
      (profile.wornMedals ??= {})[profile.avatar] = animal;
      save();
    },

    // The records of an animal's courses for the current avatar: course number ->
    // { done, bestCarrots }. Courses never played are missing.
    getCourses(id, animal) {
      const profile = find(id);
      return profile.courses?.[profile.avatar]?.[animal] ?? {};
    },

    // Remembers a finished course run: `done` stays true once reached, and the best
    // carrot count only grows. Tells what is new.
    saveCourse(id, animal, course, { done, carrots }) {
      const profile = find(id);
      const byAnimal = (((profile.courses ??= {})[profile.avatar] ??= {})[animal] ??= {});
      const before = byAnimal[course] ?? { done: false, bestCarrots: 0 };
      byAnimal[course] = { done: before.done || done, bestCarrots: Math.max(before.bestCarrots, carrots) };
      save();
      return { firstDone: done && !before.done, newBest: carrots > before.bestCarrots };
    },

    // Remembers that a round with `animal` just ended. Profiles stored before this
    // existed have no `lastPlayed` and read as never played.
    markPlayed(id, animal) {
      (find(id).lastPlayed ??= {})[animal] = now().getTime();
      save();
    },

    // When the profile last ended a round with `animal`, or with any animal when
    // `animal` is left out; null if never (or not since this was recorded).
    getLastPlayed(id, animal) {
      const played = find(id).lastPlayed ?? {};
      if (animal !== undefined) return played[animal] ?? null;
      const times = Object.values(played);
      return times.length > 0 ? Math.max(...times) : null;
    },

    getStep(id, animal) {
      return find(id).steps[animal];
    },

    setStep(id, animal, step) {
      find(id).steps[animal] = step;
      save();
    },
  };
}
