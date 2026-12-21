// Runs the beaver's puzzle game: the beaver builds pictures with the child. The
// child taps a piece in the tray, then its place in the frame, or drags the piece there
// (the view sends the same two commands). A wrong place is one
// mistake and the piece goes back; after two wrong tries with the same piece its
// place lights up. A round is one to three pictures (see steps.js); finishing them
// all completes the round and earns a star. Mistakes only move the step (the rabbit's rule).
// It only listens to commands, never to devices (docs/adr/0001-input-as-generic-commands.md):
//   select   a piece ({ kind: 'piece', value }) or a place ({ kind: 'place', value })
//   direction / confirm   move the keyboard focus between pieces and places and tap the focused one
//   back     leave the game (in the middle of a round it counts as stopping early)
import { COMMANDS } from '../../input/commands.js';
import { finishRound } from '../finishRound.js';
import { applyRoundResult } from '../progress.js';
import { renderBeaverGame } from '../../ui/beaver.js';
import { pictureById } from './pictures.js';
import { createPuzzleRound } from './puzzle.js';
import { afterSpeech } from '../afterSpeech.js';

const PAUSE_AFTER_PICTURE_MS = 3200;
const PRAISE_KEYS = ['beaver.right.1', 'beaver.right.2', 'beaver.right.3'];

export function startBeaverGame(context) {
  const { game, animal, profile, age, store, t, language, speech, sound, commands, show, onExit } = context;
  let round = null;
  let view = null;
  let waiting = false; // true while a finished picture is shown, so taps are ignored
  let promptText = '';
  let pickedOnce = false; // "where does it go?" is said only at the first pick of a round
  const timers = new Set();

  const later = (ms, fn) => {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  };

  // `spoken` may say more than is shown (the box hint: the box picture shows it already).
  function prompt(text, spoken = text) {
    promptText = spoken;
    view.setPrompt(text);
    speech.speak(spoken, language);
  }
  const speakPrompt = () => promptText && speech.speak(promptText, language);

  function say(key, params, { speak = true } = {}) {
    view.say(t(key, params));
    if (speak) speech.speak(t(key, params), language);
  }

  function startRound() {
    const step = store.getStep(profile.id, animal) ?? game.startStepForAge(age);
    round = createPuzzleRound({ step });
    const { cols, rows, preview } = round.settings;
    waiting = false;
    pickedOnce = false;
    view?.destroy();
    view = renderBeaverGame({ t, cols, rows, preview, onRepeat: speakPrompt, emit: commands.emit });
    show(view.node);
    showPuzzle();
    const intro = t('beaver.intro');
    prompt(intro, preview > 0 ? intro : `${intro} ${t('beaver.boxHint')}`);
  }

  function showPuzzle() {
    const { puzzle, index, puzzleCount } = round;
    view.setPuzzle({ picture: pictureById(puzzle.picture), edges: puzzle.edges, order: puzzle.tray, index, total: puzzleCount });
    view.say('');
  }

  function pickPiece(piece, viaKeyboard) {
    const outcome = round.select(piece);
    if (!outcome) return;
    view.setSelected(round.selected, round.helpPlace);
    view.say('');
    if (outcome !== 'selected') return;
    if (round.helpPlace !== null) say('beaver.help');
    else if (!pickedOnce) say('beaver.picked');
    pickedOnce = true;
    if (viaKeyboard) view.focusFirst('place');
  }

  function putOnPlace(place, viaKeyboard) {
    const piece = round.selected;
    const outcome = round.place(place);
    if (!outcome) return;
    if (outcome === 'noPiece') {
      view.nudgeTray();
      say('beaver.pickFirst');
      return;
    }
    view.setSelected(null);
    if (outcome === 'wrong') {
      view.placeWrong(piece, place);
      view.wiggle();
      sound.wrong();
      say('beaver.wrong');
      if (viaKeyboard) view.focusFirst('piece');
      return;
    }
    view.placeRight(piece);
    sound.correct();
    view.cheer();
    if (outcome === 'right') {
      speech.stop();
      say(PRAISE_KEYS[Math.floor(Math.random() * PRAISE_KEYS.length)], undefined, { speak: false });
      if (viaKeyboard) view.focusFirst('piece');
      return;
    }
    // The picture is done.
    waiting = true;
    view.complete();
    say('beaver.done', { picture: t(pictureById(round.puzzle.picture).nameKey) });
    afterSpeech({ speech, later }, PAUSE_AFTER_PICTURE_MS, () => {
      if (outcome === 'roundDone') return showResult();
      round.nextPuzzle();
      showPuzzle();
      prompt(t('beaver.next'));
      waiting = false;
    });
  }

  function select(target, keyboard = false) {
    if (!round || waiting) return;
    const viaKeyboard = keyboard || Boolean(target.viaKeyboard);
    if (target.kind === 'piece') pickPiece(target.value, viaKeyboard);
    if (target.kind === 'place') putOnPlace(target.value, viaKeyboard);
  }

  function showResult() {
    const result = round.result();
    round = null;
    waiting = false;
    view.destroy();
    finishRound({ ...context, result });
  }

  // Stopping in the middle of a round (after the first tap) lowers the step.
  function recordStopEarly() {
    if (!round || round.completed || !round.started) return;
    applyRoundResult(store, {
      profileId: profile.id,
      animal,
      result: { ...round.result(), completed: false, star: false, stepChange: -1 },
      startStep: game.startStepForAge(age),
      maxStep: game.maxStep,
    });
  }

  function stop() {
    recordStopEarly();
    for (const id of timers) clearTimeout(id);
    timers.clear();
    unsubscribe();
    view?.destroy();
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
    if (command.type === COMMANDS.DIRECTION) return view.moveFocus(command.x, command.z);
    if (command.type === COMMANDS.CONFIRM) {
      const target = view.focusedTarget();
      if (target) select(target, true);
      return;
    }
    if (command.type === COMMANDS.SELECT) select(command.target);
  });

  startRound();
  return { stop };
}
