// One play-through of a maze level: where the octopus is, which pearls are left,
// and how many times it swam against a wall (each one is a mistake).
import { DIRECTIONS } from './maze.js';

const key = ({ x, z }) => `${x},${z}`;

export function createMazeRun({ maze, start, goal, pearls }) {
  let position = { ...start };
  let mistakes = 0;
  let finished = false;
  const left = new Set(pearls.map(key));

  return {
    get position() { return position; },
    get mistakes() { return mistakes; },
    get finished() { return finished; },
    get pearlsLeft() { return left.size; },

    // Returns what happened: { kind: 'moved', pearl, finished } | { kind: 'wall' } | { kind: 'ignored' }.
    move(direction) {
      if (finished || !DIRECTIONS[direction]) return { kind: 'ignored' };
      if (!maze.canMove(position, direction)) {
        mistakes++;
        return { kind: 'wall' };
      }
      const d = DIRECTIONS[direction];
      position = { x: position.x + d.x, z: position.z + d.z };
      const pearl = left.delete(key(position)) ? { ...position } : null;
      finished = key(position) === key(goal) && left.size === 0;
      return { kind: 'moved', pearl, finished, atGoal: key(position) === key(goal) };
    },

    result(total) {
      if (!finished) throw new Error('The maze is not finished yet');
      return { completed: mistakes === 0, mistakes, total };
    },
  };
}
