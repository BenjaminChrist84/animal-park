// Runs a quiz mini-game: rounds of tasks, feedback, and the result with stars.
// It only listens to commands, never to devices (docs/adr/0001-input-as-generic-commands.md).
import { COMMANDS } from '../input/commands.js';
import { createRound, tasksPerRound } from './round.js';
import { applyRoundResult, encouragementKey } from './progress.js';
import { renderQuizTask, renderQuizResult, showAnswer, showSpelledLetter, showWrongTile } from '../ui/quiz.js';

const PAUSE_AFTER_CORRECT_MS = 900;
const PAUSE_AFTER_WRONG_MS = 2000;

export function startQuizGame({ game, animal, profile, age, store, t, language, speech, sound, commands, show, onMedal, onExit }) {
  let round = null;
  let view = null;
  let waiting = false; // true while feedback is shown, so taps are ignored
  let timer = null;
  let spelled = []; // letters tapped so far in a spelling task

  function startRound() {
    const step = store.getStep(profile.id, animal) ?? game.startStepForAge(age);
    round = createRound({ taskCount: tasksPerRound(age), nextTask: () => game.createTask(step, language) });
    showTask();
  }

  function speakTask() {
    speech.speak(t(round.task.promptKey, round.task.params), language);
  }

  function showTask() {
    waiting = false;
    spelled = [];
    view = renderQuizTask({
      t,
      animal,
      task: round.task,
      index: round.index,
      total: round.taskCount,
      onRepeat: speakTask,
      emit: commands.emit,
    });
    show(view);
    speakTask();
  }

  // Spelling: a right letter fills the next slot, and the whole word answers the task.
  // A wrong letter counts as the task's mistake, but the child goes on spelling.
  function spellLetter(tile) {
    const { answer: word, optionLabels } = round.task;
    const letter = optionLabels[tile];
    const expected = Array.from(word)[spelled.length];
    if (letter !== expected) {
      round.miss();
      sound.wrong();
      showWrongTile(view, tile);
      return;
    }
    spelled.push(letter);
    showSpelledLetter(view, { tile, index: spelled.length - 1, letter });
    if (spelled.length === Array.from(word).length) answer(word, tile);
  }

  function answer(value, tile) {
    const { correct, answer: rightAnswer } = round.answer(value);
    waiting = true;
    const message = correct ? t('game.correct') : t('game.wrong', { answer: rightAnswer });
    showAnswer(view, { value: tile ?? value, answer: rightAnswer, correct, message });
    if (correct) sound.correct();
    else sound.wrong();
    speech.speak(message, language);
    timer = setTimeout(round.finished ? showResult : showTask, correct ? PAUSE_AFTER_CORRECT_MS : PAUSE_AFTER_WRONG_MS);
  }

  function showResult() {
    const result = round.result();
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

    const message = t(encouragementKey(result), { name: profile.name });
    show(renderQuizResult({ t, animal, message, stars: outcome.stars, medalText, emit: commands.emit }));
    speech.speak(medalText ? `${message} ${medalText}` : message, language);
    round = null;
    waiting = false;
  }

  function stop() {
    clearTimeout(timer);
    unsubscribe();
    speech.stop();
    onExit();
  }

  const unsubscribe = commands.subscribe((command) => {
    if (command.type === COMMANDS.BACK) return stop();
    if (command.type !== COMMANDS.SELECT || waiting) return;

    const { target } = command;
    if (target.kind === 'choice' && round && !round.finished) {
      if (round.task.spell) spellLetter(target.value);
      else answer(target.value);
    }
    if (target.kind === 'action' && target.value === 'again') startRound();
    if (target.kind === 'action' && target.value === 'done') stop();
  });

  startRound();
  return { stop };
}
