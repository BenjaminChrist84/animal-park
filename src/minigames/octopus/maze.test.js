import { describe, expect, it } from 'vitest';
import { createLevel, directionName, DIRECTIONS, generateMaze } from './maze.js';
import { createMazeRun } from './run.js';
import { MAX_STEP, MIN_STEP, STEP_SETTINGS, startStepForAge } from './steps.js';

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STEPS = Array.from({ length: MAX_STEP - MIN_STEP + 1 }, (_, i) => MIN_STEP + i);

// Shortest list of directions from one cell to another.
function route(maze, from, to) {
  const back = new Map([[`${from.x},${from.z}`, null]]);
  const queue = [from];
  while (queue.length) {
    const cell = queue.shift();
    if (cell.x === to.x && cell.z === to.z) break;
    for (const [name, d] of Object.entries(DIRECTIONS)) {
      const next = { x: cell.x + d.x, z: cell.z + d.z };
      if (!maze.canMove(cell, name) || back.has(`${next.x},${next.z}`)) continue;
      back.set(`${next.x},${next.z}`, { cell, name });
      queue.push(next);
    }
  }
  const path = [];
  for (let step = back.get(`${to.x},${to.z}`); step; step = back.get(`${step.cell.x},${step.cell.z}`)) path.unshift(step.name);
  return path;
}

describe('generateMaze', () => {
  it.each([[3, 3], [5, 5], [9, 9], [4, 7]])('a %ix%i maze connects every cell on exactly one path', (w, h) => {
    for (let seed = 1; seed <= 30; seed++) {
      const maze = generateMaze(w, h, seeded(seed));
      expect(maze.distancesFrom({ x: 0, z: 0 }).size).toBe(w * h);
      let passages = 0;
      for (let z = 0; z < h; z++) {
        for (let x = 0; x < w; x++) {
          for (const [name, d] of Object.entries(DIRECTIONS)) {
            const next = { x: x + d.x, z: z + d.z };
            if (!maze.canMove({ x, z }, name)) continue;
            passages++;
            expect(maze.inside(next)).toBe(true);
            expect(maze.canMove(next, directionName({ x: -d.x, z: -d.z }))).toBe(true);
          }
        }
      }
      // A tree: one passage fewer than cells (each passage counted from both sides).
      expect(passages / 2).toBe(w * h - 1);
    }
  });
});

describe('createLevel', () => {
  it.each(STEPS)('step %i: goal is the farthest cell, pearls on distinct free cells', (step) => {
    const settings = STEP_SETTINGS[step];
    for (let seed = 1; seed <= 20; seed++) {
      const { maze, start, goal, pearls, shortest } = createLevel(settings, seeded(seed));
      const distances = maze.distancesFrom(start);
      expect(shortest).toBe(Math.max(...distances.values()));
      expect(distances.get(`${goal.x},${goal.z}`)).toBe(shortest);
      expect(pearls).toHaveLength(settings.pearls);
      const keys = [start, goal, ...pearls].map((c) => `${c.x},${c.z}`);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });
});

describe('createMazeRun', () => {
  it('finishes without mistakes on the right path', () => {
    const level = createLevel(STEP_SETTINGS[3], seeded(7));
    const run = createMazeRun(level);
    for (const direction of route(level.maze, level.start, level.goal)) run.move(direction);
    expect(run.finished).toBe(true);
    expect(run.result(level.shortest)).toEqual({ completed: true, mistakes: 0, total: level.shortest });
  });

  it('counts swimming against a wall as a mistake and stays in place', () => {
    const level = createLevel(STEP_SETTINGS[1], seeded(3));
    const run = createMazeRun(level);
    // The start is the top-left corner: north and west are always walls.
    expect(run.move('north')).toEqual({ kind: 'wall' });
    expect(run.move('west')).toEqual({ kind: 'wall' });
    expect(run.position).toEqual(level.start);
    expect(run.mistakes).toBe(2);
    for (const direction of route(level.maze, level.start, level.goal)) run.move(direction);
    expect(run.result(level.shortest).completed).toBe(false);
  });

  it('needs every pearl before the goal counts', () => {
    const level = createLevel(STEP_SETTINGS[5], seeded(11));
    const run = createMazeRun(level);
    let at = level.start;
    for (const direction of route(level.maze, at, level.goal)) run.move(direction);
    expect(run.finished).toBe(run.pearlsLeft === 0);
    for (const pearl of level.pearls) {
      for (const direction of route(level.maze, run.position, pearl)) run.move(direction);
    }
    expect(run.pearlsLeft).toBe(0);
    for (const direction of route(level.maze, run.position, level.goal)) run.move(direction);
    expect(run.finished).toBe(true);
    expect(run.move('north')).toEqual({ kind: 'ignored' });
  });
});

describe('startStepForAge', () => {
  it.each([[4, 1], [6, 3], [10, 7], [12, 7]])('age %i starts at step %i', (age, step) => {
    expect(startStepForAge(age)).toBe(step);
  });
});
