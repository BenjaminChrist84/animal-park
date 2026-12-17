import { describe, expect, it } from 'vitest';
import {
  FOUNTAIN_RADIUS,
  JETTY_START,
  START_POSITION,
  WALK_RADIUS,
  createPathGraph,
  keepClearSpots,
  onJetty,
  placeFurniture,
  placeStands,
} from './parkLayout.js';
import { islandDecoration, planDecoration, seededRandom } from './decorationPlan.js';
import { AVATAR_RADIUS, circle, createObstacleMap, decorationFootprints, jettyWalkway, parkFootprints, rectangle } from './obstacles.js';
import { planRoute, routeLength } from './pathfinding.js';

const stands = placeStands();
const furniture = placeFurniture(stands);
const graph = createPathGraph(stands);
const decoration = islandDecoration(stands);
const footprints = [...parkFootprints(stands, furniture), ...decorationFootprints(decoration)];
const island = createObstacleMap(footprints, { walkways: [jettyWalkway()] });

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const radius = (p) => Math.hypot(p.x, p.z);

// Whether every leg of `route`, starting at `from`, can be walked straight.
function walkable(map, from, route) {
  let previous = from;
  for (const point of route) {
    if (!map.lineFree(previous, point)) return false;
    previous = point;
  }
  return true;
}

// An open meadow with nothing on it but `footprints`.
const meadow = (...shapes) => createObstacleMap(shapes, { walkRadius: 10 });

describe('footprints from the park layout', () => {
  const ofKind = (kind) => footprints.filter((footprint) => footprint.kind === kind);

  it('has one footprint per stand, over the stand but not over its visit point', () => {
    const map = createObstacleMap(ofKind('stand'));
    expect(ofKind('stand')).toHaveLength(stands.length);
    for (const stand of stands) {
      expect(map.isFree(stand.position), stand.id).toBe(false);
      expect(map.isFree(stand.visitPoint), stand.id).toBe(true);
    }
  });

  it('covers the fountain, the benches, the flower beds, the signposts, the arch and the lamp posts', () => {
    expect(ofKind('fountain')).toEqual([expect.objectContaining({ x: 0, z: 0, radius: FOUNTAIN_RADIUS + 0.1 })]);
    expect(ofKind('bench')).toHaveLength(furniture.benches.length);
    expect(ofKind('flowerBed')).toHaveLength(furniture.flowerBeds.length);
    expect(ofKind('signpost')).toHaveLength(furniture.signposts.length);
    expect(furniture.signposts.length).toBeGreaterThan(4);
    expect(ofKind('arch')).toHaveLength(2);
    expect(ofKind('lampPost')).toHaveLength(furniture.lampPosts.length);
    const map = createObstacleMap(footprints);
    for (const spot of [...furniture.benches, ...furniture.flowerBeds, ...furniture.signposts, ...furniture.lampPosts]) {
      expect(map.isFree(spot)).toBe(false);
    }
    // Between the arch's pillars there is room to walk through.
    expect(map.isFree(furniture.arch)).toBe(true);
  });

  it('turns trees and bushes into footprints, but not flowers', () => {
    const trees = decoration.filter((item) => item.fades);
    expect(footprints.filter((footprint) => footprint.kind === 'tree').length).toBeGreaterThanOrEqual(trees.length);
    expect(footprints.some((footprint) => footprint.kind === 'plant')).toBe(true);
    const flower = decoration.find((item) => item.name.startsWith('flower'));
    expect(decorationFootprints([flower])).toEqual([]);
  });

  it('plans the decoration the same way every time', () => {
    expect(islandDecoration(stands)).toEqual(decoration);
    // Skipping numbers is the same as drawing them.
    const drawn = seededRandom(7);
    for (let i = 0; i < 5; i++) drawn();
    expect(seededRandom(7, 5)()).toBe(drawn());
  });

  it('keeps trees away from the plaza, the signposts, the flower beds and the arch', () => {
    const trees = decoration.filter((item) => item.fades);
    for (const spot of keepClearSpots(furniture)) {
      for (const tree of trees) expect(distance(tree.position, spot)).toBeGreaterThanOrEqual(spot.radius);
    }
    expect(planDecoration(seededRandom(1)).length).toBeGreaterThan(0);
  });
});

describe('obstacle map', () => {
  it('grows each footprint by the avatar’s radius', () => {
    const map = meadow(circle(0, 0, 1), rectangle(5, 0, 1, 0.5, 0));
    expect(map.isFree({ x: 1 + AVATAR_RADIUS - 0.01, z: 0 })).toBe(false);
    expect(map.isFree({ x: 1 + AVATAR_RADIUS + 0.01, z: 0 })).toBe(true);
    expect(map.isFree({ x: 5, z: 0.5 + AVATAR_RADIUS - 0.01 })).toBe(false);
    expect(map.isFree({ x: 5, z: 0.5 + AVATAR_RADIUS + 0.01 })).toBe(true);
  });

  it('turns rectangles like 3D objects', () => {
    // Turned by 90 degrees, the long side runs along z.
    const map = meadow(rectangle(0, 0, 2, 0.2, Math.PI / 2));
    expect(map.isFree({ x: 0, z: 1.8 })).toBe(false);
    expect(map.isFree({ x: 1.8, z: 0 })).toBe(true);
  });

  it('keeps the avatar on the island, and lets it walk onto the jetty', () => {
    expect(island.isFree({ x: 0, z: WALK_RADIUS + 0.5 })).toBe(false);
    expect(island.isFree(onJetty(0, 3))).toBe(true);
    expect(island.isFree(onJetty(1.5, 3))).toBe(false);
    expect(island.isFree(onJetty(0, 20))).toBe(false);
  });
});

describe('nearestFree', () => {
  const map = meadow(circle(0, 0, 1));

  it('keeps a free point as it is', () => {
    expect(map.nearestFree({ x: 3, z: 1 })).toEqual({ x: 3, z: 1 });
  });

  it('moves a point inside an obstacle to its edge, the nearest way', () => {
    const point = map.nearestFree({ x: 0.5, z: 0 });
    expect(map.isFree(point)).toBe(true);
    expect(point.x).toBeCloseTo(1 + AVATAR_RADIUS, 2);
    expect(point.z).toBeCloseTo(0, 6);
  });

  it('brings a point in the sea back to the shore', () => {
    const point = island.nearestFree({ x: 0, z: -40 });
    expect(island.isFree(point)).toBe(true);
    expect(radius(point)).toBeCloseTo(WALK_RADIUS, 1);
  });

  it('finds a free point between obstacles that overlap', () => {
    const crowded = meadow(circle(0, 0, 1), circle(1.2, 0, 1), circle(0.6, 0.9, 1));
    const point = crowded.nearestFree({ x: 0.6, z: 0.3 });
    expect(crowded.isFree(point)).toBe(true);
  });
});

describe('findRoute', () => {
  it('walks straight when nothing is in the way', () => {
    expect(meadow().findRoute({ x: -5, z: 0 }, { x: 5, z: 0 })).toEqual([{ x: 5, z: 0 }]);
  });

  it('walks round an obstacle in the way', () => {
    const map = meadow(circle(0, 0, 1.5));
    const from = { x: -5, z: 0.2 };
    const to = { x: 5, z: -0.1 };
    const route = map.findRoute(from, to);
    expect(route.length).toBeGreaterThan(1);
    expect(route.at(-1)).toEqual(to);
    expect(walkable(map, from, route)).toBe(true);
    // Round it, not a long detour.
    expect(routeLength(from, route)).toBeLessThan(distance(from, to) + 3);
  });

  it('goes round a stand to the meadow behind it', () => {
    const map = meadow(rectangle(0, 0, 2, 1.2, 0.4));
    const from = { x: 0, z: 4 };
    const to = { x: 0.3, z: -4 };
    const route = map.findRoute(from, to);
    expect(walkable(map, from, route)).toBe(true);
    expect(route.at(-1)).toEqual(to);
  });

  it('stops next to an obstacle when the tapped point is inside it', () => {
    const map = meadow(circle(0, 0, 1.5));
    const route = map.findRoute({ x: -5, z: 0 }, { x: 0.2, z: 0 });
    expect(map.isFree(route.at(-1))).toBe(true);
    expect(distance(route.at(-1), { x: 0, z: 0 })).toBeCloseTo(1.5 + AVATAR_RADIUS, 2);
  });

  it('crosses the plaza round the fountain', () => {
    const across = { x: 0, z: -3.2 };
    const route = island.findRoute(START_POSITION, across);
    expect(route.at(-1)).toEqual(across);
    expect(walkable(island, START_POSITION, route)).toBe(true);
  });

  it('reaches the end of the jetty and the space next to every signpost', () => {
    const goals = [onJetty(0, 5), ...furniture.signposts.map((post) => ({ x: post.x * 0.92, z: post.z * 0.92 }))];
    for (const goal of goals) {
      const route = island.findRoute(START_POSITION, goal);
      expect(route, JSON.stringify(goal)).not.toBeNull();
      expect(distance(route.at(-1), goal)).toBeLessThan(0.6);
      expect(walkable(island, START_POSITION, route)).toBe(true);
    }
    expect(radius(onJetty(0, 5))).toBeGreaterThan(JETTY_START);
  });

  it('is the same every time', () => {
    const goal = { x: -12, z: 6 };
    expect(island.findRoute(START_POSITION, goal)).toEqual(island.findRoute(START_POSITION, goal));
  });
});

describe('routes to the stands', () => {
  it('reaches every stand’s visit point from the plaza, along the paths and round everything', () => {
    for (const stand of stands) {
      const route = island.avoid(START_POSITION, planRoute(graph, START_POSITION, graph.standNodes[stand.id]));
      expect(distance(route.at(-1), stand.visitPoint), stand.id).toBeLessThan(1e-9);
      expect(walkable(island, START_POSITION, route), stand.id).toBe(true);
    }
  });

  it('keeps every path free, so walks along them need no detour', () => {
    for (const { a, b, kind } of graph.edges) expect(island.lineFree(graph.nodes[a], graph.nodes[b]), kind).toBe(true);
  });

  it('leads round a tree that stands between the avatar and the path', () => {
    const tree = footprints.find((footprint) => footprint.kind === 'tree');
    // Behind the tree, seen from the island's centre.
    const behind = { x: tree.x * (1 + 1.2 / radius(tree)), z: tree.z * (1 + 1.2 / radius(tree)) };
    const from = island.nearestFree(behind);
    const route = island.avoid(from, planRoute(graph, from, graph.standNodes.fox));
    expect(walkable(island, from, route)).toBe(true);
  });
});

describe('slide', () => {
  it('walks the full length when nothing is in the way', () => {
    const points = meadow().slide({ x: 0, z: 0 }, { x: 1, z: 0 }, 3);
    expect(points.at(-1).x).toBeCloseTo(3, 6);
    // A straight walk needs only its end point.
    expect(points).toHaveLength(1);
  });

  it('slides along an obstacle it meets at a slant, and gets past it', () => {
    const map = meadow(rectangle(2, 0, 0.2, 3, 0.5));
    const from = { x: 0, z: 0 };
    const points = map.slide(from, { x: 1, z: 0 }, 6);
    expect(walkable(map, from, points)).toBe(true);
    expect(points.at(-1).x).toBeGreaterThan(3);
  });

  it('walks round an obstacle met head-on instead of stopping dead', () => {
    const map = meadow(circle(0, -3, 1));
    const from = { x: 0, z: 0 };
    const points = map.slide(from, { x: 0, z: -1 }, 3);
    expect(points.length).toBeGreaterThan(1);
    expect(routeLength(from, points)).toBeGreaterThan(2.5);
    expect(points.every((point) => map.isFree(point))).toBe(true);
  });

  it('slides along the shore but does not walk into the sea', () => {
    const map = meadow();
    const points = map.slide({ x: 0, z: 9.5 }, { x: 1, z: 1 }, 3);
    expect(points.every((point) => radius(point) <= 10 + 1e-6)).toBe(true);
    expect(points.at(-1).x).toBeGreaterThan(1);
    expect(map.slide({ x: 0, z: 10 }, { x: 0, z: 1 }, 3)).toEqual([]);
  });

  it('never ends inside an obstacle on the island', () => {
    for (const [dx, dz] of [[0, -1], [1, 0], [-1, 0], [0, 1], [0.7, -0.7]]) {
      let position = START_POSITION;
      for (let press = 0; press < 8; press++) {
        const points = island.slide(position, { x: dx, z: dz }, 3);
        expect(walkable(island, position, points)).toBe(true);
        position = points.at(-1) ?? position;
      }
      expect(island.isFree(position)).toBe(true);
    }
  });
});
