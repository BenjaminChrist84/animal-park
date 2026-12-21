// Applies a finished round to the stored stars and difficulty step (GLOSSARY.md, docs/adr/0002).
import { MEDAL_STARS } from '../storage/store.js';
import { standOpenedBy } from '../progress/stands.js';

export function applyRoundResult(store, { profileId, animal, result, startStep, maxStep, minStep = 1 }) {
  const previousStep = store.getStep(profileId, animal) ?? startStep;
  const starsBefore = store.getStars(profileId, animal);
  // `star` overrides whether a completed round earns a star, e.g. no second star
  // for a rabbit course that was already finished.
  const deserved = result.star ?? result.completed;
  // An avatar keeps at most MEDAL_STARS stars per animal; a further good round earns praise instead.
  const allStarsAlready = Boolean(deserved) && starsBefore >= MEDAL_STARS;
  const starEarned = Boolean(deserved) && !allStarsAlready;
  // Optional, as test doubles of the store may lack it.
  const totalBefore = store.getTotalStars?.(profileId) ?? 0;
  const stars = starEarned ? store.addStar(profileId, animal) : starsBefore;
  // `keepStep` leaves the step alone, e.g. after a draw in Connect Four;
  // `stepChange` sets the change itself, e.g. the rabbit's rule (-1, 0 or +1).
  const change = result.stepChange ?? (result.keepStep ? 0 : result.completed ? 1 : -1);
  const step = Math.min(maxStep, Math.max(minStep, previousStep + change));
  store.setStep(profileId, animal, step);
  // For the parent area's "last played". Optional, as test doubles of the store may lack it.
  store.markPlayed?.(profileId, animal);
  // In challenge mode a star may open the next stand (GLOSSARY.md).
  const standOpened =
    starEarned && store.isChallengeMode?.(profileId) ? standOpenedBy(totalBefore, store.getTotalStars(profileId)) : null;
  return {
    starEarned,
    allStarsAlready,
    standOpened,
    stars,
    medalEarned: starsBefore === MEDAL_STARS - 1 && stars === MEDAL_STARS,
    previousStep,
    step,
  };
}

export function encouragementKey(result) {
  if (result.mistakes === 0) return 'result.perfect';
  if (result.mistakes === 1) return 'result.almost';
  if (result.mistakes * 10 <= result.total * 3) return 'result.good';
  return 'result.keepGoing';
}
