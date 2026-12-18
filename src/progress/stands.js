// Challenge mode (GLOSSARY.md): which stands are open. At first only the first two
// stands of STAND_ORDER are open; every STARS_PER_STAND stars open the next one.
// The stars of all the profile's avatars count together (docs/adr/0002, addendum).
// Nothing about opening is stored: it is computed from the stars every time, so a
// stand never closes again. Kept free of the DOM and of Three.js for testing.

// The easy games first.
export const STAND_ORDER = [
  'chameleon', 'bee', 'fox', 'owl', 'elephant', 'frog', 'octopus', 'dog',
  'squirrel', 'bear', 'rabbit', 'penguin', 'beaver', 'rooster', 'parrot',
];
export const FIRST_OPEN = 2;
export const STARS_PER_STAND = 2;

const starsOrZero = (stars) => (Number.isFinite(stars) && stars > 0 ? Math.floor(stars) : 0);

// How many stands `totalStars` open in challenge mode.
export function openCount(totalStars) {
  return Math.min(STAND_ORDER.length, FIRST_OPEN + Math.floor(starsOrZero(totalStars) / STARS_PER_STAND));
}

// How many stars in all it takes to open `animal`'s stand (0 for the first two).
export function starsToOpen(animal) {
  const index = STAND_ORDER.indexOf(animal);
  if (index < 0) return 0;
  return Math.max(0, index - FIRST_OPEN + 1) * STARS_PER_STAND;
}

// `challengeMode` off opens every stand. Animals not in the order are always open.
export function isStandOpen(animal, { challengeMode, totalStars }) {
  if (!challengeMode) return true;
  return starsOrZero(totalStars) >= starsToOpen(animal);
}

// The ids of all open stands.
export function openStands({ challengeMode, totalStars }) {
  return new Set(STAND_ORDER.filter((animal) => isStandOpen(animal, { challengeMode, totalStars })));
}

// How many stars are still missing until `animal`'s stand opens (0 once open).
export function starsMissing(animal, { challengeMode, totalStars }) {
  if (!challengeMode) return 0;
  return Math.max(0, starsToOpen(animal) - starsOrZero(totalStars));
}

// The next stand to open and the stars still missing for it, or null when every
// stand is open (or challenge mode is off).
export function nextStand({ challengeMode, totalStars }) {
  if (!challengeMode) return null;
  const animal = STAND_ORDER[openCount(totalStars)];
  if (!animal) return null;
  return { animal, stars: starsMissing(animal, { challengeMode, totalStars }) };
}

// The stand that a star just opened, when the total went from `before` to `after`
// stars, or null. With several new stars only the last stand opened is named.
export function standOpenedBy(before, after) {
  const from = openCount(before);
  const to = openCount(after);
  return to > from ? STAND_ORDER[to - 1] : null;
}
