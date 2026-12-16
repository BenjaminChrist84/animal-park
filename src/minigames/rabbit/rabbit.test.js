import { describe, expect, it } from 'vitest';
import { BODY, DT, STEP_UP, createBody, groundTopAt, jumpProfile, stepBody, JUMP } from './physics.js';
import { COURSES, COURSE_COUNT, buildCourse } from './courses.js';
import { TRAP_KINDS, createTrapState, trapBox, trapPosition, updateTrap } from './traps.js';
import { createRun, runResult, stepRun } from './run.js';
import { autoplayCourse } from './autoplay.js';
import { MAX_STEP, STEP_SETTINGS, startStepForAge, stepChange, timerSeconds } from './steps.js';
import { courseCard, courseRoundResult, openCourses, suggestedCourse } from './progress.js';

const STEPS = Array.from({ length: MAX_STEP }, (_, i) => i + 1);
const NUMBERS = Array.from({ length: COURSE_COUNT }, (_, i) => i + 1);
const idle = { pressed: false, held: false };
const flat = (extra = {}) => ({ segments: [{ x0: -1000, x1: 1000, top: 0 }], platforms: [], ...extra });

// Steps a body until `until` is true or `max` steps passed; returns the steps taken.
function simulate(body, world, { speed = 80, input = () => idle, until = () => false, max = 600 } = {}) {
  for (let i = 0; i < max; i++) {
    stepBody(body, world, input(i), speed, i * DT);
    if (until(body, i)) return i;
  }
  return max;
}

function holes(course) {
  const result = [];
  for (let i = 1; i < course.segments.length; i++) {
    const before = course.segments[i - 1];
    const after = course.segments[i];
    if (after.x0 > before.x1) result.push({ x0: before.x1, x1: after.x0, from: before.top, to: after.top });
  }
  return result;
}

describe('rabbit physics', () => {
  it('jumps higher and further the longer the jump is held', () => {
    const tap = jumpProfile(80, 0);
    const half = jumpProfile(80, 0.12);
    const full = jumpProfile(80, 1);
    expect(tap.peak).toBeLessThan(half.peak);
    expect(half.peak).toBeLessThan(full.peak);
    expect(full.distance).toBeGreaterThan(tap.distance * 1.3);
    // Holding longer than maxHold changes nothing.
    expect(jumpProfile(80, JUMP.maxHold + 0.2).peak).toBeCloseTo(full.peak, 5);
  });

  it('runs right by itself and stays on flat ground', () => {
    const body = createBody(0, 0);
    simulate(body, flat(), { max: 120 });
    expect(body.x).toBeCloseTo(80, 0);
    expect(body.y).toBe(0);
    expect(body.onGround).toBe(true);
  });

  it('walks up small ledges and is stopped by high ones until it jumps', () => {
    const world = { segments: [{ x0: -100, x1: 50, top: 0 }, { x0: 50, x1: 100, top: -STEP_UP }, { x0: 100, x1: 400, top: -STEP_UP - 16 }], platforms: [] };
    const body = createBody(0, 0);
    simulate(body, world, { max: 180 });
    expect(body.x).toBeCloseTo(100 - BODY.halfWidth, 3);
    expect(body.y).toBe(-STEP_UP);
    expect(body.blocked).toBe(true);
    simulate(body, world, { input: (i) => ({ pressed: i === 0, held: false }), max: 120 });
    expect(body.x).toBeGreaterThan(110);
    expect(body.y).toBe(-STEP_UP - 16);
  });

  it('falls into a hole without a jump and clears it with one', () => {
    const world = { segments: [{ x0: -100, x1: 40, top: 0 }, { x0: 72, x1: 400, top: 0 }], platforms: [] };
    const falling = createBody(0, 0);
    simulate(falling, world, { until: (b) => b.y > 100 });
    expect(falling.y).toBeGreaterThan(100);
    const jumping = createBody(0, 0);
    simulate(jumping, world, { input: (i) => ({ pressed: i === 50, held: false }), until: (b) => b.x > 120 });
    expect(jumping.y).toBe(0);
  });

  it('still jumps just after running off an edge and remembers a tap just before landing', () => {
    const world = { segments: [{ x0: -100, x1: 40, top: 0 }, { x0: 90, x1: 400, top: 0 }], platforms: [] };
    const late = createBody(0, 0);
    simulate(late, world, { until: (b) => !b.onGround });
    expect(stepBody(late, world, { pressed: true, held: false }, 80, 0).jumped).toBe(true);

    // Falling, a tap 2 px above the ground: the jump comes on landing.
    const early = createBody(0, -2);
    early.onGround = false;
    early.vy = 100;
    let jumps = 0;
    for (let i = 0; i < 30; i++) if (stepBody(early, flat(), { pressed: i === 0, held: false }, 80, i * DT).jumped) jumps++;
    expect(jumps).toBe(1);
  });

  it('lands on platforms from above only', () => {
    const world = flat({ platforms: [{ x0: 20, x1: 200, top: -30, bob: null }] });
    const below = createBody(0, 0);
    simulate(below, world, { max: 60 });
    expect(below.y).toBe(0); // runs underneath
    const jumper = createBody(0, 0);
    simulate(jumper, world, { input: (i) => ({ pressed: i === 0, held: true }), until: (b, i) => i > 10 && b.onGround });
    expect(jumper.y).toBe(-30);
    expect(groundTopAt(world.segments, jumper.x)).toBe(0);
  });

  it('rides a wobbly cloud', () => {
    const cloud = { x0: -20, x1: 300, top: 0, bob: { amp: 4, period: 2, phase: 0 } };
    const world = { segments: [], platforms: [cloud] };
    const body = createBody(0, 0);
    let lowest = 0;
    let highest = 0;
    simulate(body, world, { max: 240, until: (b) => { lowest = Math.max(lowest, b.y); highest = Math.min(highest, b.y); return false; } });
    expect(body.onGround).toBe(true);
    expect(lowest).toBeGreaterThan(3);
    expect(highest).toBeLessThan(-3);
  });
});

describe('rabbit traps', () => {
  const trap = (kind, extra = {}) => ({ kind, ...TRAP_KINDS[kind], x: 200, top: 0, phase: 0, ...extra });

  it('walkers stay within their range on the ground', () => {
    const crab = trap('crab');
    for (let t = 0; t < 10; t += 0.1) {
      const { x, y } = trapPosition(crab, null, t);
      expect(Math.abs(x - 200)).toBeLessThanOrEqual(crab.range + 1e-9);
      expect(y).toBe(0);
    }
  });

  it('fallers drop when the rabbit comes near and then lie on the ground', () => {
    const cone = trap('cone');
    const state = createTrapState(cone);
    expect(trapBox(cone, state, 0)).toBe(null);
    updateTrap(cone, state, 0, 80, DT);
    expect(state.phase).toBe('hang');
    let dropped = false;
    for (let i = 0; i < 240; i++) dropped = updateTrap(cone, state, 120, 80, DT) || dropped;
    expect(dropped).toBe(true);
    expect(state.phase).toBe('lie');
    expect(trapBox(cone, state, 0).y1).toBe(0);
  });

  it('flyers hover higher than a short hop reaches, but not a long one', () => {
    // The top of the rabbit at the peak of a jump (its hitbox starts 2 px below its head).
    const tapHead = -jumpProfile(100, 0).peak - BODY.height + 2;
    const fullHead = -jumpProfile(100, 1).peak - BODY.height + 2;
    for (const kind of ['bat', 'bird']) {
      const spec = trap(kind);
      for (let t = 0; t < 4; t += 0.05) {
        const box = trapBox(spec, null, t);
        expect(box.y1).toBeLessThan(tapHead - 6);
        expect(box.y0).toBeGreaterThan(fullHead + 4);
      }
    }
  });
});

describe('rabbit steps', () => {
  it('starts by age like the other games', () => {
    expect([4, 5, 6, 7, 8, 9, 10].map(startStepForAge)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(startStepForAge(3)).toBe(1);
    expect(startStepForAge(12)).toBe(7);
  });

  it('runs faster on higher steps and has a timer from step 5 (about 8 years)', () => {
    for (const step of STEPS.slice(1)) expect(STEP_SETTINGS[step].speed).toBeGreaterThan(STEP_SETTINGS[step - 1].speed);
    expect([1, 2, 3, 4].map((s) => timerSeconds(8000, s))).toEqual([null, null, null, null]);
    for (const step of [5, 6, 7, 8]) expect(timerSeconds(8000, step)).toBeGreaterThan(8000 / STEP_SETTINGS[step].speed + 20);
  });

  it('goes up after at most one mistake, stays after more, goes down without the goal', () => {
    expect(stepChange({ completed: true, mistakes: 0 })).toBe(1);
    expect(stepChange({ completed: true, mistakes: 1 })).toBe(1);
    expect(stepChange({ completed: true, mistakes: 2 })).toBe(0);
    expect(stepChange({ completed: false, mistakes: 0 })).toBe(-1);
  });
});

describe('rabbit course progress', () => {
  it('opens courses one after another', () => {
    expect(openCourses({}, 5)).toBe(1);
    expect(openCourses({ 1: { done: true } }, 5)).toBe(2);
    expect(openCourses({ 1: { done: true }, 2: { done: false, bestCarrots: 4 } }, 5)).toBe(2);
    expect(openCourses({ 1: { done: true }, 2: { done: true }, 3: { done: true }, 4: { done: true }, 5: { done: true } }, 5)).toBe(5);
  });

  it('suggests the first open course not finished yet', () => {
    expect(suggestedCourse({}, 5)).toBe(1);
    expect(suggestedCourse({ 1: { done: true } }, 5)).toBe(2);
    expect(suggestedCourse({ 1: { done: true }, 2: { done: true }, 3: { done: true }, 4: { done: true }, 5: { done: true } }, 5)).toBe(5);
  });

  it('shows the best carrots and the golden carrot', () => {
    const records = { 1: { done: true, bestCarrots: 12 }, 2: { done: true, bestCarrots: 15 } };
    expect(courseCard(records, 1, 5, 15)).toEqual({ number: 1, open: true, done: true, bestCarrots: 12, totalCarrots: 15, golden: false });
    expect(courseCard(records, 2, 5, 15).golden).toBe(true);
    expect(courseCard(records, 3, 5, 15)).toMatchObject({ open: true, done: false, bestCarrots: 0 });
    expect(courseCard(records, 4, 5, 15).open).toBe(false);
  });

  it('gives a star only the first time a course is finished', () => {
    expect(courseRoundResult({ completed: true, mistakes: 3, firstDone: true })).toMatchObject({ star: true, stepChange: 0 });
    expect(courseRoundResult({ completed: true, mistakes: 0, firstDone: false })).toMatchObject({ star: false, stepChange: 1 });
    expect(courseRoundResult({ completed: false, mistakes: 0, firstDone: false })).toMatchObject({ completed: false, star: false, stepChange: -1 });
  });
});

describe('rabbit courses', () => {
  it('are five fixed courses with their own look', () => {
    expect(COURSES.map((c) => c.theme)).toEqual(['meadow', 'forest', 'cave', 'beach', 'peaks']);
  });

  it.each(NUMBERS)('course %i: sorted ground, checkpoints on the ground, the same carrots at every step', (number) => {
    const carrots = buildCourse(number, 1).carrots;
    for (const step of STEPS) {
      const course = buildCourse(number, step);
      course.segments.forEach((s, i) => {
        expect(s.x1).toBeGreaterThan(s.x0);
        if (i > 0) expect(s.x0).toBeGreaterThanOrEqual(course.segments[i - 1].x1);
      });
      for (const flag of course.checkpoints) expect(groundTopAt(course.segments, flag.x)).toBe(flag.y);
      expect(course.checkpoints.map((c) => c.x)).toEqual([...course.checkpoints.map((c) => c.x)].sort((a, b) => a - b));
      expect(groundTopAt(course.segments, course.goalX)).not.toBe(null);
      expect(course.carrots).toEqual(carrots);
    }
  });

  it.each(NUMBERS)('course %i: more holes and traps on higher steps, the layout stays', (number) => {
    let before = null;
    for (const step of STEPS) {
      const course = buildCourse(number, step);
      const counts = { holes: holes(course).length, traps: course.traps.length };
      if (before) {
        expect(counts.holes).toBeGreaterThanOrEqual(before.holes);
        expect(counts.traps).toBeGreaterThanOrEqual(before.traps);
        expect(course.goalX).toBe(before.goalX);
      }
      before = { ...counts, goalX: course.goalX };
    }
    const easiest = buildCourse(number, 1);
    const hardest = buildCourse(number, MAX_STEP);
    expect(holes(hardest).length).toBeGreaterThan(holes(easiest).length * 3);
    expect(hardest.traps.length).toBeGreaterThan(easiest.traps.length * 3);
  });

  it.each(NUMBERS)('course %i: every hole can be jumped at every step, with a short tap on the first steps', (number) => {
    for (const step of STEPS) {
      const course = buildCourse(number, step);
      const { speed } = STEP_SETTINGS[step];
      const full = jumpProfile(speed, 1).distance;
      const tap = jumpProfile(speed, 0).distance;
      for (const hole of holes(course)) {
        // A cloud in the middle of the hole splits it in two jumps.
        const cloud = course.platforms.find((p) => p.kind === 'cloud' && p.x0 > hole.x0 && p.x1 < hole.x1);
        const parts = cloud ? [cloud.x0 - hole.x0, hole.x1 - cloud.x1] : [hole.x1 - hole.x0];
        for (const width of parts) {
          const needed = width - 2 * (BODY.halfWidth - 1);
          expect(needed, `hole at ${hole.x0}, step ${step}`).toBeLessThanOrEqual(full * 0.8);
          if (step <= 2) expect(needed, `hole at ${hole.x0}, step ${step}`).toBeLessThanOrEqual(tap * 0.8);
        }
        expect(hole.to - hole.from).toBeGreaterThanOrEqual(-8); // never much higher on the far side
      }
    }
  });

  it.each(NUMBERS)('course %i: ledges can be climbed with a short tap, carrots can be reached', (number) => {
    const course = buildCourse(number, MAX_STEP);
    const tapPeak = jumpProfile(80, 0).peak;
    const fullPeak = jumpProfile(80, 1).peak;
    for (let i = 1; i < course.segments.length; i++) {
      const rise = course.segments[i - 1].top - course.segments[i].top;
      expect(rise).toBeLessThan(tapPeak - 2);
    }
    for (const p of course.platforms) expect(groundTopAt(course.segments, p.x0) ?? p.top + 1 - p.top).toBeDefined();
    for (const carrot of course.carrots) {
      // Ground or platforms under the carrot, or next to it for a carrot over a hole.
      const grounds = course.segments.filter((s) => s.x1 > carrot.x - 48 && s.x0 < carrot.x + 48).map((s) => s.top);
      const ledges = course.platforms.filter((p) => p.x0 <= carrot.x && carrot.x < p.x1).map((p) => p.top);
      const nearest = Math.min(...[...grounds, ...ledges].filter((top) => top > carrot.y));
      // The rabbit's head (BODY.height above its feet) must reach the carrot.
      expect(nearest - carrot.y, `carrot at ${carrot.x}`).toBeLessThanOrEqual(fullPeak + BODY.height - 4);
    }
  });

  it.each(NUMBERS)('course %i: after each checkpoint there is room to start running', (number) => {
    const course = buildCourse(number, MAX_STEP);
    for (const flag of course.checkpoints) {
      const room = 4 * 16;
      for (const hole of holes(course)) expect(hole.x0 <= flag.x || hole.x0 >= flag.x + room, `hole after flag ${flag.x}`).toBe(true);
      for (const trap of course.traps) {
        if (trap.type === 'flyer') continue;
        const near = trap.x - (trap.w / 2 + (trap.range ?? 0));
        expect(near <= flag.x - 16 || near >= flag.x + room, `${trap.kind} after flag ${flag.x}`).toBe(true);
      }
    }
  });

  it.each(NUMBERS)('course %i: can be run without a mistake at every step, in time', { timeout: 60000 }, (number) => {
    for (const step of STEPS) {
      const course = buildCourse(number, step);
      const timer = timerSeconds(course.goalX, step);
      for (const offset of [0, 1.3]) {
        const run = createRun(course, { speed: STEP_SETTINGS[step].speed, timer });
        run.t = offset; // walkers and flyers somewhere else on their way
        autoplayCourse(course, run);
        expect(run.phase, `step ${step}, offset ${offset}`).toBe('goal');
        expect(run.mistakes, `step ${step}, offset ${offset}`).toBe(0);
        expect(run.checkpoint).toBe(course.checkpoints.length - 1);
      }
    }
  });
});

describe('a rabbit run', () => {
  const setup = (number = 1, step = 8, timer = null) => {
    const course = buildCourse(number, step);
    return { course, run: createRun(course, { speed: STEP_SETTINGS[step].speed, timer }) };
  };
  const steps = (course, run, count, input = () => idle) => {
    const events = [];
    for (let i = 0; i < count; i++) events.push(...stepRun(course, run, input(i)));
    return events;
  };

  it('waits for the first tap, and that tap does not jump', () => {
    const { course, run } = setup();
    steps(course, run, 100);
    expect(run.phase).toBe('ready');
    expect(run.t).toBe(0);
    expect(steps(course, run, 1, () => ({ pressed: true, held: true }))).toEqual(['start']);
    steps(course, run, 10, () => ({ pressed: false, held: true }));
    expect(run.body.onGround).toBe(true);
  });

  // A small course: ground, a hole, more ground; a flag and a carrot before the hole.
  const tiny = (extra = {}) => ({
    segments: [{ x0: 0, x1: 200, top: 0 }, { x0: 240, x1: 2000, top: 0 }],
    platforms: [],
    traps: [],
    carrots: [{ x: 100, y: -11 }],
    checkpoints: [{ x: 80, y: 0 }],
    start: { x: 20, y: 0 },
    goalX: 1500,
    ...extra,
  });

  it('counts a fall as one mistake and starts again at the last checkpoint, keeping the carrots', () => {
    const course = tiny();
    const run = createRun(course, { speed: 80 });
    const events = steps(course, run, 4 * 120, (i) => ({ pressed: i === 0, held: false }));
    expect(events.filter((e) => e === 'fall')).toHaveLength(1);
    expect(events).toEqual(expect.arrayContaining(['start', 'carrot', 'checkpoint', 'fall', 'respawn']));
    expect(run.mistakes).toBe(1);
    expect(run.body.x).toBe(80);
    expect(run.carrotCount).toBe(1);
    expect(run.carrots).toEqual([true]);
  });

  it('counts touching a trap as a mistake and goes on from the start without a checkpoint', () => {
    const course = tiny({ checkpoints: [], traps: [{ kind: 'puddle', ...TRAP_KINDS.puddle, x: 120, top: 0, phase: 0 }] });
    const run = createRun(course, { speed: 80 });
    const events = steps(course, run, 2 * 120, (i) => ({ pressed: i === 0, held: false }));
    expect(events).toContain('ouch');
    expect(run.mistakes).toBe(1);
    let guard = 0;
    while (run.phase !== 'running' && guard++ < 1000) stepRun(course, run, idle);
    expect(run.body.x).toBe(course.start.x);
  });

  it('ends when the timer runs out', () => {
    const { course, run } = setup(1, 5, 2);
    const events = steps(course, run, 3 * 120, (i) => ({ pressed: i === 0, held: false }));
    expect(events).toContain('timeUp');
    expect(runResult(run)).toMatchObject({ completed: false });
  });

  it('reports the goal with mistakes and carrots', () => {
    const { course, run } = setup(2, 3);
    autoplayCourse(course, run);
    expect(runResult(run)).toEqual({ completed: true, mistakes: 0, carrots: run.carrotCount });
  });
});
