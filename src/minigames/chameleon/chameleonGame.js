// Runs the chameleon's colours mini-game. Each round picks one variant (see steps.js)
// and asks tasksPerRound(age) tasks of it; finding tasks need many taps each, so that
// variant asks at most MAX_FIND_TASKS. A task goes on until it is solved; every
// wrong tap counts as the task's mistake, at most once per task (round.miss()).
// A round without mistakes gives a star.
// It only listens to commands, never to devices (docs/adr/0001-input-as-generic-commands.md).
import { COMMANDS } from '../../input/commands.js';
import { createRound, tasksPerRound } from '../round.js';
import { finishRound } from '../finishRound.js';
import { renderChameleonTask } from '../../ui/chameleon.js';
import { mixOf } from './colors.js';
import { createTask, pickVariant } from './tasks.js';
import { afterSpeech } from '../afterSpeech.js';

const PAUSE_AFTER_SOLVED_MS = 1800;
const PAUSE_AFTER_WRONG_MIX_MS = 1300;
const PAUSE_BEFORE_MIX_MS = 450;

// The names behind the ids in a task's params: colours, places and things.
function namedParams(t, params) {
  const named = {};
  for (const [name, id] of Object.entries(params)) {
    const kind = name.replace(/[AB]$/, '');
    named[name] = t(`chameleon.${kind}.${id}`);
  }
  return named;
}

const MAX_FIND_TASKS = 8;

export function taskCountFor(variant, age) {
  const count = tasksPerRound(age);
  return variant === 'find' ? Math.min(count, MAX_FIND_TASKS) : count;
}

export function startChameleonGame(context) {
  const { game, animal, profile, age, store, t, language, speech, sound, commands, show, onExit } = context;
  let round = null;
  let view = null;
  let waiting = false; // true while a solved task is shown, so taps are ignored
  const timers = new Set();
  // State of the current task.
  let picked = []; // mixing: the paints chosen so far
  let brush = null; // painting: the chosen colour
  let done = new Set(); // finding: found items; painting: goals painted

  const later = (ms, fn) => {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  };

  const promptText = () => t(round.task.promptKey, namedParams(t, round.task.params));
  const speakPrompt = () => speech.speak(promptText(), language);

  function startRound() {
    const step = store.getStep(profile.id, animal) ?? game.startStepForAge(age);
    const variant = pickVariant(step);
    round = createRound({ taskCount: taskCountFor(variant, age), nextTask: () => createTask(variant, step) });
    showTask();
  }

  function showTask() {
    waiting = false;
    picked = [];
    brush = null;
    done = new Set();
    view = renderChameleonTask({
      t,
      task: round.task,
      index: round.index,
      total: round.taskCount,
      prompt: promptText(),
      onRepeat: speakPrompt,
      emit: commands.emit,
    });
    show(view.node);
    speakPrompt();
  }

  function cheer(textKey) {
    waiting = true;
    sound.correct();
    view.say(t(textKey));
    speech.speak(t(textKey), language);
    round.answer(round.task.answer);
    afterSpeech({ speech, later }, PAUSE_AFTER_SOLVED_MS, round.finished ? showResult : showTask);
  }

  function slip(textKey, { repeatPrompt = false } = {}) {
    round.miss();
    sound.wrong();
    view.say(t(textKey));
    speech.speak(repeatPrompt ? `${t(textKey)} ${promptText()}` : t(textKey), language);
  }

  // Hiding: one colour, or two paints to mix.
  function chooseColorToHide(color) {
    const task = round.task;
    if (!task.mix) {
      const ok = color === task.answer;
      view.tryColor(color, ok);
      return ok ? cheer('chameleon.hidden') : slip('chameleon.seen');
    }
    if (picked.length >= 2) return;
    view.say('');
    picked = picked.includes(color) ? picked.filter((c) => c !== color) : [...picked, color];
    view.setMixSlots(picked);
    if (picked.length < 2) return;
    waiting = true;
    later(PAUSE_BEFORE_MIX_MS, () => {
      const ok = [...picked].sort().join('+') === task.answer;
      view.showMix(mixOf(...picked), ok);
      if (ok) return cheer('chameleon.hidden');
      slip('chameleon.mixWrong');
      afterSpeech({ speech, later }, PAUSE_AFTER_WRONG_MIX_MS, () => {
        picked = [];
        view.clearMix();
        waiting = false;
      });
    });
  }

  function tapItem(i) {
    const task = round.task;
    if (done.has(i)) return;
    if (!task.colors.includes(task.items[i].color)) {
      view.wrongItem(i);
      return slip('chameleon.otherColor');
    }
    done.add(i);
    view.found(i);
    const all = task.items.filter((item) => task.colors.includes(item.color)).length;
    if (done.size === all) cheer('chameleon.found');
    else sound.correct();
  }

  function tapArea(thing) {
    const task = round.task;
    if (!brush) {
      sound.blocked();
      view.say(t('chameleon.pickColor'));
      speech.speak(t('chameleon.pickColor'), language);
      return;
    }
    const goal = task.goals.find((g) => g.thing === thing);
    if (goal && done.has(thing)) return;
    const ok = Boolean(goal) && goal.color === brush;
    view.paintArea(thing, brush, ok);
    if (!ok) return slip('chameleon.paintWrong', { repeatPrompt: true });
    done.add(thing);
    if (done.size === task.goals.length) cheer('chameleon.painted');
    else sound.correct();
  }

  function select(target) {
    const task = round?.task;
    if (!task || waiting) return;
    if (target.kind === 'color' && task.variant === 'camouflage') return chooseColorToHide(target.value);
    if (target.kind === 'color' && task.variant === 'paint') {
      brush = target.value;
      view.setBrush(brush);
      view.say('');
      return;
    }
    if (target.kind === 'item' && task.variant === 'find') return tapItem(target.value);
    if (target.kind === 'area' && task.variant === 'paint') return tapArea(target.value);
  }

  function showResult() {
    finishRound({ ...context, result: round.result() });
    round = null;
    view = null;
    waiting = false;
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
      if (target) select(target);
      return;
    }
    if (command.type === COMMANDS.SELECT) select(command.target);
  });

  startRound();
  return { stop };
}
