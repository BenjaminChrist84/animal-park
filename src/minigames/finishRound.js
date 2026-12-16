// Shared end of a round for every mini-game: stores stars and the difficulty step,
// hands out the medal, and shows and reads out the result.
import { applyRoundResult, encouragementKey } from './progress.js';
import { renderQuizResult } from '../ui/quiz.js';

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

  let medalText = null;
  if (outcome.medalEarned) {
    store.setWornMedal(profile.id, animal);
    onMedal(animal);
    medalText = t('result.medal', { medal: t(`medal.${animal}`) });
    sound.medal();
  } else if (outcome.starEarned) {
    sound.star();
  }

  // A mini-game may bring its own closing words (`messageKey`), such as "You won!".
  const message = t(result.messageKey ?? encouragementKey(result), { name: profile.name });
  show(renderQuizResult({
    t, animal, message, stars: outcome.stars, starEarned: outcome.starEarned, medalText, detail,
    againText: result.againKey ? t(result.againKey) : undefined, emit: commands.emit,
  }));
  speech.speak(medalText ? `${message} ${medalText}` : message, language);
  return outcome;
}
