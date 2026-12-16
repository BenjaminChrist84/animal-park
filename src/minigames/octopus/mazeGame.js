// Runs the octopus maze: one maze per round. The child taps a cell in the octopus's
// row or column (it swims straight there) or uses the arrow keys; swimming against
// a wall is a mistake. Pearls must all be collected
// before the octopus can reach its mother at the goal.
// It only listens to commands, never to devices (docs/adr/0001-input-as-generic-commands.md).
import { COMMANDS } from '../../input/commands.js';
import { attachPointerInput } from '../../input/pointerInput.js';
import { finishRound } from '../finishRound.js';
import { renderMazeView } from '../../ui/maze.js';
import { createLevel, directionName } from './maze.js';
import { createMazeRun } from './run.js';
import { createMazeScene } from './scene.js';
import { STEP_SETTINGS } from './steps.js';

const PAUSE_BEFORE_RESULT_MS = 1600;

export function startMazeGame(context) {
  const { game, animal, profile, age, store, t, language, speech, sound, commands, show, onExit } = context;
  let level = null;
  let run = null;
  let view = null;
  let scene = null;
  let busy = false; // true while the octopus swims or bumps, so taps are ignored
  let warnedAboutWalls = false;
  let timer = null;

  function prompt() {
    return level.pearls.length > 0 ? t('octopus.task.pearls', { count: level.pearls.length }) : t('octopus.task.goal');
  }

  function startRound() {
    closeScene();
    const step = store.getStep(profile.id, animal) ?? game.startStepForAge(age);
    level = createLevel(STEP_SETTINGS[step]);
    run = createMazeRun(level);
    busy = false;
    warnedAboutWalls = false;
    view = renderMazeView({ t, animal, prompt: prompt(), pearls: level.pearls.length, onRepeat: () => speech.speak(prompt(), language), emit: commands.emit });
    view.setPearls(0);
    show(view.node);
    scene = createMazeScene(view.canvas, level);
    attachPointerInput(view.canvas, {
      pick: (ndc) => {
        const cell = scene?.pick(ndc);
        return cell ? { kind: 'cell', ...cell } : null;
      },
      emit: commands.emit,
    });
    speech.speak(prompt(), language);
  }

  // Swims up to `steps` cells straight in `direction`, stopping at a wall or the goal.
  async function swim(direction, steps = 1) {
    if (busy || !direction || run.finished) return;
    busy = true;
    for (let i = 0; i < steps; i++) {
      const from = run.position;
      const outcome = run.move(direction);

      if (outcome.kind === 'wall') {
        sound.wrong();
        if (!warnedAboutWalls) {
          warnedAboutWalls = true;
          view.say(t('octopus.wall'));
          speech.speak(t('octopus.wall'), language);
        }
        await scene.bump(from, direction);
        break;
      }
      if (outcome.kind !== 'moved') break;

      view.say('');
      await scene.swimTo(run.position);
      if (outcome.pearl) {
        sound.correct();
        const collected = level.pearls.length - run.pearlsLeft;
        await scene.collectPearl(outcome.pearl, view.pearlSlot(collected - 1));
        view.setPearls(collected);
      }
      if (outcome.finished) return celebrate();
      if (outcome.atGoal) {
        view.say(t('octopus.needPearls'));
        speech.speak(t('octopus.needPearls'), language);
        break;
      }
    }
    busy = false;
  }

  function celebrate() {
    scene.celebrate();
    sound.correct();
    view.say(t('octopus.home'), { happy: true });
    speech.speak(t('octopus.home'), language);
    timer = setTimeout(() => {
      const result = run.result(level.shortest);
      closeScene();
      finishRound({ ...context, result });
    }, PAUSE_BEFORE_RESULT_MS);
  }

  function closeScene() {
    scene?.dispose();
    scene = null;
  }

  function stop() {
    clearTimeout(timer);
    unsubscribe();
    closeScene();
    speech.stop();
    onExit();
  }

  const unsubscribe = commands.subscribe((command) => {
    if (command.type === COMMANDS.BACK) return stop();
    if (command.type === COMMANDS.DIRECTION && scene) return swim(directionName(command));

    if (command.type !== COMMANDS.SELECT) return;
    const { target } = command;
    if (target.kind === 'cell' && scene) {
      const { x, z } = run.position;
      // Only a cell in the same row or column is a move; the octopus does not find
      // the way around corners by itself, that is the child's puzzle.
      const dx = target.x - x;
      const dz = target.z - z;
      if ((dx === 0) !== (dz === 0)) swim(directionName({ x: Math.sign(dx), z: Math.sign(dz) }), Math.abs(dx + dz));
    }
    if (target.kind === 'action' && target.value === 'again') startRound();
    if (target.kind === 'action' && target.value === 'done') stop();
  });

  startRound();
  return { stop };
}
