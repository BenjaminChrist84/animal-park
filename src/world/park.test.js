import { describe, expect, it } from 'vitest';
import {
  BEACH_RADIUS,
  ISLAND_RADIUS,
  JETTY_ANGLE,
  LOOP_RADIUS,
  OUTER_LOOP_RADIUS,
  PLAZA_RADIUS,
  START_HEADING,
  START_POSITION,
  STAND_LAYOUT,
  compass,
  createPathGraph,
  placeFurniture,
  placeStands,
} from './parkLayout.js';
import { nearestOnPaths, planRoute, routeLength, shortestPath } from './pathfinding.js';
import { followWeight, nextHeading, screenToGround, shortestAngle, targetHeading } from './cameraRig.js';

const stands = placeStands();
const graph = createPathGraph(stands);
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const radius = (p) => Math.hypot(p.x, p.z);
const STAND_FOOTPRINT = 3.2; // half the width of a stand with its decoration, generously

describe('park layout', () => {
  it('has eight inner stands and the outer ones, each animal once', () => {
    const ids = stands.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(stands.filter((s) => !s.outer).map((s) => s.id)).toEqual(
      expect.arrayContaining(['fox', 'owl', 'octopus', 'bear', 'chameleon', 'bee', 'rooster', 'rabbit']),
    );
    expect(stands.filter((s) => s.outer).map((s) => s.id)).toEqual(expect.arrayContaining(['elephant', 'frog', 'parrot']));
  });

  it('puts the outer stands beyond the outer round path, never on the way to the jetty', () => {
    for (const stand of stands.filter((s) => s.outer)) {
      expect(radius(stand.visitPoint)).toBeGreaterThan(OUTER_LOOP_RADIUS);
      expect(stand.angle).not.toBe(JETTY_ANGLE);
    }
  });

  it('spreads the stands all around the island, also behind the start', () => {
    const quarters = new Set(stands.map((s) => Math.floor(((s.angle + 360) % 360) / 90)));
    expect(quarters.size).toBe(4);
    expect(stands.some((s) => s.position.z > START_POSITION.z)).toBe(true);
  });

  it('keeps the stands apart from each other', () => {
    for (const a of stands) {
      for (const b of stands) {
        if (a !== b) expect(distance(a.position, b.position)).toBeGreaterThan(2 * STAND_FOOTPRINT);
      }
    }
  });

  it('keeps every stand on the grass, outside the round path', () => {
    for (const stand of stands) {
      expect(radius(stand.position) + 1.5).toBeLessThan(ISLAND_RADIUS);
      expect(radius(stand.visitPoint)).toBeGreaterThan(LOOP_RADIUS);
    }
  });

  it('turns every stand towards the plaza', () => {
    for (const stand of stands) {
      const front = { x: Math.sin(stand.rotationY), z: Math.cos(stand.rotationY) };
      const toCentre = { x: -stand.position.x / radius(stand.position), z: -stand.position.z / radius(stand.position) };
      expect(front.x * toCentre.x + front.z * toCentre.z).toBeCloseTo(1, 6);
      // The visit point is in front of the counter.
      expect(radius(stand.visitPoint)).toBeLessThan(radius(stand.position));
    }
  });

  it('puts the octopus between the round paths, next to the way to the jetty', () => {
    const octopus = stands.find((s) => s.id === 'octopus');
    expect(radius(octopus.position)).toBeGreaterThan(15);
    expect(Math.abs(octopus.angle - JETTY_ANGLE)).toBeLessThanOrEqual(45);
    expect(BEACH_RADIUS).toBeGreaterThan(ISLAND_RADIUS);
  });

  it('starts on the plaza, looking north', () => {
    expect(radius(START_POSITION)).toBeLessThan(PLAZA_RADIUS);
    expect(Math.cos(START_HEADING)).toBeCloseTo(-1);
  });

  it('measures compass angles clockwise from north', () => {
    expect(compass(0, 1).z).toBeCloseTo(-1);
    expect(compass(90, 1).x).toBeCloseTo(1);
    expect(compass(180, 1).z).toBeCloseTo(1);
  });
});

describe('path network', () => {
  it('reaches every stand from the plaza', () => {
    const plazaEntry = nearestOnPaths(graph, START_POSITION);
    expect(plazaEntry.distance).toBeLessThan(0.01);
    for (const stand of STAND_LAYOUT) {
      const path = shortestPath(graph, [{ node: plazaEntry.edge.a, cost: 0 }], graph.standNodes[stand.id]);
      expect(path, stand.id).not.toBeNull();
    }
  });

  it('ends each stand branch at its visit point', () => {
    for (const stand of stands) {
      const node = graph.nodes[graph.standNodes[stand.id]];
      expect(distance(node, stand.visitPoint)).toBeLessThan(1e-9);
    }
  });

  it('does not lead any path through a stand', () => {
    for (const { a, b, kind } of graph.edges) {
      for (let t = 0; t <= 1; t += 0.1) {
        const point = { x: graph.nodes[a].x + (graph.nodes[b].x - graph.nodes[a].x) * t, z: graph.nodes[a].z + (graph.nodes[b].z - graph.nodes[a].z) * t };
        for (const stand of stands) expect(distance(point, stand.position), `${kind} through ${stand.id}`).toBeGreaterThan(1.9);
      }
    }
  });

  it('keeps the walking ring around the fountain off the fountain', () => {
    for (const { a, b, kind } of graph.edges.filter((e) => e.kind === 'ring')) {
      const middle = { x: (graph.nodes[a].x + graph.nodes[b].x) / 2, z: (graph.nodes[a].z + graph.nodes[b].z) / 2 };
      expect(radius(middle), kind).toBeGreaterThan(1.9);
    }
  });
});

describe('shortestPath', () => {
  // Two ways from 0 to 2: over 1 (length 2) or over 3 (length 3 + about 2.2).
  const square = {
    nodes: [{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 1, z: 1 }, { x: 0, z: 3 }],
    edges: [{ a: 0, b: 1 }, { a: 1, b: 2 }, { a: 0, b: 3 }, { a: 3, b: 2 }],
  };

  it('takes the shorter way', () => {
    expect(shortestPath(square, [{ node: 0, cost: 0 }], 2)).toEqual([0, 1, 2]);
  });

  it('starts from the cheaper of several start nodes', () => {
    expect(shortestPath(square, [{ node: 0, cost: 10 }, { node: 3, cost: 0 }], 2)).toEqual([3, 2]);
  });

  it('returns null without a way', () => {
    const apart = { nodes: [{ x: 0, z: 0 }, { x: 1, z: 0 }], edges: [] };
    expect(shortestPath(apart, [{ node: 0, cost: 0 }], 1)).toBeNull();
  });
});

describe('planRoute', () => {
  it('walks from the start along the paths to a stand behind the start', () => {
    const rabbit = graph.standNodes.rabbit;
    const route = planRoute(graph, START_POSITION, rabbit);
    expect(route.at(-1)).toEqual(graph.nodes[rabbit]);
    // Every point of the way lies on the paths.
    for (const point of route) expect(nearestOnPaths(graph, point).distance).toBeLessThan(1e-6);
    // It goes out on the south spoke and round, not through the fountain.
    expect(route.every((point) => radius(point) > 1.9)).toBe(true);
    expect(routeLength(START_POSITION, route)).toBeLessThan(16);
  });

  it('takes the short way round the loop', () => {
    const fromBear = stands.find((s) => s.id === 'bear').visitPoint;
    const route = planRoute(graph, fromBear, graph.standNodes.octopus);
    // Bear and octopus are neighbours: no detour over the plaza or the far side.
    expect(route.every((point) => point.x > 0 && radius(point) > LOOP_RADIUS - 0.01)).toBe(true);
  });

  it('goes round the loop between opposite stands instead of over the plaza', () => {
    const fromBear = stands.find((s) => s.id === 'bear').visitPoint;
    const route = planRoute(graph, fromBear, graph.standNodes.rooster);
    expect(route.every((point) => radius(point) > LOOP_RADIUS - 0.01)).toBe(true);
  });

  it('first walks onto the nearest path from somewhere on the meadow', () => {
    const meadow = { x: 5, z: 5 };
    const route = planRoute(graph, meadow, graph.standNodes.fox);
    const entry = nearestOnPaths(graph, meadow);
    expect(route[0]).toEqual(entry.point);
  });

  it('walks straight to the stand when it is closer than any path', () => {
    const owl = stands.find((s) => s.id === 'owl');
    const nextToOwl = { x: owl.visitPoint.x + 0.5, z: owl.visitPoint.z + 1.6 };
    const near = compass(owl.angle, radius(owl.visitPoint) + 0.3);
    const route = planRoute(graph, near, graph.standNodes.owl);
    expect(route).toEqual([graph.nodes[graph.standNodes.owl]]);
    expect(planRoute(graph, nextToOwl, graph.standNodes.owl).at(-1)).toEqual(graph.nodes[graph.standNodes.owl]);
  });

  it('gives just the goal when the avatar already stands there, so it arrives at once', () => {
    const node = graph.standNodes.bee;
    expect(planRoute(graph, graph.nodes[node], node)).toEqual([graph.nodes[node]]);
  });
});

describe('camera heading', () => {
  it('looks outwards from the plaza across the avatar', () => {
    for (const stand of stands) {
      const heading = targetHeading(stand.visitPoint);
      const forward = { x: Math.sin(heading), z: Math.cos(heading) };
      // Looking at the stand's front: opposite to the way the stand faces.
      const front = { x: Math.sin(stand.rotationY), z: Math.cos(stand.rotationY) };
      expect(forward.x * front.x + forward.z * front.z).toBeCloseTo(-1, 6);
    }
  });

  it('keeps its heading on the plaza and follows fully out on the paths', () => {
    expect(followWeight(START_POSITION)).toBe(0);
    expect(nextHeading(1.2, START_POSITION, 0.1)).toBe(1.2);
    expect(followWeight({ x: 0, z: LOOP_RADIUS })).toBe(1);
  });

  it('turns slowly and never faster than the limit', () => {
    let heading = START_HEADING;
    const behind = { x: 0, z: 12 }; // south of the plaza: the camera has to turn round
    const turns = [];
    for (let i = 0; i < 600; i++) {
      const next = nextHeading(heading, behind, 1 / 60);
      turns.push(Math.abs(shortestAngle(heading, next)) * 60);
      heading = next;
    }
    expect(Math.max(...turns)).toBeLessThanOrEqual(0.9 + 1e-9);
    expect(Math.abs(shortestAngle(heading, targetHeading(behind)))).toBeLessThan(0.02);
  });

  it('settles on the target without overshooting', () => {
    let heading = 0;
    const position = compass(45, 12);
    const target = targetHeading(position);
    let previousError = Math.abs(shortestAngle(heading, target));
    for (let i = 0; i < 300; i++) {
      heading = nextHeading(heading, position, 1 / 60);
      const error = Math.abs(shortestAngle(heading, target));
      expect(error).toBeLessThanOrEqual(previousError + 1e-12);
      previousError = error;
    }
  });
});

describe('screenToGround', () => {
  const north = START_HEADING;

  it('moves up the screen away from the camera', () => {
    const ground = screenToGround({ x: 0, z: -1 }, north);
    expect(ground.x).toBeCloseTo(0);
    expect(ground.z).toBeCloseTo(-1);
  });

  it('moves right on the screen to the camera’s right', () => {
    expect(screenToGround({ x: 1, z: 0 }, north).x).toBeCloseTo(1);
    // Looking east, right is south.
    const east = Math.PI / 2;
    const ground = screenToGround({ x: 1, z: 0 }, east);
    expect(ground.x).toBeCloseTo(0);
    expect(ground.z).toBeCloseTo(1);
  });

  it('moves down the screen towards the camera', () => {
    const heading = targetHeading(compass(200, 10));
    const ground = screenToGround({ x: 0, z: 1 }, heading);
    expect(ground.x).toBeCloseTo(-Math.sin(heading));
    expect(ground.z).toBeCloseTo(-Math.cos(heading));
  });
});

describe('signposts', () => {
  const { signposts } = placeFurniture(stands);
  const shown = signposts.flatMap((post) => post.boards.flatMap((board) => board.standIds));

  it('point to every stand, except the outer one straight ahead of a fork', () => {
    for (const stand of stands.filter((s) => !s.outer)) expect(shown).toContain(stand.id);
    expect(shown).toEqual(expect.arrayContaining(['frog', 'parrot']));
  });

  it('show outer stands only on the posts by the outer round path', () => {
    const outerIds = new Set(stands.filter((s) => s.outer).map((s) => s.id));
    for (const post of signposts) {
      const outerPost = radius(post) > OUTER_LOOP_RADIUS - 2;
      for (const id of post.boards.flatMap((board) => board.standIds)) expect(outerIds.has(id)).toBe(outerPost);
    }
  });

  it('have no empty arrow boards', () => {
    for (const post of signposts) {
      expect(post.boards.length).toBeGreaterThan(0);
      for (const board of post.boards) expect(board.standIds.length).toBeGreaterThan(0);
    }
  });
});
