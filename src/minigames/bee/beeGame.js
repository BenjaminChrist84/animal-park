// Runs the bee's shapes mini-game. Every round picks one variant at random (see steps.js)
// and has as many tasks as a quiz round, except that building pictures (many pieces each)
// stops at MAX_BUILD_TASKS. Pieces are laid by tapping a piece and then its
// place, by dragging, or with the arrow keys and Enter; a piece in the wrong place counts
// as the task's mistake, and the child goes on. Questions have one try, as in a quiz.
// It only listens to commands, never to devices (docs/adr/0001-input-as-generic-commands.md).
import { COMMANDS } from '../../input/commands.js';
import { createRound, tasksPerRound } from '../round.js';
import { finishRound } from '../finishRound.js';
import { renderBeeView } from '../../ui/bee.js';
import { pickVariant } from './steps.js';
import { createBeeTask, createPlacement } from './tasks.js';
import { afterSpeech } from '../afterSpeech.js';

const PAUSE_AFTER_CORRECT_MS = 1400;
const PAUSE_AFTER_WRONG_MS = 2600;
const PAUSE_AFTER_COMPLETE_MS = 2000;
const PRAISE_KEYS = ['bee.praise.1', 'bee.praise.2', 'bee.praise.3'];

const MAX_BUILD_TASKS = 6;

export function taskCountFor(variant, age) {
  const count = tasksPerRound(age);
  return variant === 'build' ? Math.min(count, MAX_BUILD_TASKS) : count;
}

export function startBeeGame(context) {
  const { game, animal, profile, age, store, t, language, speech, sound, commands, show, onExit } = context;
  let variant = null;
  let round = null;
  let view = null;
  let placement = null;
  let selected = null; // id of the piece in hand
  let waiting = false; // true while feedback is shown, so input is ignored
  let tipGiven = false;
  let keyboard = false; // focus is only shown once the keyboard is used
  let zone = 'pieces'; // 'pieces' | 'slots' | 'options'
  let focusIndex = 0;
  let results = []; // per task: true without mistake, false with one
  let mistakesBefore = 0;
  let timer = null;

  const task = () => round.task;

  function startRound() {
    const step = store.getStep(profile.id, animal) ?? game.startStepForAge(age);
    variant = pickVariant(variant);
    round = createRound({ taskCount: taskCountFor(variant, age), nextTask: () => createBeeTask(variant, step) });
    results = [];
    tipGiven = false;
    view = renderBeeView({ t, total: round.taskCount, onRepeat: speakPrompt, emit: commands.emit });
    show(view.node);
    showTask();
  }

  function promptText() {
    const { promptKey, params } = task();
    const words = { ...params };
    if (params.object) words.object = t(`bee.object.${params.object}`);
    if (params.picture) words.picture = t(`bee.picture.${params.picture}`);
    return t(promptKey, words);
  }

  function speakPrompt() {
    if (round && !round.finished) speech.speak(promptText(), language);
  }

  function showTask() {
    waiting = false;
    selected = null;
    mistakesBefore = round.mistakes;
    const current = task();
    placement = current.kind === 'choice' ? null : createPlacement(current);
    zone = placement ? 'pieces' : 'options';
    focusIndex = 0;
    view.showTask({ task: current, prompt: promptText() });
    view.setProgress(round.index, results);
    showFocus();
    // The first board or picture of a round also explains how to lay the pieces.
    if (placement && !tipGiven) {
      tipGiven = true;
      speech.speak(`${promptText()} ${t('bee.tip.tap')}`, language);
    } else speakPrompt();
  }

  // --- laying pieces -----------------------------------------------------------

  function pickPiece(id) {
    if (!placement || placement.isPlaced(id)) return;
    selected = id;
    view.setSelected(id);
    view.say('');
    const piece = task().pieces.find((p) => p.id === id);
    speech.speak(t(`bee.shape.${piece.shape}`), language);
    zone = 'slots';
    focusIndex = 0;
    showFocus();
  }

  function pickSlot(index) {
    if (!placement || placement.isFilled(index)) return;
    if (!selected) {
      view.nudgeTray();
      view.say(t('bee.pickFirst'));
      speech.speak(t('bee.pickFirst'), language);
      return;
    }
    const outcome = placement.place(selected, index);
    if (outcome === 'busy') return sound.blocked();
    if (outcome === 'wrong') {
      round.miss();
      sound.wrong();
      view.rejectPiece(selected, index);
      view.say(t('bee.notHere'));
      speech.speak(t('bee.notHere'), language);
      return;
    }
    sound.correct();
    view.placePiece(selected, index);
    view.say('');
    selected = null;
    zone = 'pieces';
    focusIndex = 0;
    showFocus();
    if (placement.done) completeTask();
  }

  function completeTask() {
    waiting = true;
    const message = t(task().kind === 'sort' ? 'bee.boardDone' : 'bee.buildDone');
    round.answer('done');
    results.push(round.mistakes === mistakesBefore);
    view.setProgress(-1, results);
    view.celebrate();
    view.say(message);
    sound.star();
    speech.speak(message, language);
    afterSpeech({ speech, later: (ms, fn) => (timer = setTimeout(fn, ms)) }, PAUSE_AFTER_COMPLETE_MS, next);
  }

  // --- questions -----------------------------------------------------------------

  function answer(value) {
    const { correct, answer: right } = round.answer(value);
    waiting = true;
    results.push(correct);
    view.setProgress(-1, results);
    view.showChoice({ value, answer: right, correct });
    const message = correct ? t(PRAISE_KEYS[Math.floor(Math.random() * PRAISE_KEYS.length)]) : t('bee.wrong');
    view.say(message);
    if (correct) sound.correct();
    else sound.wrong();
    speech.speak(message, language);
    afterSpeech({ speech, later: (ms, fn) => (timer = setTimeout(fn, ms)) }, correct ? PAUSE_AFTER_CORRECT_MS : PAUSE_AFTER_WRONG_MS, next);
  }

  function next() {
    timer = null;
    if (!round.finished) return showTask();
    const result = round.result();
    round = null;
    view = null;
    finishRound({ ...context, result });
  }

  // --- keyboard focus ------------------------------------------------------------

  function focusTargets() {
    if (zone === 'options') return task().options.map((value) => ({ kind: 'choice', value }));
    if (zone === 'slots') return placement.emptySlots().map((index) => ({ kind: 'slot', index }));
    return placement.freePieces().map((piece) => ({ kind: 'piece', id: piece.id }));
  }

  function showFocus() {
    if (!keyboard || !view) return;
    const targets = focusTargets();
    focusIndex = (focusIndex + targets.length) % Math.max(1, targets.length);
    view.setFocus(targets[focusIndex] ?? null);
  }

  function move({ x, z }) {
    keyboard = true;
    // Up and down switch between the pieces and their places while a piece is in hand.
    if (z !== 0 && zone !== 'options' && selected) {
      zone = zone === 'pieces' ? 'slots' : 'pieces';
      focusIndex = 0;
    } else focusIndex += x !== 0 ? x : z;
    showFocus();
  }

  function confirm() {
    keyboard = true;
    const target = focusTargets()[focusIndex];
    if (target) handleSelect(target);
    else showFocus();
  }

  function handleSelect(target) {
    if (target.kind === 'piece') pickPiece(target.id);
    else if (target.kind === 'slot') pickSlot(target.index);
    else if (target.kind === 'choice' && !placement) answer(target.value);
  }

  // --- leaving -------------------------------------------------------------------

  function stop() {
    clearTimeout(timer);
    unsubscribe();
    speech.stop();
    onExit();
  }

  const unsubscribe = commands.subscribe((command) => {
    if (command.type === COMMANDS.BACK) return stop();
    if (!round) {
      // On the result screen only its buttons count.
      if (command.type === COMMANDS.SELECT && command.target.kind === 'action') {
        if (command.target.value === 'again') startRound();
        if (command.target.value === 'done') stop();
      }
      return;
    }
    if (waiting) return;
    if (command.type === COMMANDS.DIRECTION) return move(command);
    if (command.type === COMMANDS.CONFIRM) return confirm();
    if (command.type === COMMANDS.SELECT) handleSelect(command.target);
  });

  startRound();
  return { stop };
}
