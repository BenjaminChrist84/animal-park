// The parrot's mini-game: a quiz with words in the practice language. It runs on the
// shared quiz (quizGame.js) and only brings its own tasks, which depend on the age
// and on whether the device has a voice for the practice language.
import '../../ui/parrot.css';
import { startQuizGame } from '../quizGame.js';
import { createParrotTask, practiceLanguageOf } from './tasks.js';

export function startParrotGame(context) {
  const { game, age, language, speech } = context;
  const practice = practiceLanguageOf(language);
  // Asked for every task: voices may load a moment after the game starts.
  const createTask = (step) => createParrotTask(step, { language, age, hasVoice: speech.hasVoice(practice) });
  return startQuizGame({ ...context, game: { ...game, createTask } });
}
