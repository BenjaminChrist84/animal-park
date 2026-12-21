// Runs a quiz mini-game: rounds of tasks, feedback, and the result with stars.
// It only listens to commands, never to devices (docs/adr/0001-input-as-generic-commands.md).
import { COMMANDS } from '../input/commands.js';
import { createRound, tasksPerRound } from './round.js';
import { finishRound } from './finishRound.js';
import { renderQuizTask, showAnswer, showSpelledLetter, showWrongTile } from '../ui/quiz.js';
import { afterSpeech } from './afterSpeech.js';

const PAUSE_AFTER_CORRECT_MS = 900;
const PAUSE_AFTER_WRONG_MS = 2000;
// A wrong answer followed by a word in another language takes longer to read.
const PAUSE_AFTER_WRONG_WORD_MS = 3200;

export function startQuizGame(context) {
  const { game, animal, profile, age, store, t, language, speech, sound, commands, show, onExit } = context;
  let round = null;
  let view = null;
  let waiting = false; // true while feedback is shown, so taps are ignored
  let timer = null;
  let spelled = []; // letters tapped so far in a spelling task
  let readFeedback = null; // reads the shown feedback again, when the child taps it

  function startRound() {
    const step = store.getStep(profile.id, animal) ?? game.startStepForAge(age);
    round = createRound({ taskCount: tasksPerRound(age), nextTask: () => game.createTask(step, language) });
    showTask();
  }

  // A task may bring `spoken`: more parts read after the prompt, each in its own
  // language, such as the parrot's word in the practice language.
  function speakTask() {
    const { promptKey, params, spoken = [] } = round.task;
    const prompt = t(promptKey, params);
    if (spoken.length) speech.speakAll([{ text: prompt, language }, ...spoken]);
    else speech.speak(prompt, language);
  }

  // The words after an answer. A task may bring its own (`feedback`): a `correctKey`,
  // and a `wrongKey` whose text may be followed by `word`, read in the word's own language.
  function feedbackFor(task, correct, rightAnswer) {
    const own = task.feedback;
    if (correct) return { message: t(own?.correctKey ?? 'game.correct', own?.params) };
    if (!own?.wrongKey) return { message: t('game.wrong', { answer: rightAnswer }) };
    const lead = t(own.wrongKey, own.params);
    if (!own.word) return { message: lead };
    return { message: `${lead} ${own.word.text}`, spoken: [{ text: lead, language }, own.word] };
  }

  function showTask() {
    waiting = false;
    spelled = [];
    readFeedback = null;
    view = renderQuizTask({
      t,
      animal,
      task: round.task,
      index: round.index,
      total: round.taskCount,
      onRepeat: speakTask,
      onSpeakFeedback: () => readFeedback?.(),
      emit: commands.emit,
      // A game may draw the stage itself, such as the dog's faces.
      stage: game.renderStage?.(round.task),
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
    const { task } = round;
    const { correct, answer: rightAnswer } = round.answer(value);
    waiting = true;
    const { message, spoken } = feedbackFor(task, correct, rightAnswer);
    showAnswer(view, { value: tile ?? value, answer: rightAnswer, correct, message });
    if (correct) sound.correct();
    else sound.wrong();
    readFeedback = spoken ? () => speech.speakAll(spoken) : () => speech.speak(message, language);
    readFeedback();
    const pause = correct ? PAUSE_AFTER_CORRECT_MS : spoken ? PAUSE_AFTER_WRONG_WORD_MS : PAUSE_AFTER_WRONG_MS;
    afterSpeech({ speech, later: (ms, fn) => (timer = setTimeout(fn, ms)) }, pause, round.finished ? showResult : showTask);
  }

  function showResult() {
    finishRound({ ...context, result: round.result() });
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
