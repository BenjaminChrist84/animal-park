// Applies a finished round to the stored stars and difficulty step (GLOSSARY.md, docs/adr/0002).
import { MEDAL_STARS } from '../storage/store.js';

export function applyRoundResult(store, { profileId, animal, result, startStep, maxStep, minStep = 1 }) {
  const previousStep = store.getStep(profileId, animal) ?? startStep;
  const starsBefore = store.getStars(profileId, animal);
  const stars = result.completed ? store.addStar(profileId, animal) : starsBefore;
  // `keepStep` leaves the step alone, e.g. after a draw in Connect Four.
  const wanted = result.keepStep ? previousStep : previousStep + (result.completed ? 1 : -1);
  const step = Math.min(maxStep, Math.max(minStep, wanted));
  store.setStep(profileId, animal, step);
  return {
    starEarned: result.completed,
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
