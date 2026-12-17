// Runs the penguin's directions mini-game. Each round picks one variant open at the
// step (see steps.js):
//   where   tasksPerRound(age) tasks, one try each as in a quiz: a wrong thing is a
//           mistake, and a round without mistakes gives a star
//   path    pathsPerRound(age) paths; a run that misses the fish is a mistake and the
//           child fixes the cards and tries again. All paths solved completes the round
//           and gives a star; the mistakes only move the step (pathStepChange)
// It only listens to commands, never to devices (docs/adr/0001-input-as-generic-commands.md):
//   select     a thing ({ kind: 'item', value }), an arrow card to add ({ kind: 'arrow', value }),
//              { kind: 'undo' } or { kind: 'go' }
//   direction  where: move the keyboard focus between the things; path: add that arrow card
//   confirm    where: tap the focused thing; path: go
//   back       leave the game (in the middle of a path round it counts as stopping early)
import { COMMANDS } from '../../input/commands.js';
import { createRound, tasksPerRound } from '../round.js';
import { finishRound } from '../finishRound.js';
import { applyRoundResult } from '../progress.js';
import { renderPenguinView } from '../../ui/penguin.js';
import { pathStepChange, pathsPerRound, pickVariant } from './steps.js';
import { createWhereTask } from './where.js';
import { createPathLevel, createPathRound, directionFrom } from './path.js';
import { afterSpeech } from '../afterSpeech.js';

const PAUSE_AFTER_RIGHT_MS = 1500;
const PAUSE_AFTER_WRONG_MS = 2600;
const STEP_MS = 480;
const PAUSE_AFTER_GOAL_MS = 1900;
const PAUSE_AFTER_SPLASH_MS = 1700;
const HINT_AFTER_FAILS = 2;
const PRAISE_KEYS = ['penguin.praise.1', 'penguin.praise.2', 'penguin.praise.3'];
// A cheerful scale for the penguin's steps.
const STEP_NOTES = [523, 587, 659, 784, 880, 1047];

const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function pathMessageKey(result) {
  return result.mistakes === 0 ? 'penguin.result.pathPerfect' : 'penguin.result.pathDone';
}

export function startPenguinGame(context) {
  const { game, animal, profile, age, store, t, language, speech, sound, commands, show, onExit } = context;
  let variant = null;
  let view = null;
  let playing = false; // false on the result screen
  let waiting = false; // true while feedback is shown or the penguin walks
  let promptText = '';
  const timers = new Set();
  // Where is ...?
  let round = null;
  let task = null;
  let sceneView = null;
  // Lay a path
  let paths = null;
  let board = null;
  let cards = [];

  const later = (ms, fn) => {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
    return id;
  };
  const clearTimers = () => {
    for (const id of timers) clearTimeout(id);
    timers.clear();
  };

  function prompt(text) {
    promptText = text;
    view.setPrompt(text);
    speech.speak(text, language);
  }
  const speakPrompt = () => promptText && speech.speak(promptText, language);

  function say(key, params) {
    view.say(t(key, params));
    speech.speak(t(key, params), language);
  }

  function startRound() {
    clearTimers();
    const step = store.getStep(profile.id, animal) ?? game.startStepForAge(age);
    variant = pickVariant(step);
    playing = true;
    waiting = false;
    view = renderPenguinView({ t, onRepeat: speakPrompt, emit: commands.emit });
    show(view.node);
    if (variant === 'where') {
      round = createRound({ taskCount: tasksPerRound(age), nextTask: () => createWhereTask(step) });
      showWhereTask();
    } else {
      paths = createPathRound({ pathCount: pathsPerRound(age), nextLevel: () => createPathLevel(step) });
      showPath();
    }
  }

  // --- Where is ...? --------------------------------------------------------------

  function showWhereTask() {
    task = round.task;
    waiting = false;
    view.say('');
    sceneView = view.showScene(task.scene, { index: round.index, total: round.taskCount });
    prompt(t(task.promptKey, { thing: t(`penguin.thing.${task.params.thing}`), ref: t(`penguin.ref.${task.params.ref}`) }));
  }

  function chooseItem(id) {
    waiting = true;
    const { correct } = round.answer(id);
    sceneView.answer(id, task.answer, correct);
    if (correct) {
      sound.correct();
      view.cheer();
      say(pick(PRAISE_KEYS));
    } else {
      sound.wrong();
      view.wiggle();
      say('penguin.where.wrong');
    }
    afterSpeech({ speech, later }, correct ? PAUSE_AFTER_RIGHT_MS : PAUSE_AFTER_WRONG_MS, () => (round.finished ? showResult(round.result()) : showWhereTask()));
  }

  // --- Lay a path -------------------------------------------------------------------

  function showPath() {
    board = view.showPath(paths.level, { index: paths.index, total: paths.pathCount });
    cards = [];
    board.setCards(cards);
    waiting = false;
    view.say('');
    prompt(t(paths.index === 0 ? 'penguin.path.task' : 'penguin.path.next'));
  }

  function addCard(direction) {
    if (!direction) return;
    if (cards.length >= paths.level.maxCards) {
      sound.blocked();
      view.say(t('penguin.path.full'));
      return;
    }
    cards = [...cards, direction];
    board.setCards(cards);
    view.say('');
  }

  function removeCard() {
    if (cards.length === 0) return sound.blocked();
    cards = cards.slice(0, -1);
    board.setCards(cards);
    view.say('');
  }

  function go() {
    if (cards.length === 0) {
      sound.blocked();
      say('penguin.path.empty');
      return;
    }
    waiting = true;
    speech.stop();
    view.say('');
    const { cells, outcome, failedAt } = paths.run(cards);
    board.setRunning(true);
    cells.forEach((cell, i) => later(i * STEP_MS, () => {
      board.walkTo(cell, i);
      sound.note(STEP_NOTES[i % STEP_NOTES.length], 0.25);
    }));
    later(cells.length * STEP_MS, () => {
      if (outcome === 'goal') return reachedGoal();
      sound.wrong();
      view.wiggle();
      if (outcome === 'water') {
        board.splash(failedAt);
        say('penguin.path.water');
      } else {
        board.missed();
        say('penguin.path.short');
      }
      afterSpeech({ speech, later }, PAUSE_AFTER_SPLASH_MS, () => {
        board.reset();
        board.setRunning(false);
        if (paths.failsHere >= HINT_AFTER_FAILS && !board.hintShown) {
          board.showHint(paths.level.shortest);
          say('penguin.path.hint');
        }
        waiting = false;
      });
    });
  }

  function reachedGoal() {
    sound.correct();
    view.cheer();
    board.eat();
    say('penguin.path.goal');
    afterSpeech({ speech, later }, PAUSE_AFTER_GOAL_MS, () => {
      paths.next();
      if (paths.finished) {
        const result = paths.result();
        showResult({ ...result, stepChange: pathStepChange(result), messageKey: pathMessageKey(result) });
      } else {
        showPath();
      }
    });
  }

  // --- Shared ---------------------------------------------------------------------

  function select(target) {
    if (!playing || waiting) return;
    if (variant === 'where' && target.kind === 'item') return chooseItem(target.value);
    if (variant !== 'path') return;
    if (target.kind === 'arrow') return addCard(target.value);
    if (target.kind === 'undo') return removeCard();
    if (target.kind === 'go') return go();
  }

  function showResult(result) {
    playing = false;
    round = null;
    task = null;
    sceneView = null;
    paths = null;
    board = null;
    finishRound({ ...context, result });
  }

  // Stopping in the middle of a path round, after the first run, lowers the step.
  function recordStopEarly() {
    if (!playing || variant !== 'path' || !paths?.started) return;
    applyRoundResult(store, {
      profileId: profile.id,
      animal,
      result: { ...paths.result(), completed: false, star: false, stepChange: -1 },
      startStep: game.startStepForAge(age),
      maxStep: game.maxStep,
    });
  }

  function stop() {
    recordStopEarly();
    clearTimers();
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
    if (command.type === COMMANDS.DIRECTION) {
      if (variant === 'path') return select({ kind: 'arrow', value: directionFrom(command) });
      return view.moveFocus(command.x, command.z);
    }
    if (command.type === COMMANDS.UNDO) {
      if (variant === 'path') select({ kind: 'undo' });
      return;
    }
    if (command.type === COMMANDS.CONFIRM) {
      if (variant === 'path') return select({ kind: 'go' });
      const target = view.focusedTarget();
      if (target) select(target);
      return;
    }
    if (command.type === COMMANDS.SELECT) select(command.target);
  });

  startRound();
  return { stop };
}
