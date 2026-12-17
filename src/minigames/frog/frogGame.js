// Runs the frog's tune game, like "Simon says": the big frog plays a tune on the
// little frogs, and the child taps them in the same order. Each right repeat makes
// the tune one tone longer, until the target length of the difficulty step is
// reached; that completes the round and earns a star. A wrong tap is one mistake,
// and the big frog plays the same tones again. There is no game over.
// Every tone also lights up its frog, so the game works without sound.
// It only listens to commands, never to devices (docs/adr/0001-input-as-generic-commands.md):
//   select   a frog ({ kind: 'frog', value }) or "listen again" ({ kind: 'action', value: 'listen' })
//   direction / confirm   move the keyboard focus between the frogs and tap the focused one
//   back     leave the game (in the middle of a round it counts as stopping early)
import { COMMANDS } from '../../input/commands.js';
import { finishRound } from '../finishRound.js';
import { applyRoundResult } from '../progress.js';
import { renderFrogGame } from '../../ui/frog.js';
import { frogCount, targetLength, toneGapMs } from './steps.js';
import { frogFrequencies } from './notes.js';
import { createTuneRound } from './tune.js';

const LEAD_IN_MS = 700;
const AFTER_TUNE_MS = 350;
const AFTER_GROWN_MS = 1200;
const AFTER_WRONG_MS = 1500;
const AFTER_DONE_MS = 1600;
const SPEECH_POLL_MS = 150;
const MAX_SPEECH_WAIT_MS = 7000;

export function startFrogGame(context) {
  const { game, animal, profile, age, store, t, language, speech, sound, commands, show, onExit } = context;
  let round = null;
  let view = null;
  let step = 1;
  let frequencies = [];
  // 'listen' while the big frog plays, 'turn' while the child may tap, 'wait' in between.
  let phase = 'wait';
  const timers = new Set();

  const later = (ms, fn) => {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  };
  const clearTimers = () => {
    for (const id of timers) clearTimeout(id);
    timers.clear();
  };

  // Waits until the read-aloud voice is quiet, so it does not talk over the tune.
  function afterSpeech(fn, waited = 0) {
    if (speech.speaking && waited < MAX_SPEECH_WAIT_MS) {
      later(SPEECH_POLL_MS, () => afterSpeech(fn, waited + SPEECH_POLL_MS));
      return;
    }
    fn();
  }

  function sing(frog) {
    view.sing(frog, Math.min(520, toneGapMs(step) - 120));
    sound.note(frequencies[frog]);
  }

  function startRound() {
    clearTimers();
    step = store.getStep(profile.id, animal) ?? game.startStepForAge(age);
    const frogs = frogCount(step);
    frequencies = frogFrequencies(frogs);
    round = createTuneRound({ targetLength: targetLength(step), frogs });
    view = renderFrogGame({ t, frogs, targetLength: round.targetLength, muted: sound.muted, emit: commands.emit });
    show(view.node);
    view.setProgress(0);
    phase = 'wait';
    view.say(t('frog.intro'));
    speech.speak(t('frog.intro'), language);
    // The voice may need a moment to start; then wait until it is done.
    later(400, () => afterSpeech(playTune));
  }

  function playTune() {
    phase = 'listen';
    view.setTurn(false);
    view.say(t('frog.listen'));
    const gap = toneGapMs(step);
    round.played.forEach((frog, i) => later(LEAD_IN_MS + i * gap, () => {
      view.bigFrogSings();
      sing(frog);
    }));
    later(LEAD_IN_MS + round.played.length * gap + AFTER_TUNE_MS - gap / 2, () => {
      phase = 'turn';
      view.setTurn(true);
      view.say(t('frog.yourTurn'));
    });
  }

  function tapFrog(frog) {
    if (phase !== 'turn') return;
    sing(frog);
    const outcome = round.tap(frog);
    if (outcome === 'right') return;
    phase = 'wait';
    view.setTurn(false);
    if (outcome === 'wrong') {
      view.oops(frog);
      later(250, () => sound.wrong());
      view.say(t('frog.wrong'));
      speech.speak(t('frog.wrong'), language);
      later(AFTER_WRONG_MS, () => afterSpeech(playTune));
      return;
    }
    view.setProgress(round.length - 1);
    view.cheer();
    if (outcome === 'grown') {
      view.say(t('frog.grown'));
      later(AFTER_GROWN_MS, playTune);
      return;
    }
    view.setProgress(round.targetLength);
    view.say(t('frog.done'));
    later(400, () => sound.correct());
    later(AFTER_DONE_MS, showResult);
  }

  function listenAgain() {
    if (phase !== 'turn') return;
    round.listenAgain();
    phase = 'wait';
    playTune();
  }

  function showResult() {
    finishRound({ ...context, result: round.result() });
    round = null;
    view = null;
    phase = 'wait';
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
    clearTimers();
    unsubscribe();
    unsubscribeMuted();
    speech.stop();
    onExit();
  }

  const unsubscribeMuted = sound.onMutedChange((muted) => view?.setMutedHint(muted));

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
    const target = command.type === COMMANDS.CONFIRM ? view.focusedTarget() : command.type === COMMANDS.SELECT ? command.target : null;
    if (!target) return;
    if (target.kind === 'frog') tapFrog(target.value);
    if (target.kind === 'action' && target.value === 'listen') listenAgain();
  });

  startRound();
  return { stop };
}
