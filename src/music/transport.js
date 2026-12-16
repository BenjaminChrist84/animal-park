// A look-ahead clock for the music: called often from a timer, it returns the
// 16th steps that start soon, each with its exact time on the audio clock.
// The audio clock does the precise timing, so a late timer never makes the
// music stumble. No Web Audio here, so it can be tested with a fake clock.

import { STEPS_PER_BAR } from './score.js';

// After a throttled timer (e.g. a busy tablet), skip ahead instead of playing a burst of old notes.
const MAX_LAG = 0.3;

// Delay of each 16th within a beat, in steps, for a laid-back swing:
// the offbeat 8th moves by `swing`, the 16ths around it by half of that.
export function swingOffset(step, swing) {
  return [0, swing / 2, swing, swing / 2][step % 4];
}

// planBar(bar) -> { bpm, swing, ... } is asked once at the start of every bar,
// so tempo and arrangement may change from one bar to the next.
export function createTransport({ lookAhead = 0.2 } = {}) {
  let running = false;
  let bar = 0;
  let step = 0;
  let nextTime = 0;
  let plan = null;

  return {
    get running() {
      return running;
    },
    // The bar that is about to be scheduled.
    get bar() {
      return bar;
    },

    start(time, startBar = 0) {
      running = true;
      bar = startBar;
      step = 0;
      nextTime = time;
      plan = null;
    },

    stop() {
      running = false;
    },

    advance(now, planBar) {
      if (!running) return [];
      if (nextTime < now - MAX_LAG) nextTime = now + 0.05;
      const due = [];
      while (nextTime < now + lookAhead) {
        if (step === 0 || !plan) plan = planBar(bar);
        const stepDuration = 60 / plan.bpm / 4;
        due.push({ bar, step, time: nextTime + swingOffset(step, plan.swing) * stepDuration, stepDuration, plan });
        nextTime += stepDuration;
        step += 1;
        if (step === STEPS_PER_BAR) {
          step = 0;
          bar += 1;
        }
      }
      return due;
    },
  };
}
