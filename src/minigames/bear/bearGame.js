// Runs the bear's Connect Four: the child (red) starts, then child and bear take turns.
// The child taps a column, or chooses one with the arrow keys and drops with Enter.
// A win gives a star; a draw keeps the step; a loss makes the next game easier.
// It only listens to commands, never to devices (docs/adr/0001-input-as-generic-commands.md).
import { COMMANDS } from '../../input/commands.js';
import { attachPointerInput } from '../../input/pointerInput.js';
import { finishRound } from '../finishRound.js';
import { renderBearView } from '../../ui/bear.js';
import { createBoard } from './board.js';
import { bearThreats, chooseBearColumn } from './ai.js';
import { createBearScene } from './scene.js';
import { STEP_SETTINGS } from './steps.js';

const BEAR_THINKS_MS = 700;
const PAUSE_BEFORE_RESULT_MS = 2200;

export function startBearGame(context) {
  const { game, animal, profile, age, store, t, language, speech, sound, commands, show, onExit } = context;
  let settings = null;
  let board = null;
  let view = null;
  let scene = null;
  let turn = 'child'; // 'child' | 'bear' | 'over'
  let hover = 0;
  const timers = new Set();

  const later = (ms) => new Promise((resolve) => {
    const id = setTimeout(() => {
      timers.delete(id);
      resolve();
    }, ms);
    timers.add(id);
  });

  const prompt = () => t(settings.connect === 3 ? 'bear.task.three' : 'bear.task.four');

  function startRound() {
    closeScene();
    const step = store.getStep(profile.id, animal) ?? game.startStepForAge(age);
    settings = STEP_SETTINGS[step];
    board = createBoard(settings);
    turn = 'child';
    hover = Math.floor(settings.columns / 2);
    view = renderBearView({ t, animal, prompt: prompt(), onRepeat: () => speech.speak(prompt(), language), emit: commands.emit });
    show(view.node);
    scene = createBearScene(view.canvas, settings);
    scene.showHover(hover);
    view.setTurn('child');
    view.say(t('bear.yourTurn'));
    attachPointerInput(view.canvas, {
      pick: (ndc) => {
        const column = scene?.pick(ndc);
        return column === null || column === undefined ? null : { kind: 'column', column };
      },
      emit: commands.emit,
    });
    speech.speak(prompt(), language);
  }

  // Drops a disc and tells whether the game is over: 'win', 'draw' or null.
  async function place(column, player) {
    const row = board.drop(column, player);
    await scene.drop(column, row, player);
    const line = board.lineThrough(column, row);
    if (line) {
      scene.showLine(line);
      return 'win';
    }
    return board.isFull() ? 'draw' : null;
  }

  async function childPlays(column) {
    if (turn !== 'child') return;
    if (!board.canDrop(column)) {
      sound.blocked();
      scene.shakeColumn(column);
      return;
    }
    turn = 'bear';
    view.say('');
    scene.showHover(column, false);
    const childEnd = await place(column, 'child');
    if (childEnd) return end(childEnd === 'win' ? 'win' : 'draw');

    view.say(t('bear.turn'));
    view.setTurn('bear');
    scene.setBearThinking(true);
    await later(BEAR_THINKS_MS);
    if (!scene) return;
    scene.setBearThinking(false);
    const bearEnd = await place(chooseBearColumn(board, settings), 'bear');
    if (bearEnd) return end(bearEnd === 'win' ? 'lose' : 'draw');

    turn = 'child';
    view.setTurn('child');
    scene.showHover(board.canDrop(hover) ? hover : board.validColumns()[0]);
    // On the easy steps the bear warns when it could win with its next disc.
    const warning = settings.hints && bearThreats(board).length > 0;
    view.say(warning ? t('bear.hint') : t('bear.yourTurn'));
    if (warning) speech.speak(t('bear.hint'), language);
  }

  async function end(outcome) {
    turn = 'over';
    if (outcome === 'win') sound.correct();
    else if (outcome === 'lose') sound.wrong();
    scene?.celebrate(outcome);
    view.setTurn(outcome === 'win' ? 'child' : outcome === 'lose' ? 'bear' : null);
    view.say(t(`bear.end.${outcome}`));
    speech.speak(t(`bear.end.${outcome}`), language);
    await later(PAUSE_BEFORE_RESULT_MS);
    if (!scene) return;
    closeScene();
    finishRound({
      ...context,
      result: {
        completed: outcome === 'win',
        mistakes: outcome === 'win' ? 0 : 1,
        total: 1,
        keepStep: outcome === 'draw',
        messageKey: `bear.result.${outcome}`,
      },
    });
  }

  function moveHover(dx) {
    if (turn !== 'child') return;
    hover = Math.min(settings.columns - 1, Math.max(0, hover + dx));
    scene.showHover(hover);
  }

  function closeScene() {
    scene?.dispose();
    scene = null;
  }

  function stop() {
    for (const id of timers) clearTimeout(id);
    timers.clear();
    unsubscribe();
    closeScene();
    speech.stop();
    onExit();
  }

  const unsubscribe = commands.subscribe((command) => {
    if (command.type === COMMANDS.BACK) return stop();
    if (!scene) {
      // On the result screen only its buttons count.
      if (command.type === COMMANDS.SELECT && command.target.kind === 'action') {
        if (command.target.value === 'again') startRound();
        if (command.target.value === 'done') stop();
      }
      return;
    }
    if (command.type === COMMANDS.DIRECTION && command.x !== 0) return moveHover(command.x);
    if (command.type === COMMANDS.CONFIRM) return childPlays(hover);
    if (command.type === COMMANDS.SELECT && command.target.kind === 'column') {
      hover = command.target.column;
      childPlays(hover);
    }
  });

  startRound();
  return { stop };
}
