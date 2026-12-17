// "Lay a path": a field of ice floes with a few water holes, the penguin on one floe
// and a fish on another. The child lays arrow cards in a row and presses go; the
// penguin then walks one floe per card. Stepping into a hole or off the ice is a
// splash; the run ends there. Reaching the fish ends the run at once, even with
// cards left over.
import { settingsFor } from './steps.js';

export const DIRECTIONS = {
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
};

const MAX_TRIES = 400;

const key = ({ x, y }) => `${x},${y}`;
const pick = (list, random) => list[Math.floor(random() * list.length)];

export function directionFrom({ x, z }) {
  if (x < 0) return 'left';
  if (x > 0) return 'right';
  if (z < 0) return 'up';
  if (z > 0) return 'down';
  return null;
}

// The shortest way over the ice from `start` to `goal`, as a list of directions, or null.
export function shortestPath({ width, height, holes, start, goal }) {
  const blocked = new Set(holes.map(key));
  const cameFrom = new Map([[key(start), null]]);
  const queue = [start];
  while (queue.length > 0) {
    const cell = queue.shift();
    if (cell.x === goal.x && cell.y === goal.y) {
      const way = [];
      for (let at = key(cell); cameFrom.get(at); at = cameFrom.get(at).from) way.unshift(cameFrom.get(at).direction);
      return way;
    }
    for (const [direction, { dx, dy }] of Object.entries(DIRECTIONS)) {
      const next = { x: cell.x + dx, y: cell.y + dy };
      if (next.x < 0 || next.y < 0 || next.x >= width || next.y >= height) continue;
      if (blocked.has(key(next)) || cameFrom.has(key(next))) continue;
      cameFrom.set(key(next), { from: key(cell), direction });
      queue.push(next);
    }
  }
  return null;
}

function tryLevel({ width, height, holes: holeCount, length: [min, max], detour }, random) {
  const cells = [];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) cells.push({ x, y });
  const start = pick(cells, random);
  const goal = pick(cells, random);
  const straight = Math.abs(start.x - goal.x) + Math.abs(start.y - goal.y);
  if (straight < Math.min(min, 2) || straight > max) return null;
  const free = cells.filter((cell) => key(cell) !== key(start) && key(cell) !== key(goal));
  const holes = [];
  while (holes.length < holeCount) {
    const cell = pick(free, random);
    if (!holes.some((hole) => key(hole) === key(cell))) holes.push(cell);
  }
  const level = { width, height, holes, start, goal };
  const way = shortestPath(level);
  if (!way || way.length < min || way.length > max) return null;
  if (detour && way.length === straight) return null;
  // Holes should matter: at least one lies between the penguin and the fish.
  if (holeCount > 0) {
    const between = (hole) => hole.x >= Math.min(start.x, goal.x) && hole.x <= Math.max(start.x, goal.x) && hole.y >= Math.min(start.y, goal.y) && hole.y <= Math.max(start.y, goal.y);
    if (!holes.some(between)) return null;
  }
  return { ...level, shortest: way };
}

// A level: { width, height, holes: [{ x, y }], start, goal, shortest: [directions], maxCards }.
export function createPathLevel(step, random = Math.random) {
  const settings = settingsFor(step).path;
  for (let i = 0; i < MAX_TRIES; i++) {
    const level = tryLevel(settings, random);
    if (level) return { ...level, maxCards: settings.maxCards };
  }
  // Fallback, never needed in practice: the fish in the opposite corner, no holes.
  const level = { width: settings.width, height: settings.height, holes: [], start: { x: 0, y: 0 }, goal: { x: settings.width - 1, y: settings.height - 1 } };
  return { ...level, shortest: shortestPath(level), maxCards: Math.max(settings.maxCards, settings.width + settings.height) };
}

// Walks the cards. Returns { cells, outcome, failedAt }:
//   cells     where the penguin is after each card it walked (the last may be water)
//   outcome   'goal' (reached the fish), 'water' (fell into a hole or off the ice) or
//             'short' (all cards walked, the fish not reached)
//   failedAt  the index of the card that led into the water, else null
export function walk(level, cards) {
  const holes = new Set(level.holes.map(key));
  const cells = [];
  let at = level.start;
  for (let i = 0; i < cards.length; i++) {
    const { dx, dy } = DIRECTIONS[cards[i]];
    at = { x: at.x + dx, y: at.y + dy };
    cells.push(at);
    const offIce = at.x < 0 || at.y < 0 || at.x >= level.width || at.y >= level.height;
    if (offIce || holes.has(key(at))) return { cells, outcome: 'water', failedAt: i };
    if (at.x === level.goal.x && at.y === level.goal.y) return { cells, outcome: 'goal', failedAt: null };
  }
  return { cells, outcome: 'short', failedAt: null };
}

// One round of paths: counts the runs that missed the fish as mistakes. Every path
// must be solved to go on, so a round that is played to the end is completed.
export function createPathRound({ pathCount, nextLevel }) {
  let index = 0;
  let mistakes = 0;
  let runs = 0;
  let failsHere = 0;
  let level = nextLevel();
  return {
    get level() { return level; },
    get index() { return index; },
    get pathCount() { return pathCount; },
    get mistakes() { return mistakes; },
    get started() { return runs > 0; },
    get failsHere() { return failsHere; },
    get finished() { return level === null; },
    run(cards) {
      if (level === null) throw new Error('Round is already finished');
      runs++;
      const outcome = walk(level, cards);
      if (outcome.outcome !== 'goal') {
        mistakes++;
        failsHere++;
      }
      return outcome;
    },
    next() {
      index++;
      failsHere = 0;
      level = index < pathCount ? nextLevel() : null;
    },
    result() {
      return { completed: level === null, mistakes, total: pathCount };
    },
  };
}
