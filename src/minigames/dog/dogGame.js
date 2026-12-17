// The dog's mini-game: recognise feelings, on the dog's face and in short situations.
// It runs on the shared quiz (quizGame.js) and brings its own tasks, the answer
// faces with their names, and a stage that draws the dog (ui/dog.js).
import '../../ui/dog.css';
import { startQuizGame } from '../quizGame.js';
import { renderDogStage } from '../../ui/dog.js';
import { FEELING_EMOJIS } from './feelings.js';
import { createDogTask } from './tasks.js';

// Adds the texts of the language to a task: the answer faces with their names and
// the words after an answer, which always name the right feeling.
export function withTexts(task, t) {
  const feeling = t(`dog.feeling.${task.answer}`);
  const about = task.kind === 'face' ? 'dog' : 'situation';
  return {
    ...task,
    optionLabels: task.options.map((option) => `${FEELING_EMOJIS[option]}\n${t(`dog.feeling.${option}`)}`),
    optionStyle: 'feeling',
    feedback: { correctKey: `dog.correct.${about}`, wrongKey: `dog.wrong.${about}`, params: { feeling } },
  };
}

export function startDogGame(context) {
  const { game, t } = context;
  return startQuizGame({
    ...context,
    game: {
      ...game,
      createTask: (step) => withTexts(createDogTask(step), t),
      renderStage: renderDogStage,
    },
  });
}
