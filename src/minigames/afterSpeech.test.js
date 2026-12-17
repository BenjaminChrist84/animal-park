import { describe, expect, it } from 'vitest';
import { afterSpeech, MAX_SPEECH_WAIT_MS, SPEECH_BREATH_MS } from './afterSpeech.js';

// A fake clock: `later` queues timers, `run` advances time and fires them in order.
function setup(speakingUntil) {
  let now = 0;
  const timers = [];
  const later = (ms, fn) => timers.push({ at: now + ms, fn });
  const speech = { get speaking() { return now < speakingUntil; } };
  const run = () => {
    while (timers.length) {
      timers.sort((a, b) => a.at - b.at);
      const { at, fn } = timers.shift();
      now = at;
      fn();
    }
  };
  return { later, speech, run, now: () => now };
}

describe('afterSpeech', () => {
  it('goes on after the pause when the voice is already quiet', () => {
    const clock = setup(0);
    let calledAt = null;
    afterSpeech(clock, 900, () => (calledAt = clock.now()));
    clock.run();
    expect(calledAt).toBe(900);
  });

  it('waits for a long sentence to end, then takes a breath', () => {
    const clock = setup(4000);
    let calledAt = null;
    afterSpeech(clock, 900, () => (calledAt = clock.now()));
    clock.run();
    expect(calledAt).toBeGreaterThanOrEqual(4000 + SPEECH_BREATH_MS);
    expect(calledAt).toBeLessThan(4000 + SPEECH_BREATH_MS + 200);
  });

  it('goes on anyway when the voice never reports its end', () => {
    const clock = setup(Infinity);
    let called = false;
    afterSpeech(clock, 900, () => (called = true));
    clock.run();
    expect(called).toBe(true);
    expect(clock.now()).toBeLessThanOrEqual(900 + MAX_SPEECH_WAIT_MS + 500);
  });
});
