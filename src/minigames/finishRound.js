// Shared end of a round for every mini-game: stores stars and the difficulty step,
// hands out the medal, and shows and reads out the result, including a stand the
// star just opened in challenge mode, or praise when all stars were collected before.
import { applyRoundResult, encouragementKey } from './progress.js';
import { renderQuizResult } from '../ui/quiz.js';
import { MEDAL_STARS } from '../storage/store.js';

// A mini-game may add a `detail` node under the message (the rabbit's carrots) and
// name the primary button with `result.againKey` (default "Play again").
export function finishRound({ result, game, animal, profile, age, store, t, language, speech, sound, commands, show, onMedal, detail = null }) {
  const outcome = applyRoundResult(store, {
    profileId: profile.id,
    animal,
    result,
    startStep: game.startStepForAge(age),
    maxStep: game.maxStep,
  });

  const at = t(`animal.at.${animal}`);
  let medalText = null;
  let allStarsText = null;
  if (outcome.medalEarned) {
    store.setWornMedal(profile.id, animal);
    onMedal(animal);
    medalText = t('result.medal', { medal: t(`medal.${animal}`) });
    sound.medal();
  } else if (outcome.starEarned) {
    sound.star();
  } else if (outcome.allStarsAlready) {
    allStarsText = t('result.allStars', { total: MEDAL_STARS, animal: at });
    sound.cheer();
  }

  // A mini-game may bring its own closing words (`messageKey`), such as "You won!".
  // With all stars collected before, the praise takes their place: they would promise a star.
  const message = allStarsText ? null : t(result.messageKey ?? encouragementKey(result), { name: profile.name });
  // Under the round's one star: how many stars the avatar has at this animal now.
  const sumText = outcome.starEarned
    ? outcome.stars === 1 ? t('result.sumOne', { animal: at }) : t('result.sum', { stars: outcome.stars, animal: at })
    : null;
  // In challenge mode the star may have opened the next stand; it opens on the island.
  const newStand = outcome.standOpened ?? null;
  const newStandText = newStand ? t('result.newStand', { animal: t(`animal.definite.${newStand}`) }) : null;
  show(renderQuizResult({
    t, animal, message, starEarned: outcome.starEarned, sumText, medalText, allStarsText, newStand, newStandText, detail,
    againText: result.againKey ? t(result.againKey) : undefined, emit: commands.emit,
  }));
  speech.speak([message, medalText, allStarsText, newStandText].filter(Boolean).join(' '), language);
  return outcome;
}
