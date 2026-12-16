// One run through a course (one round of the rabbit's game, see "Round" and "Course"
// in GLOSSARY.md). Plain data, stepped at a fixed rate by stepRun, so tests can play
// whole courses. Phases:
//   ready    the rabbit waits; the first tap starts the run (and the timer)
//   running  it runs by itself; taps jump
//   hurt     it touched a trap and tumbles away (one mistake)
//   falling  it fell into a hole (one mistake)
//   respawn  it blinks at the last checkpoint, then runs on by itself
//   goal     it reached the goal and cheers
//   timeUp   the timer ran out
import { BODY, DT, FALL_DEPTH, createBody, stepBody } from './physics.js';
import { createTrapState, trapBox, updateTrap } from './traps.js';

const HURT_S = 0.75;
const FALL_S = 0.35; // after the mistake is counted, before the rabbit comes back
const RESPAWN_S = 0.9;
const HURT_POP = 190;
const HURT_GRAVITY = 900;

export function createRun(course, { speed, timer = null }) {
  return {
    phase: 'ready',
    phaseTime: 0,
    t: 0,
    speed,
    body: createBody(course.start.x, course.start.y),
    checkpoint: -1,
    carrots: course.carrots.map(() => false),
    carrotCount: 0,
    mistakes: 0,
    timeLeft: timer,
    traps: course.traps.map(createTrapState),
  };
}

const overlaps = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

function rabbitBox(body, inset = 1) {
  return { x0: body.x - BODY.halfWidth + inset, y0: body.y - BODY.height + inset + 1, x1: body.x + BODY.halfWidth - inset, y1: body.y };
}

function setPhase(run, phase) {
  run.phase = phase;
  run.phaseTime = 0;
}

function respawn(course, run) {
  const spot = run.checkpoint >= 0 ? course.checkpoints[run.checkpoint] : course.start;
  run.body = createBody(spot.x, spot.y);
  run.traps = course.traps.map(createTrapState);
  setPhase(run, 'respawn');
}

// The touch of a trap, if any.
export function touchedTrap(course, run) {
  const box = rabbitBox(run.body);
  return course.traps.findIndex((trap, i) => {
    const hit = trapBox(trap, run.traps[i], run.t);
    return hit !== null && overlaps(box, hit);
  });
}

// Advances the run by one fixed step. `input` is { pressed, held } (pressed: a tap in
// this step). Returns the events of the step, for sounds and pictures:
// start, jump, land, carrot, checkpoint, drop, ouch, fall, respawn, goal, timeUp.
export function stepRun(course, run, input, dt = DT) {
  const events = [];
  if (run.phase === 'ready') {
    if (input.pressed) {
      setPhase(run, 'running');
      events.push('start');
    }
    return events;
  }

  run.t += dt;
  run.phaseTime += dt;
  const counting = run.phase !== 'goal' && run.phase !== 'timeUp';
  if (counting && run.timeLeft !== null) {
    run.timeLeft = Math.max(0, run.timeLeft - dt);
    if (run.timeLeft === 0) {
      setPhase(run, 'timeUp');
      events.push('timeUp');
      return events;
    }
  }

  course.traps.forEach((trap, i) => {
    if (updateTrap(trap, run.traps[i], run.body.x, run.speed, dt)) events.push('drop');
  });

  const { body } = run;
  switch (run.phase) {
    case 'running': {
      const moved = stepBody(body, course, input, run.speed, run.t, dt);
      if (moved.jumped) events.push('jump');
      if (moved.landed) events.push('land');

      course.carrots.forEach((carrot, i) => {
        if (run.carrots[i]) return;
        if (overlaps(rabbitBox(body, 0), { x0: carrot.x - 6, y0: carrot.y - 7, x1: carrot.x + 6, y1: carrot.y + 7 })) {
          run.carrots[i] = true;
          run.carrotCount++;
          events.push('carrot');
        }
      });

      const next = course.checkpoints[run.checkpoint + 1];
      if (next && body.x >= next.x && body.onGround) {
        run.checkpoint++;
        events.push('checkpoint');
      }

      if (body.x >= course.goalX) {
        setPhase(run, 'goal');
        events.push('goal');
      } else if (body.y > FALL_DEPTH) {
        run.mistakes++;
        setPhase(run, 'falling');
        events.push('fall');
      } else if (touchedTrap(course, run) >= 0) {
        run.mistakes++;
        body.vy = -HURT_POP;
        body.onGround = false;
        setPhase(run, 'hurt');
        events.push('ouch');
      }
      break;
    }
    case 'hurt':
      // A little tumble backwards, through the ground, out of the picture.
      body.vy += HURT_GRAVITY * dt;
      body.y += body.vy * dt;
      body.x -= 30 * dt;
      if (run.phaseTime >= HURT_S) {
        respawn(course, run);
        events.push('respawn');
      }
      break;
    case 'falling':
      body.vy = Math.min(body.vy + 900 * dt, 460);
      body.y += body.vy * dt;
      if (run.phaseTime >= FALL_S) {
        respawn(course, run);
        events.push('respawn');
      }
      break;
    case 'respawn':
      if (run.phaseTime >= RESPAWN_S) setPhase(run, 'running');
      break;
    case 'goal': {
      // Slows down and stops behind the goal.
      const speed = run.speed * Math.max(0, 1 - run.phaseTime * 1.6);
      stepBody(body, course, { pressed: false, held: false }, speed, run.t, dt);
      break;
    }
    default:
      break;
  }
  return events;
}

// What the run reports at its end (see "Mini-game" in GLOSSARY.md).
export function runResult(run) {
  return { completed: run.phase === 'goal', mistakes: run.mistakes, carrots: run.carrotCount };
}
