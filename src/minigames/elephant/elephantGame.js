// Runs the elephant's memory mini-game. Each round picks one variant (see steps.js):
//   memory   one to three boards of cards, one after the other; the round is completed
//            when all pairs are found with at most 3 mistakes per board, counted over the
//            whole round (see memory.js for what counts as one)
//   missing  tasksPerRound(age) tasks, one try each as in a quiz: a wrong picture is a
//            mistake, and a round without mistakes gives a star
// It only listens to commands, never to devices (docs/adr/0001-input-as-generic-commands.md).
import { COMMANDS } from '../../input/commands.js';
import { createRound, tasksPerRound } from '../round.js';
import { finishRound } from '../finishRound.js';
import { renderElephantView } from '../../ui/elephant.js';
import { createMemoryRound } from './memory.js';
import { pick } from './pictures.js';
import { pickVariant } from './steps.js';
import { createMemoryDecks, createMissingTask } from './tasks.js';
import { afterSpeech } from '../afterSpeech.js';

const SHOW_NO_PAIR_MS = 1300;
const PAUSE_AFTER_LAST_PAIR_MS = 1600;
const PAUSE_BEFORE_NEXT_BOARD_MS = 2200;
const COVERED_MS = 1300;
const PAUSE_AFTER_RIGHT_MS = 1800;
const PAUSE_AFTER_WRONG_MS = 2800;
const PRAISE_KEYS = ['elephant.praise.1', 'elephant.praise.2', 'elephant.praise.3'];

// The closing words of a memory round, which counts mistakes differently from a quiz.
export function memoryMessageKey(result) {
  return result.completed ? 'elephant.result.memoryStar' : 'elephant.result.memoryTry';
}

export function startElephantGame(context) {
  const { game, animal, profile, age, store, t, language, speech, sound, commands, show, onExit } = context;
  let variant = null;
  let view = null;
  let playing = false; // false on the result screen
  let waiting = false; // true while feedback is shown, so taps are ignored
  let promptKey = null;
  const timers = new Set();
  // Memory: the round of boards and the view of the current board.
  let memory = null;
  let boardView = null;
  // Missing: the round, the current task and its view; phase is 'look', 'covered' or 'answer'.
  let round = null;
  let task = null;
  let taskView = null;
  let phase = null;
  let lookTimer = null;

  const later = (ms, fn) => {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
    return id;
  };

  function prompt(key) {
    promptKey = key;
    view.setPrompt(t(key));
    speech.speak(t(key), language);
  }
  const speakPrompt = () => promptKey && speech.speak(t(promptKey), language);

  function say(key, params) {
    view.say(t(key, params));
    speech.speak(t(key, params), language);
  }

  function startRound() {
    const step = store.getStep(profile.id, animal) ?? game.startStepForAge(age);
    variant = pickVariant();
    playing = true;
    waiting = false;
    view = renderElephantView({ t, onRepeat: speakPrompt, emit: commands.emit });
    show(view.node);
    if (variant === 'memory') {
      memory = createMemoryRound(createMemoryDecks(step));
      showBoard();
      prompt('elephant.task.memory');
    } else {
      round = createRound({ taskCount: tasksPerRound(age), nextTask: () => createMissingTask(step) });
      showMissingTask();
    }
  }

  // --- Memory -------------------------------------------------------------------

  function showBoard() {
    boardView = view.showMemory(memory.cards, { index: memory.index, total: memory.boardCount });
  }

  // A short, warm break between two boards; the next board's cards are dealt in.
  function nextBoard() {
    memory.nextBoard();
    waiting = false;
    view.say('');
    showBoard();
  }

  function turnCard(id) {
    const board = memory.board;
    const outcome = board.turn(id);
    if (!outcome) return;
    boardView.turnUp(id);
    view.say('');
    if (outcome.kind === 'first') return;
    const { cards } = outcome;
    if (outcome.kind === 'pair') {
      boardView.pair(cards);
      sound.correct();
      view.cheer();
      if (memory.hasNextBoard) {
        waiting = true;
        say('elephant.nextBoard');
        afterSpeech({ speech, later }, PAUSE_BEFORE_NEXT_BOARD_MS, nextBoard);
      } else if (memory.finished) {
        waiting = true;
        say(pick(PRAISE_KEYS));
        afterSpeech({ speech, later }, PAUSE_AFTER_LAST_PAIR_MS, finishMemory);
      } else {
        say('elephant.pair');
      }
      return;
    }
    waiting = true;
    if (outcome.mistake) {
      sound.wrong();
      view.wiggle();
      boardView.shake(cards);
      say(outcome.reason === 'seenCard' ? 'elephant.mistake.seenCard' : 'elephant.mistake.seenPartner');
    } else {
      say('elephant.noPair');
    }
    later(SHOW_NO_PAIR_MS, () => {
      board.hide();
      boardView.turnDown(cards);
      waiting = false;
    });
  }

  function finishMemory() {
    const result = memory.result();
    showResult({ ...result, messageKey: memoryMessageKey(result) });
  }

  // --- What is missing? -----------------------------------------------------------

  function showMissingTask() {
    task = round.task;
    phase = 'look';
    waiting = false;
    view.say('');
    taskView = view.showMissing(task, { index: round.index, total: round.taskCount });
    prompt('elephant.task.look');
    lookTimer = later(task.lookMs, cover);
  }

  function cover() {
    if (phase !== 'look') return;
    clearTimeout(lookTimer);
    timers.delete(lookTimer);
    phase = 'covered';
    taskView.cover();
    speech.stop();
    later(COVERED_MS, () => {
      phase = 'answer';
      taskView.reveal();
      prompt('elephant.task.missing');
    });
  }

  function chooseOption(id) {
    if (phase !== 'answer') return;
    phase = 'done';
    waiting = true;
    const { correct } = round.answer(id);
    taskView.answer(id, correct);
    if (correct) {
      sound.correct();
      view.cheer();
      say(pick(PRAISE_KEYS));
    } else {
      sound.wrong();
      view.wiggle();
      say('elephant.wrong');
    }
    afterSpeech({ speech, later }, correct ? PAUSE_AFTER_RIGHT_MS : PAUSE_AFTER_WRONG_MS, () => (round.finished ? showResult(round.result()) : showMissingTask()));
  }

  // --- Shared ---------------------------------------------------------------------

  function select(target) {
    if (!playing || waiting) return;
    if (target.kind === 'card' && variant === 'memory') return turnCard(target.value);
    if (target.kind === 'ready' && variant === 'missing') return cover();
    if (target.kind === 'option' && variant === 'missing') return chooseOption(target.value);
  }

  function showResult(result) {
    playing = false;
    memory = null;
    boardView = null;
    round = null;
    taskView = null;
    phase = null;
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
