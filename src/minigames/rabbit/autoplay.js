// A player that looks ahead and jumps when needed. The tests use it to show that
// every course can be done at every step without a mistake; the browser check
// uses it to drive the real game. Not part of the game itself.
import { DT } from './physics.js';
import { stepRun } from './run.js';

const LOOK_S = 1.4;
const HOLDS_S = [0, 0.1, 0.18, 0.26];
const DELAY_STEP = 3; // ticks between the jump times tried
const MAX_DELAY_TICKS = 72;
const LOOK_TICKS = Math.round(LOOK_S / DT);

const MAX_GOOD_DELAYS = 6; // enough jump times to pick one away from the edges

// A copy of a run to try things on (faster than structuredClone; a run is flat data).
const clone = (run) => ({
  ...run,
  body: { ...run.body },
  carrots: run.carrots.slice(),
  traps: run.traps.map((state) => (state ? { ...state } : state)),
});

// Plays `ticks` steps from `run` (a copy): first waits `delay` ticks, then jumps holding
// for `hold` ticks, then only runs. Tells when the first mistake or stop at a ledge
// happens, and when the jump landed (-1 if never).
function rollout(course, start, { delay = -1, hold = 0, ticks }) {
  const run = clone(start);
  let landed = -1;
  for (let i = 0; i < ticks; i++) {
    const jumpTick = i - delay;
    const input = { pressed: jumpTick === 0, held: jumpTick >= 0 && jumpTick < hold };
    const events = stepRun(course, run, input);
    if (events.includes('goal')) return { trouble: -1, landed, goal: true };
    if (run.phase === 'hurt' || run.phase === 'falling') return { trouble: i, landed };
    if (run.phase === 'timeUp') return { trouble: i, landed };
    if (run.body.blocked && (delay < 0 || jumpTick < 0)) return { trouble: i, landed, blocked: true };
    if (events.includes('land') && jumpTick > 0 && landed < 0) landed = i;
  }
  return { trouble: -1, landed };
}

export function createAutoplay(course) {
  // The chosen jump as course times, so it works however often next() is called.
  let plan = null; // { pressAt, releaseAt, pressed }
  let safeUntil = -1;

  // Tries jumps at different times and heights and picks a safe one in the middle
  // of the window of good times, so a slightly early or late press still works.
  function choosePlan(run, troubleTick) {
    const good = [];
    const latest = Math.max(0, troubleTick);
    for (let delay = latest; delay >= Math.max(0, latest - MAX_DELAY_TICKS); delay -= DELAY_STEP) {
      let found = null;
      for (const holdS of HOLDS_S) {
        const hold = Math.round(holdS / DT);
        const result = rollout(course, run, { delay, hold, ticks: delay + LOOK_TICKS });
        // Only plans that come down safely; then the one that stays safe longest.
        if (result.trouble >= 0 && (result.landed < 0 || result.trouble <= result.landed)) continue;
        if (result.landed < 0 && !result.goal) continue;
        const survived = result.goal ? Infinity : result.trouble < 0 ? delay + LOOK_TICKS : result.trouble;
        const score = Math.min(LOOK_TICKS, survived - delay); // safe time after the jump
        if (!found || score > found.score) found = { delay, hold, score };
      }
      if (found) good.push(found);
      // Stop when the window of good times is over, or wide enough to choose from.
      if ((!found && good.length > 0) || good.length >= MAX_GOOD_DELAYS) break;
    }
    if (good.length === 0) return null;
    const top = Math.max(...good.map((p) => p.score));
    const best = good.filter((p) => p.score >= top - 6);
    return best[Math.floor(best.length / 2)];
  }

  // The input for the next step of `run`.
  return function next(run) {
    if (run.phase === 'ready') return { pressed: true, held: false };
    if (run.phase !== 'running') {
      plan = null;
      safeUntil = -1;
      return { pressed: false, held: false };
    }
    if (plan) {
      // run.t is the time of the step before the coming one.
      const now = run.t + DT / 2;
      if (now < plan.pressAt) return { pressed: false, held: false };
      const pressed = !plan.pressed;
      plan.pressed = true;
      const held = now < plan.releaseAt;
      if (!pressed && !held && run.body.onGround) plan = null;
      return { pressed, held };
    }
    if (!run.body.onGround) return { pressed: false, held: false };
    if (run.t < safeUntil && !run.body.blocked) return { pressed: false, held: false };

    const ahead = rollout(course, run, { ticks: LOOK_TICKS });
    if (ahead.trouble < 0) {
      safeUntil = run.t + LOOK_S / 3;
      return { pressed: false, held: false };
    }
    const chosen = choosePlan(run, ahead.trouble);
    if (!chosen) return { pressed: false, held: false };
    plan = { pressAt: run.t + chosen.delay * DT, releaseAt: run.t + (chosen.delay + chosen.hold) * DT, pressed: false };
    safeUntil = -1;
    return next(run);
  };
}

// Plays a whole course; returns the run at its end.
export function autoplayCourse(course, run, { maxSeconds = 600 } = {}) {
  const next = createAutoplay(course);
  for (let i = 0; i < maxSeconds / DT && run.phase !== 'goal' && run.phase !== 'timeUp'; i++) {
    stepRun(course, run, next(run));
  }
  return run;
}
