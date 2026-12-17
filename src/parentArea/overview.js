// What the parent area shows and changes (GLOSSARY.md: "Parent area"): per animal of
// one profile its stars and medal (of the current avatar, docs/adr/0002), its
// difficulty step and when it was last played. Kept free of the DOM for testing.

export const MIN_STEP = 1;

// A step within 1..maxStep of the animal's mini-game.
export function clampStep(step, maxStep) {
  return Math.min(maxStep, Math.max(MIN_STEP, Math.round(step)));
}

// `games` maps each animal to its loaded mini-game `{ maxStep, startStepForAge }`, in
// the order to show them; animals without a game (null) are left out. An animal
// never played has no stored step: it shows the starting step for the child's age.
export function buildOverview(store, profile, games) {
  const age = store.ageOf(profile);
  const animals = Object.entries(games)
    .filter(([, game]) => game)
    .map(([animal, game]) => {
      const stored = store.getStep(profile.id, animal);
      const isStartStep = stored === undefined || stored === null;
      return {
        animal,
        stars: store.getStars(profile.id, animal),
        medal: store.hasMedal(profile.id, animal),
        step: clampStep(isStartStep ? game.startStepForAge(age) : stored, game.maxStep),
        maxStep: game.maxStep,
        isStartStep,
        lastPlayed: store.getLastPlayed(profile.id, animal),
      };
    });
  return { lastPlayed: store.getLastPlayed(profile.id), animals };
}

// Moves the step of one overview row by `delta` (−1 or +1) and stores it. Returns
// the new step; at the ends of the range nothing changes and nothing is stored.
export function changeStep(store, profileId, row, delta) {
  const step = clampStep(row.step + delta, row.maxStep);
  if (step !== row.step) store.setStep(profileId, row.animal, step);
  return step;
}
