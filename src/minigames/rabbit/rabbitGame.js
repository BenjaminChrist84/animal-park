// Runs the rabbit's jump-and-run. First a map of the five courses; a course opens
// when the one before it is finished, and finished ones can be played again. In a
// course the rabbit runs by itself; a tap jumps, holding jumps higher. A trap or a
// hole sends it back to the last flag and counts as a mistake. One run is a round.
// It only listens to commands, never to devices (docs/adr/0001-input-as-generic-commands.md):
//   select    a course on the map, or a button on the result card
//   direction on the map: choose a course; in a course: up jumps
//   confirm   on the map: play the chosen course; in a course: jump (or start)
//   release   in a course: stop holding the jump
//   back      leave the course (counts as stopping early) or the game
import { COMMANDS } from '../../input/commands.js';
import { attachPressInput } from '../../input/pressInput.js';
import { finishRound } from '../finishRound.js';
import { applyRoundResult } from '../progress.js';
import { renderRabbitDetail, renderRabbitMap, renderRabbitRun } from '../../ui/rabbit.js';
import { COURSE_COUNT, buildCourse } from './courses.js';
import { DT } from './physics.js';
import { createRun, runResult, stepRun } from './run.js';
import { STEP_SETTINGS, timerSeconds } from './steps.js';
import { courseCard, courseRoundResult, suggestedCourse } from './progress.js';
import { createRenderer } from './art/renderer.js';

const GOAL_PAUSE_MS = 2400;
const TIME_UP_PAUSE_MS = 2000;
const BLOCKED_HINT_S = 1.2;
const MAX_FRAME_S = 0.1;

const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

export function startRabbitGame(context) {
  const { game, animal, profile, age, store, t, language, speech, sound, commands, show, onExit } = context;
  let mode = 'map'; // map | run | result
  let map = null;
  let focus = 1;
  let lastResult = null; // { number, completed } of the run shown on the result card
  let justOpened = null; // a course opened by the last run, announced on the map

  // The running course.
  let course = null;
  let run = null;
  let view = null;
  let renderer = null;
  let frameId = 0;
  let lastFrame = 0;
  let carry = 0;
  let pressQueued = false;
  let held = false;
  let paused = false;
  let blockedFor = 0;
  let hinted = false;
  let endTimer = null;
  let resizeObserver = null;

  const step = () => store.getStep(profile.id, animal) ?? game.startStepForAge(age);
  const records = () => store.getCourses(profile.id, animal);
  const carrotTotal = (number) => buildCourse(number, 1).carrots.length;

  // --- The map ---------------------------------------------------------------------

  function showMap() {
    closeRun();
    mode = 'map';
    const saved = records();
    const cards = Array.from({ length: COURSE_COUNT }, (_, i) => courseCard(saved, i + 1, COURSE_COUNT, carrotTotal(i + 1)));
    const suggested = suggestedCourse(saved, COURSE_COUNT);
    focus = suggested;
    const prompt = justOpened ? t('rabbit.map.opened', { number: justOpened }) : t('rabbit.map.prompt');
    justOpened = null;
    map = renderRabbitMap({ t, cards, suggested, onRepeat: () => speech.speak(prompt, language), emit: commands.emit });
    map.cards = cards;
    show(map.node);
    speech.speak(prompt, language);
  }

  function moveFocus(delta) {
    const open = map.cards.filter((c) => c.open).length;
    focus = Math.min(open, Math.max(1, focus + delta));
    map.focus(focus);
  }

  // --- A course ------------------------------------------------------------------------

  function startCourse(number) {
    closeRun();
    mode = 'run';
    const current = step();
    course = buildCourse(number, current);
    const timer = timerSeconds(course.goalX, current);
    run = createRun(course, { speed: STEP_SETTINGS[current].speed, timer });
    view = renderRabbitRun({ t, number, totalCarrots: course.carrots.length, timer, emit: commands.emit });
    show(view.node);
    renderer = createRenderer(view.canvas, course, { reducedMotion: calm() });
    fit();
    resizeObserver = new ResizeObserver(fit);
    resizeObserver.observe(view.node);
    attachPressInput(view.canvas, { emit: commands.emit });
    document.addEventListener('visibilitychange', onVisibility);
    pressQueued = false;
    held = false;
    paused = false;
    blockedFor = 0;
    hinted = false;
    view.setTime(timer);
    view.say(t('rabbit.ready'));
    const name = t(`rabbit.course.${number}`);
    speech.speak(t(timer === null ? 'rabbit.intro' : 'rabbit.introTimer', { course: name }), language);
    lastFrame = performance.now();
    carry = 0;
    frameId = requestAnimationFrame(frame);
  }

  function fit() {
    if (!view || !renderer) return;
    const box = view.node.getBoundingClientRect();
    if (box.width > 0 && box.height > 0) renderer.resize(box.width, box.height);
  }

  function frame(now) {
    frameId = requestAnimationFrame(frame);
    const elapsed = Math.min(MAX_FRAME_S, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    if (!paused) {
      carry += elapsed;
      while (carry >= DT) {
        carry -= DT;
        const events = stepRun(course, run, { pressed: pressQueued, held });
        pressQueued = false;
        if (events.length > 0) react(events);
      }
      watchBlocked(elapsed);
      view.setTime(run.timeLeft);
    }
    renderer.draw(run, now / 1000);
  }

  function react(events) {
    renderer.react(events, run);
    for (const event of events) {
      if (event === 'start') {
        view.say(null);
        speech.stop();
      } else if (event === 'jump') sound.jump();
      else if (event === 'carrot') {
        sound.carrot();
        view.setCarrots(run.carrotCount);
      } else if (event === 'checkpoint') sound.checkpoint();
      else if (event === 'ouch' || event === 'fall') sound.ouch();
      else if (event === 'goal') {
        sound.goal();
        view.say(t('rabbit.goal'));
        speech.speak(t('rabbit.goal'), language);
        endTimer = setTimeout(finish, GOAL_PAUSE_MS);
      } else if (event === 'timeUp') {
        sound.wrong();
        view.say(t('rabbit.timeUp'));
        speech.speak(t('rabbit.timeUp'), language);
        endTimer = setTimeout(finish, TIME_UP_PAUSE_MS);
      }
    }
  }

  // A child who waits in front of a ledge gets a friendly hint, once per run.
  function watchBlocked(elapsed) {
    if (run.phase !== 'running' || !run.body.blocked) {
      if (blockedFor > 0 && !paused && run.phase === 'running') view.say(null);
      blockedFor = 0;
      return;
    }
    blockedFor += elapsed;
    if (blockedFor >= BLOCKED_HINT_S && !hinted) {
      hinted = true;
      view.say(t('rabbit.hint.jump'), { small: true });
      speech.speak(t('rabbit.hint.jump'), language);
    }
  }

  // The tab went to the background: stop, and wait for a tap when it is back.
  function onVisibility() {
    if (!run || mode !== 'run') return;
    if (document.hidden) {
      cancelAnimationFrame(frameId);
      frameId = 0;
      if (run.phase !== 'ready' && run.phase !== 'goal' && run.phase !== 'timeUp') {
        paused = true;
        view.say(t('rabbit.paused'));
      }
    } else if (!frameId) {
      lastFrame = performance.now();
      frameId = requestAnimationFrame(frame);
    }
  }

  function press() {
    if (paused) {
      paused = false;
      view.say(null);
      lastFrame = performance.now();
      return;
    }
    pressQueued = true;
    held = true;
  }

  function finish() {
    endTimer = null;
    const { completed, mistakes, carrots } = runResult(run);
    const number = course.number;
    const total = course.carrots.length;
    const before = records()[number];
    const saved = completed ? store.saveCourse(profile.id, animal, number, { done: true, carrots }) : { firstDone: false, newBest: false };
    const golden = completed && carrots >= total;
    if (saved.firstDone && number < COURSE_COUNT) justOpened = number + 1;
    const result = {
      ...courseRoundResult({ completed, mistakes, firstDone: saved.firstDone }),
      messageKey: !completed ? 'rabbit.result.timeUp' : saved.firstDone ? 'rabbit.result.star' : 'rabbit.result.again',
      againKey: completed ? 'rabbit.toMap' : 'game.playAgain',
    };
    closeRun();
    mode = 'result';
    lastResult = { number, completed };
    const detail = completed
      ? renderRabbitDetail({ t, carrots, total, newBest: saved.newBest && (before?.bestCarrots ?? 0) > 0, golden: golden && (before?.bestCarrots ?? 0) < total })
      : null;
    finishRound({ ...context, result, detail });
  }

  // Stopping in the middle of a course counts like a run that was not finished.
  function quitCourse() {
    const started = run && run.phase !== 'ready';
    if (started) {
      applyRoundResult(store, {
        profileId: profile.id,
        animal,
        result: { completed: false, mistakes: run.mistakes, total: 1, star: false, stepChange: -1 },
        startStep: game.startStepForAge(age),
        maxStep: game.maxStep,
      });
    }
    showMap();
  }

  function closeRun() {
    cancelAnimationFrame(frameId);
    frameId = 0;
    clearTimeout(endTimer);
    endTimer = null;
    resizeObserver?.disconnect();
    resizeObserver = null;
    document.removeEventListener('visibilitychange', onVisibility);
    renderer = null;
    view = null;
    run = null;
    course = null;
  }

  function stop() {
    closeRun();
    unsubscribe();
    speech.stop();
    onExit();
  }

  const unsubscribe = commands.subscribe((command) => {
    const { type } = command;
    if (mode === 'run') {
      const ending = run.phase === 'goal' || run.phase === 'timeUp';
      if (type === COMMANDS.BACK) {
        if (!ending) quitCourse();
      } else if (type === COMMANDS.CONFIRM || (type === COMMANDS.DIRECTION && command.z < 0)) {
        if (!ending) press();
      } else if (type === COMMANDS.RELEASE) held = false;
      return;
    }
    if (type === COMMANDS.BACK) return stop();
    if (mode === 'map') {
      if (type === COMMANDS.DIRECTION) return moveFocus(command.x !== 0 ? command.x : command.z);
      if (type === COMMANDS.CONFIRM) return startCourse(focus);
      if (type === COMMANDS.SELECT && command.target.kind === 'course') return startCourse(command.target.number);
      return;
    }
    // The result card.
    if (type === COMMANDS.SELECT && command.target.kind === 'action') {
      if (command.target.value === 'done') stop();
      else if (lastResult.completed) showMap();
      else startCourse(lastResult.number);
    }
  });

  showMap();
  return { stop };
}
