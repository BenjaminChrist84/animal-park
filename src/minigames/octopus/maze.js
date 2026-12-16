// A maze on a grid of cells. x grows to the right (east), z grows downwards (south).
// Every cell can reach every other cell on exactly one path ("perfect maze").

export const DIRECTIONS = {
  north: { x: 0, z: -1 },
  south: { x: 0, z: 1 },
  east: { x: 1, z: 0 },
  west: { x: -1, z: 0 },
};

const OPPOSITE = { north: 'south', south: 'north', east: 'west', west: 'east' };

export function directionName({ x, z }) {
  return Object.keys(DIRECTIONS).find((name) => DIRECTIONS[name].x === x && DIRECTIONS[name].z === z) ?? null;
}

const key = ({ x, z }) => `${x},${z}`;

function shuffle(random, items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Depth-first carving ("recursive backtracker"): long, winding corridors that suit children.
export function generateMaze(width, height, random = Math.random) {
  const open = Array.from({ length: height }, () =>
    Array.from({ length: width }, () => ({ north: false, south: false, east: false, west: false })),
  );
  const inside = ({ x, z }) => x >= 0 && z >= 0 && x < width && z < height;
  const visited = new Set([key({ x: 0, z: 0 })]);
  const stack = [{ x: 0, z: 0 }];

  while (stack.length > 0) {
    const cell = stack[stack.length - 1];
    const next = shuffle(random, Object.keys(DIRECTIONS))
      .map((name) => ({ name, cell: { x: cell.x + DIRECTIONS[name].x, z: cell.z + DIRECTIONS[name].z } }))
      .find(({ cell: c }) => inside(c) && !visited.has(key(c)));
    if (!next) {
      stack.pop();
      continue;
    }
    open[cell.z][cell.x][next.name] = true;
    open[next.cell.z][next.cell.x][OPPOSITE[next.name]] = true;
    visited.add(key(next.cell));
    stack.push(next.cell);
  }

  return createMaze(width, height, open);
}

export function createMaze(width, height, open) {
  return {
    width,
    height,
    open,
    inside: ({ x, z }) => x >= 0 && z >= 0 && x < width && z < height,
    // True if the octopus can swim from `cell` one step in `direction` ('north', …).
    canMove(cell, direction) {
      return Boolean(open[cell.z]?.[cell.x]?.[direction]);
    },
    // Steps from `from` to every cell, as a map "x,z" -> distance.
    distancesFrom(from) {
      const distances = new Map([[key(from), 0]]);
      const queue = [from];
      while (queue.length > 0) {
        const cell = queue.shift();
        for (const [name, d] of Object.entries(DIRECTIONS)) {
          if (!open[cell.z][cell.x][name]) continue;
          const next = { x: cell.x + d.x, z: cell.z + d.z };
          if (distances.has(key(next))) continue;
          distances.set(key(next), distances.get(key(cell)) + 1);
          queue.push(next);
        }
      }
      return distances;
    },
  };
}

const parse = (k) => {
  const [x, z] = k.split(',').map(Number);
  return { x, z };
};

// Start in the top-left corner, goal on the cell farthest from it, and pearls
// spread over the maze: each one as far as possible from start, goal and the others.
export function createLevel({ width, height, pearls }, random = Math.random) {
  const maze = generateMaze(width, height, random);
  const start = { x: 0, z: 0 };
  const fromStart = maze.distancesFrom(start);
  const [goalKey] = [...fromStart.entries()].reduce((best, entry) => (entry[1] > best[1] ? entry : best));
  const goal = parse(goalKey);

  const placed = [];
  const taken = [start, goal];
  for (let i = 0; i < pearls; i++) {
    const distanceMaps = taken.map((cell) => maze.distancesFrom(cell));
    let best = null;
    for (const cellKey of shuffle(random, [...fromStart.keys()])) {
      if (taken.some((c) => key(c) === cellKey)) continue;
      const nearest = Math.min(...distanceMaps.map((m) => m.get(cellKey)));
      if (!best || nearest > best.nearest) best = { cellKey, nearest };
    }
    const pearl = parse(best.cellKey);
    placed.push(pearl);
    taken.push(pearl);
  }

  return { maze, start, goal, pearls: placed, shortest: fromStart.get(goalKey) };
}
