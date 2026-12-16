// Obstacles on the island: what the avatar walks around instead of through.
// Every obstacle has a simple footprint on the ground (a circle or a turned
// rectangle), built once from the park layout and the decoration plan. No
// raycasts, no 3D: plain { x, z } points, so it can be tested in Node.
//
// The obstacle map grows each footprint by the avatar's radius, so the
// avatar's centre only has to keep out of the grown shapes. It also knows the
// walkable area: the grass up to WALK_RADIUS and walkways such as the jetty.
import { FOUNTAIN_RADIUS, JETTY_PLANKS, JETTY_PLANK_GAP, JETTY_WIDTH, PATH_WIDTH, WALK_RADIUS, onJetty } from './parkLayout.js';

export const AVATAR_RADIUS = 0.3;

// A round footprint.
export const circle = (x, z, radius, kind) => ({ shape: 'circle', x, z, radius, kind });
// A rectangle centred at (x, z), turned about y by `rotationY` like a 3D
// object: `halfWidth` along its own x, `halfDepth` along its own z.
export const rectangle = (x, z, halfWidth, halfDepth, rotationY, kind) => ({ shape: 'rectangle', x, z, halfWidth, halfDepth, rotationY, kind });

// Between a frame (position and rotationY) and its own coordinates.
function toLocal(frame, point) {
  const dx = point.x - frame.x;
  const dz = point.z - frame.z;
  const cos = Math.cos(frame.rotationY);
  const sin = Math.sin(frame.rotationY);
  return { x: dx * cos - dz * sin, z: dx * sin + dz * cos };
}
function toWorld(frame, local) {
  const cos = Math.cos(frame.rotationY);
  const sin = Math.sin(frame.rotationY);
  return { x: frame.x + local.x * cos + local.z * sin, z: frame.z - local.x * sin + local.z * cos };
}

// A stand with its counter, awning and the decoration next to it, generously:
// it reaches a little further back than forward, to the counter's front.
const STAND_HALF_WIDTH = 2.0;
const STAND_FRONT = 1.15;
const STAND_BACK = 1.3;

// Footprints of the stands and the park's furniture.
// `stands` come from placeStands, `furniture` from placeFurniture.
export function parkFootprints(stands, furniture) {
  const footprints = [];
  for (const stand of stands) {
    const frame = { ...stand.position, rotationY: stand.rotationY };
    const centre = toWorld(frame, { x: 0, z: (STAND_FRONT - STAND_BACK) / 2 });
    footprints.push({ ...rectangle(centre.x, centre.z, STAND_HALF_WIDTH, (STAND_FRONT + STAND_BACK) / 2, stand.rotationY, 'stand'), id: stand.id });
  }
  footprints.push(circle(0, 0, FOUNTAIN_RADIUS + 0.1, 'fountain'));
  for (const bench of furniture.benches) {
    // The seat and the backrest behind it.
    const centre = toWorld(bench, { x: 0, z: -0.02 });
    footprints.push(rectangle(centre.x, centre.z, 0.68, 0.25, bench.rotationY, 'bench'));
  }
  for (const bed of furniture.flowerBeds) footprints.push(circle(bed.x, bed.z, 1.2, 'flowerBed'));
  // Only the post: the arrow boards are above the avatar's head.
  for (const post of furniture.signposts) footprints.push(circle(post.x, post.z, 0.15, 'signpost'));
  for (const side of [-1, 1]) {
    const pillar = toWorld(furniture.arch, { x: side * 1.45, z: 0 });
    footprints.push(circle(pillar.x, pillar.z, 0.17, 'arch'));
  }
  for (const lamp of furniture.lampPosts) footprints.push(circle(lamp.x, lamp.z, 0.17, 'lampPost'));
  return footprints;
}

// The trunk or body of each Nature Kit model at scale 1. Flowers and
// mushrooms are small and walkable.
const DECORATION_RADII = {
  tree_default: 0.14,
  tree_oak: 0.14,
  tree_fat: 0.16,
  tree_detailed: 0.14,
  tree_palmDetailedTall: 0.1,
  tree_palmShort: 0.1,
  plant_bushDetailed: 0.28,
  plant_bushLarge: 0.18,
  stump_round: 0.17,
  log: 0.3,
  stone_largeA: 0.3,
};

// Footprints of the planned decoration (see decorationPlan.js).
export function decorationFootprints(items) {
  return items
    .filter((item) => DECORATION_RADII[item.name])
    .map((item) => circle(item.position.x, item.position.z, DECORATION_RADII[item.name] * item.scale, item.name.startsWith('tree') ? 'tree' : 'plant'));
}

// The jetty as a walkway: a strip from the grass over the beach to the end of
// the planks, a little narrower than the planks.
export function jettyWalkway() {
  return { a: onJetty(0, -(PATH_WIDTH + 1.6)), b: onJetty(0, (JETTY_PLANKS - 1) * JETTY_PLANK_GAP - 0.2), halfWidth: JETTY_WIDTH / 2 - 0.25 };
}

const EPSILON = 1e-6;
const CLEARANCE = 1e-3;
const SQRT2 = Math.SQRT2;

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function closestOnSegment(point, a, b) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.z - a.z) * dz) / lengthSquared));
  return { x: a.x + dx * t, z: a.z + dz * t };
}

function grow(footprint, margin) {
  return footprint.shape === 'circle'
    ? { ...footprint, radius: footprint.radius + margin }
    : { ...footprint, halfWidth: footprint.halfWidth + margin, halfDepth: footprint.halfDepth + margin };
}

// Whether `point` lies inside the shape (its border counts as outside).
function inside(shape, point) {
  if (shape.shape === 'circle') return distance(shape, point) < shape.radius - EPSILON;
  const local = toLocal(shape, point);
  return Math.abs(local.x) < shape.halfWidth - EPSILON && Math.abs(local.z) < shape.halfDepth - EPSILON;
}

// The nearest point just outside the shape, for a point inside it.
function surfaceOf(shape, point) {
  if (shape.shape === 'circle') {
    const dx = point.x - shape.x;
    const dz = point.z - shape.z;
    const length = Math.hypot(dx, dz);
    const [ux, uz] = length < EPSILON ? [0, 1] : [dx / length, dz / length];
    return { x: shape.x + ux * (shape.radius + CLEARANCE), z: shape.z + uz * (shape.radius + CLEARANCE) };
  }
  const local = toLocal(shape, point);
  const sign = (value) => (value < 0 ? -1 : 1);
  if (shape.halfWidth - Math.abs(local.x) < shape.halfDepth - Math.abs(local.z)) local.x = sign(local.x) * (shape.halfWidth + CLEARANCE);
  else local.z = sign(local.z) * (shape.halfDepth + CLEARANCE);
  return toWorld(shape, local);
}

// Whether the segment from `a` to `b` passes through the inside of the shape.
function crosses(shape, a, b) {
  if (shape.shape === 'circle') return distance(shape, closestOnSegment(shape, a, b)) < shape.radius - EPSILON;
  // Clips the segment against the rectangle in its own frame (Liang–Barsky).
  const start = toLocal(shape, a);
  const end = toLocal(shape, b);
  const dx = end.x - start.x;
  const dz = end.z - start.z;
  let t0 = 0;
  let t1 = 1;
  const w = shape.halfWidth - EPSILON;
  const h = shape.halfDepth - EPSILON;
  for (const [p, q] of [[-dx, start.x + w], [dx, w - start.x], [-dz, start.z + h], [dz, h - start.z]]) {
    if (Math.abs(p) < 1e-12) {
      if (q <= 0) return false;
    } else {
      const t = q / p;
      if (p < 0) t0 = Math.max(t0, t);
      else t1 = Math.min(t1, t);
      if (t0 >= t1) return false;
    }
  }
  return t1 - t0 > 1e-9;
}

// A small binary heap of [priority, order, value], lowest priority first;
// `order` keeps equal priorities in insertion order, so results are deterministic.
function createHeap() {
  const items = [];
  const less = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
  return {
    get size() {
      return items.length;
    },
    push(item) {
      items.push(item);
      for (let i = items.length - 1; i > 0; ) {
        const parent = (i - 1) >> 1;
        if (!less(items[i], items[parent])) break;
        [items[i], items[parent]] = [items[parent], items[i]];
        i = parent;
      }
    },
    pop() {
      const top = items[0];
      const last = items.pop();
      if (items.length > 0) {
        items[0] = last;
        for (let i = 0; ; ) {
          const left = 2 * i + 1;
          const right = left + 1;
          let smallest = i;
          if (left < items.length && less(items[left], items[smallest])) smallest = left;
          if (right < items.length && less(items[right], items[smallest])) smallest = right;
          if (smallest === i) break;
          [items[i], items[smallest]] = [items[smallest], items[i]];
          i = smallest;
        }
      }
      return top;
    },
  };
}

// Builds the obstacle map. `walkways` are strips { a, b, halfWidth } that may
// be walked beyond the round walking area (the jetty).
export function createObstacleMap(footprints, { walkRadius = WALK_RADIUS, walkways = [], margin = AVATAR_RADIUS, cellSize = 0.5 } = {}) {
  const shapes = footprints.map((footprint) => grow(footprint, margin));

  const inArea = (point) =>
    Math.hypot(point.x, point.z) <= walkRadius + EPSILON ||
    walkways.some((way) => distance(point, closestOnSegment(point, way.a, way.b)) <= way.halfWidth + EPSILON);

  // The nearest point of the walkable area.
  function clampToArea(point) {
    if (inArea(point)) return point;
    const length = Math.hypot(point.x, point.z);
    let best = { x: (point.x / length) * (walkRadius - CLEARANCE), z: (point.z / length) * (walkRadius - CLEARANCE) };
    for (const way of walkways) {
      const centre = closestOnSegment(point, way.a, way.b);
      const gap = distance(point, centre);
      const onEdge = {
        x: centre.x + ((point.x - centre.x) / gap) * (way.halfWidth - CLEARANCE),
        z: centre.z + ((point.z - centre.z) / gap) * (way.halfWidth - CLEARANCE),
      };
      if (distance(point, onEdge) < distance(point, best)) best = onEdge;
    }
    return best;
  }

  const isFree = (point) => inArea(point) && !shapes.some((shape) => inside(shape, point));

  // Pushes a point out of every obstacle it is in, and back into the walkable
  // area. The result may still be stuck between two obstacles; see isFree.
  function pushOut(point) {
    let current = clampToArea({ x: point.x, z: point.z });
    for (let round = 0; round < 6; round++) {
      let moved = false;
      for (const shape of shapes) {
        if (inside(shape, current)) {
          current = surfaceOf(shape, current);
          moved = true;
        }
      }
      current = clampToArea(current);
      if (!moved) break;
    }
    return current;
  }

  // Whether the avatar can walk straight from `a` to `b`.
  function lineFree(a, b) {
    if (shapes.some((shape) => crosses(shape, a, b))) return false;
    // The walking area is round with strips attached, so check along the way.
    const steps = Math.max(1, Math.ceil(distance(a, b) / 0.2));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      if (!inArea({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t })) return false;
    }
    return true;
  }

  // --- A grid over the walkable area, for finding ways around obstacles ---
  const ends = walkways.flatMap((way) => [way.a, way.b].map((p) => ({ x: p.x, z: p.z, r: way.halfWidth })));
  const minX = Math.floor(Math.min(-walkRadius, ...ends.map((p) => p.x - p.r)) / cellSize) * cellSize;
  const maxX = Math.max(walkRadius, ...ends.map((p) => p.x + p.r));
  const minZ = Math.floor(Math.min(-walkRadius, ...ends.map((p) => p.z - p.r)) / cellSize) * cellSize;
  const maxZ = Math.max(walkRadius, ...ends.map((p) => p.z + p.r));
  const columns = Math.ceil((maxX - minX) / cellSize);
  const rows = Math.ceil((maxZ - minZ) / cellSize);
  const centreOf = (cell) => ({ x: minX + ((cell % columns) + 0.5) * cellSize, z: minZ + (Math.floor(cell / columns) + 0.5) * cellSize });
  const open = new Uint8Array(columns * rows);
  for (let cell = 0; cell < open.length; cell++) open[cell] = isFree(centreOf(cell)) ? 1 : 0;

  function cellAt(point) {
    const column = Math.floor((point.x - minX) / cellSize);
    const row = Math.floor((point.z - minZ) / cellSize);
    return column >= 0 && column < columns && row >= 0 && row < rows ? row * columns + column : -1;
  }

  // The open cell nearest to `point`, preferring one it can see.
  function entryCell(point) {
    const home = cellAt(point);
    let best = -1;
    let bestScore = Infinity;
    const column = (point.x - minX) / cellSize;
    const row = (point.z - minZ) / cellSize;
    for (let radius = 1; radius <= 4 && best < 0; radius++) {
      for (let r = Math.floor(row) - radius; r <= Math.floor(row) + radius; r++) {
        for (let c = Math.floor(column) - radius; c <= Math.floor(column) + radius; c++) {
          if (r < 0 || r >= rows || c < 0 || c >= columns) continue;
          const cell = r * columns + c;
          if (!open[cell]) continue;
          const centre = centreOf(cell);
          const score = distance(point, centre) + (cell === home || lineFree(point, centre) ? 0 : 100);
          if (score < bestScore) {
            bestScore = score;
            best = cell;
          }
        }
      }
    }
    if (best >= 0) return best;
    for (let cell = 0; cell < open.length; cell++) {
      if (open[cell] && distance(point, centreOf(cell)) < bestScore) {
        bestScore = distance(point, centreOf(cell));
        best = cell;
      }
    }
    return best;
  }

  // A* over the open cells, in eight directions, without cutting corners.
  function searchCells(start, goal) {
    const cost = new Float64Array(open.length).fill(Infinity);
    const previous = new Int32Array(open.length).fill(-1);
    const done = new Uint8Array(open.length);
    const goalColumn = goal % columns;
    const goalRow = Math.floor(goal / columns);
    const estimate = (cell) => {
      const dx = Math.abs((cell % columns) - goalColumn);
      const dz = Math.abs(Math.floor(cell / columns) - goalRow);
      return Math.max(dx, dz) + (SQRT2 - 1) * Math.min(dx, dz);
    };
    const heap = createHeap();
    let order = 0;
    cost[start] = 0;
    heap.push([estimate(start), order++, start]);
    while (heap.size > 0) {
      const [, , cell] = heap.pop();
      if (done[cell]) continue;
      if (cell === goal) break;
      done[cell] = 1;
      const column = cell % columns;
      const row = Math.floor(cell / columns);
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dz === 0) continue;
          const c = column + dx;
          const r = row + dz;
          if (c < 0 || c >= columns || r < 0 || r >= rows) continue;
          const next = r * columns + c;
          if (!open[next] || done[next]) continue;
          if (dx !== 0 && dz !== 0 && !(open[row * columns + c] && open[r * columns + column])) continue;
          const step = dx !== 0 && dz !== 0 ? SQRT2 : 1;
          if (cost[cell] + step < cost[next]) {
            cost[next] = cost[cell] + step;
            previous[next] = cell;
            heap.push([cost[next] + estimate(next), order++, next]);
          }
        }
      }
    }
    if (cost[goal] === Infinity) return null;
    const cells = [];
    for (let cell = goal; cell >= 0; cell = previous[cell]) cells.unshift(cell);
    return cells;
  }

  // Leaves out every point the avatar can skip by walking straight on.
  function straighten(points) {
    const result = [];
    let anchor = points[0];
    for (let i = 1; i < points.length; i++) {
      if (i === points.length - 1 || !lineFree(anchor, points[i + 1])) {
        result.push(points[i]);
        anchor = points[i];
      }
    }
    return result;
  }

  const map = {
    footprints,
    inArea,
    isFree,
    lineFree,
    pushOut,

    // The free point nearest to `point` (the point itself if it is free).
    nearestFree(point) {
      if (isFree(point)) return { x: point.x, z: point.z };
      const pushed = pushOut(point);
      if (isFree(pushed)) return pushed;
      const cell = entryCell(point);
      return cell < 0 ? pushed : centreOf(cell);
    },

    // The points to walk through from `from` to `to`, around the obstacles,
    // or null if there is no way. An unreachable `to` is moved to the nearest free point.
    findRoute(from, to) {
      const goal = map.nearestFree(to);
      if (lineFree(from, goal)) return [goal];
      const start = entryCell(from);
      const end = entryCell(goal);
      if (start < 0 || end < 0) return null;
      const cells = searchCells(start, end);
      if (!cells) return null;
      return straighten([from, ...cells.map(centreOf), goal]);
    },

    // Keeps a planned route (such as one along the paths) but walks around
    // obstacles on any leg that would go through one.
    avoid(from, route) {
      const result = [];
      let previous = from;
      for (const point of route) {
        const around = lineFree(previous, point) ? null : map.findRoute(previous, point);
        if (around) result.push(...around.slice(0, -1));
        result.push(point);
        previous = point;
      }
      return result;
    },

    // Walks `length` from `from` in `direction` ({ x, z }), sliding along
    // obstacles and steering round them. Head-on into an obstacle it walks
    // along its side, always to the same side, so it never dithers. At the
    // shore it slides but does not turn away. Returns the points of the way.
    slide(from, direction, length, step = 0.1) {
      const size = Math.hypot(direction.x, direction.z);
      if (size < EPSILON) return [];
      const forward = { x: direction.x / size, z: direction.z / size };
      let position = isFree(from) ? { x: from.x, z: from.z } : map.nearestFree(from);
      const start = position;
      const points = [];
      let travelled = 0;
      let side = 0;
      while (travelled < length - EPSILON) {
        const want = Math.min(step, length - travelled);
        const target = (angle) => {
          const cos = Math.cos(angle);
          const sin = Math.sin(angle);
          return { x: position.x + (forward.x * cos - forward.z * sin) * want, z: position.z + (forward.x * sin + forward.z * cos) * want };
        };
        const ahead = target(0);
        const straight = pushOut(ahead);
        const progressOf = (point) => (point.x - position.x) * forward.x + (point.z - position.z) * forward.z;
        const fits = (point) => isFree(point) && lineFree(position, point);
        let next = fits(straight) && progressOf(straight) > want * 0.3 ? straight : null;
        if (next) side = 0;
        else if (inArea(ahead)) {
          // Something is in the way: steer to the side it already pushes towards.
          if (side === 0) side = forward.x * (straight.z - position.z) - forward.z * (straight.x - position.x) < 0 ? -1 : 1;
          for (const angle of [0.6, -0.6, 1.2, -1.2, Math.PI / 2].map((a) => a * side)) {
            const candidate = pushOut(target(angle));
            const sideways = Math.abs(angle) === Math.PI / 2;
            if (fits(candidate) && (sideways ? distance(position, candidate) > want * 0.5 : progressOf(candidate) > want * 0.3)) {
              next = candidate;
              break;
            }
          }
        }
        if (!next) break;
        travelled += distance(position, next);
        position = next;
        // Points on a straight line need no point in between.
        const [before, last] = [points.at(-2) ?? start, points.at(-1)];
        if (last && distance(last, closestOnSegment(last, before, next)) < 0.01 && lineFree(before, next)) points[points.length - 1] = next;
        else points.push(next);
      }
      return points;
    },
  };
  return map;
}
