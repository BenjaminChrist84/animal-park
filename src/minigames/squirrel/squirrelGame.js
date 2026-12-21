// Runs the squirrel's sorting mini-game. Each round picks one variant open at the step
// (see steps.js) and asks taskCountFor(variant, age) tasks of it:
//   sort, order  tap a thing, then the basket or place where it goes (or drag it there,
//                which sends the same two commands). A task goes on
//                until every thing is in place; a wrong basket or place counts as the
//                task's mistake, at most once per task (round.miss()).
//   odd          one tap per task as in a quiz: a wrong picture is a mistake.
// A round without mistakes gives a star (the quiz rule, see "Star" in GLOSSARY.md).
// It only listens to commands, never to devices (docs/adr/0001-input-as-generic-commands.md).
import { COMMANDS } from '../../input/commands.js';
import { createRound } from '../round.js';
import { finishRound } from '../finishRound.js';
import { renderSquirrelView } from '../../ui/squirrel.js';
import { pick } from './groups.js';
import { pickVariant } from './steps.js';
import { createBoard, createTask, taskCountFor } from './tasks.js';
import { afterSpeech } from '../afterSpeech.js';

const PAUSE_AFTER_SOLVED_MS = 1900;
const PAUSE_AFTER_RIGHT_MS = 2000;
const PAUSE_AFTER_WRONG_MS = 3400;
const PRAISE_KEYS = ['squirrel.praise.1', 'squirrel.praise.2', 'squirrel.praise.3'];
const WRONG_KEYS = { sort: 'squirrel.wrongBasket', order: 'squirrel.wrongPlace' };

export function startSquirrelGame(context) {
  const { game, animal, profile, age, store, t, language, speech, sound, commands, show, onExit } = context;
  let variant = null;
  let view = null;
  let round = null;
  let task = null;
  let taskView = null;
  let board = null; // sort and order: which things are in place
  let selected = null; // sort and order: the id of the thing picked up
  let playing = false; // false on the result screen
  let waiting = false; // true while feedback is shown, so taps are ignored
  const timers = new Set();

  const later = (ms, fn) => {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  };

  const speakPrompt = () => task && speech.speak(t(task.promptKey), language);

  function say(key, params) {
    view.say(t(key, params));
    speech.speak(t(key, params), language);
  }

  function startRound() {
    const step = store.getStep(profile.id, animal) ?? game.startStepForAge(age);
    variant = pickVariant(step, variant);
    round = createRound({ taskCount: taskCountFor(variant, age), nextTask: () => createTask(variant, step) });
    playing = true;
    view = renderSquirrelView({ t, onRepeat: speakPrompt, emit: commands.emit });
    show(view.node);
    showTask();
  }

  function showTask() {
    task = round.task;
    selected = null;
    waiting = false;
    board = variant === 'odd' ? null : createBoard(task);
    view.say('');
    view.setPrompt(t(task.promptKey));
    taskView = view.showTask(task, { index: round.index, total: round.taskCount });
    speakPrompt();
  }

  function next() {
    if (round.finished) return showResult(round.result());
    showTask();
  }

  // --- Sort and order: a thing, then its basket or place ---------------------------

  function pickUp(id) {
    if (board.isPlaced(id)) return;
    selected = selected === id ? null : id;
    taskView.select(selected);
    view.say('');
  }

  function putDown(target) {
    if (selected === null) {
      sound.blocked();
      taskView.hintThings();
      say('squirrel.pickFirst');
      return;
    }
    const id = selected;
    const outcome = board.place(id, target);
    if (!outcome) return;
    selected = null;
    taskView.select(null);
    if (!outcome.correct) {
      round.miss();
      sound.wrong();
      view.wiggle();
      taskView.reject(id, target);
      say(WRONG_KEYS[variant]);
      return;
    }
    sound.correct();
    taskView.put(id, target);
    view.say('');
    if (!outcome.finished) return;
    waiting = true;
    round.answer(task.answer);
    view.cheer();
    taskView.solved();
    say(pick(PRAISE_KEYS));
    afterSpeech({ speech, later }, PAUSE_AFTER_SOLVED_MS, next);
  }

  // --- What does not belong? ---------------------------------------------------------

  function choose(picture) {
    waiting = true;
    const { correct } = round.answer(picture);
    taskView.answer(picture, correct);
    const group = t(`squirrel.group.${task.group}`);
    if (correct) {
      sound.correct();
      view.cheer();
      say('squirrel.odd.right', { group });
    } else {
      sound.wrong();
      view.wiggle();
      say('squirrel.odd.wrong', { group });
    }
    afterSpeech({ speech, later }, correct ? PAUSE_AFTER_RIGHT_MS : PAUSE_AFTER_WRONG_MS, next);
  }

  // --- Shared ---------------------------------------------------------------------------

  function select(target) {
    if (!playing || waiting) return;
    if (variant === 'odd') {
      if (target.kind === 'picture') choose(target.value);
      return;
    }
    if (target.kind === 'thing') return pickUp(target.value);
    if (target.kind === 'basket' || target.kind === 'place') return putDown(target.value);
  }

  function showResult(result) {
    playing = false;
    task = null;
    taskView = null;
    board = null;
    finishRound({ ...context, result });
  }

  function stop() {
    for (const id of timers) clearTimeout(id);
    timers.clear();
    unsubscribe();
    speech.stop();
    onExit();
  }

  const unsubscribe = commands.subscribe((command) => {
    if (command.type === COMMANDS.BACK) return stop();
    if (!playing) {
      // On the result screen only its buttons count.
      if (command.type === COMMANDS.SELECT && command.target.kind === 'action') {
        if (command.target.value === 'again') startRound();
        if (command.target.value === 'done') stop();
      }
      return;
    }
    if (command.type === COMMANDS.DIRECTION) return view.moveFocus(command.x, command.z);
    if (command.type === COMMANDS.CONFIRM) {
      const target = view.focusedTarget();
      if (target) select(target);
      return;
    }
    if (command.type === COMMANDS.SELECT) select(command.target);
  });

  startRound();
  return { stop };
}
