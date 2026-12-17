// Runs the rooster's telling-the-time mini-game. A round plays one variant (the day,
// read the clock or set the clock, see steps.js) with tasksPerRound(age) tasks; the day
// (ordering many pictures) stops at MAX_DAY_TASKS so a round stays at 3–5 minutes.
// It only listens to commands, never to devices (docs/adr/0001-input-as-generic-commands.md):
//   select    choose an answer or a picture; drag a hand ({ kind: 'hand', hand, turn })
//   direction move the highlight between the answers; on the clock: left/right turn
//             the minute hand, up/down the hour hand
//   confirm   take the highlighted answer; on the clock: "done"
//   back      leave
import { COMMANDS } from '../../input/commands.js';
import { createRound, tasksPerRound } from '../round.js';
import { finishRound } from '../finishRound.js';
import { renderRoosterBoard, renderRoosterView } from '../../ui/rooster.js';
import { STEP_SETTINGS, pickVariant } from './steps.js';
import { createTask } from './tasks.js';
import { optionLabel, promptOf, wrongText } from './prompts.js';
import { dragHourHand, dragMinuteHand, stepHours, stepMinutes } from './hands.js';
import { afterSpeech } from '../afterSpeech.js';

const PAUSE_AFTER_CORRECT_MS = 1600;
const PAUSE_AFTER_WRONG_MS = 3200;
const PRAISE_KEYS = ['rooster.praise.1', 'rooster.praise.2', 'rooster.praise.3'];

const MAX_DAY_TASKS = 8;

export function taskCountFor(variant, age) {
  const count = tasksPerRound(age);
  return variant === 'day' ? Math.min(count, MAX_DAY_TASKS) : count;
}

export function startRoosterGame(context) {
  const { game, animal, profile, age, store, t, language, speech, sound, commands, show, onExit } = context;
  let settings = null;
  let variant = null;
  let round = null;
  let view = null;
  let board = null;
  let waiting = false; // true while feedback is shown, so input is ignored
  let focus = -1; // the answer highlighted by the arrow keys
  let placed = 0; // pictures of the day already in their slot
  let clockTime = 0; // where the hands of the clock to set stand
  let timer = null;

  const task = () => round.task;
  const speakTask = () => speech.speak(promptOf(t, task()), language);

  function startRound() {
    const step = store.getStep(profile.id, animal) ?? game.startStepForAge(age);
    settings = STEP_SETTINGS[step];
    variant = pickVariant(step);
    round = createRound({ taskCount: taskCountFor(variant, age), nextTask: () => createTask(variant, settings) });
    view = renderRoosterView({ t, animal, variant, onRepeat: speakTask, emit: commands.emit });
    show(view.node);
    showTask(true);
  }

  function showTask(first = false) {
    waiting = false;
    focus = -1;
    placed = 0;
    view.setProgress(round.index, round.taskCount);
    board = renderRoosterBoard({ t, task: task(), settings: settings[variant], labelOf: (value) => optionLabel(t, task(), value), emit: commands.emit });
    view.setBoard(board.node);
    if (variant === 'set') {
      clockTime = task().start;
      board.setTime(clockTime);
    }
    const text = promptOf(t, task());
    view.say(text);
    speech.speak(first ? `${t(`rooster.intro.${variant}`)} ${text}` : text, language);
  }

  function feedback(correct, current) {
    waiting = true;
    const text = correct ? t(PRAISE_KEYS[Math.floor(Math.random() * PRAISE_KEYS.length)]) : wrongText(t, current);
    if (correct) {
      sound.correct();
      view.crow();
    } else {
      sound.wrong();
      view.sorry();
    }
    view.say(text, correct ? 'happy' : 'sorry');
    speech.speak(text, language);
  }

  function next(correct) {
    afterSpeech({ speech, later: (ms, fn) => (timer = setTimeout(fn, ms)) }, correct ? PAUSE_AFTER_CORRECT_MS : PAUSE_AFTER_WRONG_MS, round.finished ? showResult : () => showTask());
  }

  function choose(value) {
    // Buttons carry strings; times are numbers.
    const answer = typeof task().answer === 'number' ? Number(value) : value;
    const current = task();
    const result = round.answer(answer);
    board.mark({ value: answer, answer: current.answer, correct: result.correct });
    feedback(result.correct, current);
    next(result.correct);
  }

  // The day in order: a right picture goes into the next slot; a wrong one wiggles,
  // counts as the task's mistake, and the child goes on.
  function tapCard(id) {
    const order = task().answer.split(',');
    if (id !== order[placed]) {
      round.miss();
      sound.wrong();
      board.shake(id);
      view.sorry();
      view.say(t('rooster.day.notYet'), 'sorry');
      speech.speak(t('rooster.day.notYet'), language);
      return;
    }
    board.place(id, placed);
    placed++;
    focus = -1;
    if (placed < order.length) {
      view.say(t(`rooster.activity.${id}`));
      speech.speak(t(`rooster.activity.${id}`), language);
      return;
    }
    board.finishOrder();
    const current = task();
    round.answer(current.answer);
    feedback(true, current);
    next(true);
  }

  function setClock(total) {
    clockTime = total;
    board.setTime(total);
  }

  function checkClock() {
    const current = task();
    const result = round.answer(clockTime);
    board.lockClock({ value: clockTime, answer: current.answer, correct: result.correct });
    feedback(result.correct, current);
    next(result.correct);
  }

  function moveFocus(delta) {
    const values = board.values();
    if (values.length === 0) return;
    focus = focus < 0 ? (delta > 0 ? 0 : values.length - 1) : (focus + delta + values.length) % values.length;
    board.focus(focus);
  }

  function select(value) {
    if (task().kind === 'order') tapCard(value);
    else choose(value);
  }

  function showResult() {
    finishRound({ ...context, result: round.result() });
    round = null;
    view = null;
    board = null;
    waiting = false;
  }

  function stop() {
    clearTimeout(timer);
    unsubscribe();
    speech.stop();
    onExit();
  }

  function onPlaying(command) {
    const { type } = command;
    const setting = variant === 'set';
    if (type === COMMANDS.SELECT) {
      const { target } = command;
      if (target.kind === 'choice' && !setting) select(target.value);
      if (target.kind === 'hand' && setting) {
        const { stepMinutes: step } = task();
        setClock(target.hand === 'hour' ? dragHourHand(clockTime, target.turn) : dragMinuteHand(clockTime, target.turn, step));
      }
    } else if (type === COMMANDS.DIRECTION) {
      if (setting) {
        if (command.x) setClock(stepMinutes(clockTime, Math.sign(command.x), task().stepMinutes));
        else if (command.z) setClock(stepHours(clockTime, -Math.sign(command.z)));
      } else {
        moveFocus(command.x || command.z);
      }
    } else if (type === COMMANDS.CONFIRM) {
      if (setting) checkClock();
      else if (focus >= 0) select(board.values()[focus]);
    }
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
    if (!waiting && !round.finished) onPlaying(command);
  });

  startRound();
  return { stop };
}
