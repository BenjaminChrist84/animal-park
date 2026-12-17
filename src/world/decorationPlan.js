// Plans where trees, bushes, flowers and stones grow on the island, without
// any 3D, so the plan can also be tested in Node (the obstacles come from it).
// Positions are plain { x, y, z } points.
import {
  BEACH_RADIUS,
  ISLAND_RADIUS,
  JETTY_ANGLE,
  JETTY_HEIGHT,
  JETTY_START,
  LOOP_RADIUS,
  OUTER_LOOP_RADIUS,
  PATH_WIDTH,
  PLAZA_RADIUS,
  compass,
  createPathGraph,
  keepClearSpots,
  placeFurniture,
  placeStands,
} from './parkLayout.js';

// Small deterministic random generator, so the island looks the same on every
// visit. `skip` starts it as if it had already been called that many times.
export function seededRandom(seed, skip = 0) {
  seed = (seed + Math.imul(skip, 0x6d2b79f5)) | 0;
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The island's random numbers: first the grass patches, then the flowers in
// the flower beds use up this many, then the decoration plan goes on.
export const ISLAND_SEED = 7;
export const RANDOM_BEFORE_DECORATION = 408;

const point = (x, y, z) => ({ x, y, z });
const distance3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const polar = (angle, distance, y = 0) => point(Math.cos(angle) * distance, y, Math.sin(angle) * distance);

function distanceToSegment(p, a, b) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(p.x - (a.x + dx * t), p.z - (a.z + dz * t));
}

const nature = (name) => `nature/${name}.glb`;

const TREES = ['tree_default', 'tree_oak', 'tree_fat', 'tree_detailed'];
const FLOWERS = ['flower_redA', 'flower_yellowB', 'flower_purpleA'];

// The inputs of the plan, all taken from the park layout.
export function decorationInputs(stands = placeStands()) {
  const furniture = placeFurniture(stands);
  const jetty = compass(JETTY_ANGLE, JETTY_START);
  return {
    stands,
    graph: createPathGraph(stands),
    keepClear: keepClearSpots(furniture),
    jetty: point(jetty.x, JETTY_HEIGHT, jetty.z),
    lampPosts: furniture.lampPosts.map(({ x, y, z }) => point(x, y, z)),
  };
}

// Plans where trees, bushes, flowers and stones go. Each item names a Nature
// Kit model (`path`, and its plain `name`); trees that may hide the avatar
// have `fades`.
export function planDecoration(random, { stands, graph, keepClear, jetty, lampPosts } = decorationInputs()) {
  const items = [];
  const taken = [];
  const standSpots = stands.map((stand) => ({ centre: point(stand.position.x, 0, stand.position.z), visit: point(stand.visitPoint.x, 0, stand.visitPoint.z) }));
  // Keep the stands, the space in front of them and the paths clear.
  const segments = graph.edges.map(({ a, b }) => [graph.nodes[a], graph.nodes[b]]);
  const nearPath = (p, gap) => segments.some(([a, b]) => distanceToSegment(p, a, b) < PATH_WIDTH / 2 + gap);
  const nearLoop = (p, gap) => [LOOP_RADIUS, OUTER_LOOP_RADIUS].some((radius) => Math.abs(Math.hypot(p.x, p.z) - radius) < PATH_WIDTH / 2 + gap);
  const free = (p, gap, pathGap = 0.6) =>
    !standSpots.some((s) => distance3(s.centre, p) < 3.8 || distance3(s.visit, p) < 2.2) &&
    !nearPath(p, pathGap) &&
    !nearLoop(p, pathGap) &&
    !keepClear.some((spot) => Math.hypot(p.x - spot.x, p.z - spot.z) < spot.radius) &&
    distance3(jetty, p) > 3 &&
    !lampPosts.some((post) => distance3(post, p) < 1.2) &&
    !taken.some((other) => distance3(other, p) < gap);
  const add = (name, position, scale, shadow = true) => {
    taken.push(position);
    items.push({ name, path: nature(name), position, rotation: random() * Math.PI * 2, scale, shadow });
  };

  // Trees grow outside the round path: in a ring near the shore and between
  // the stands. Inside the round path the meadow stays open, so the camera
  // always sees across it.
  let tries = 0;
  while (items.length < 44 && tries++ < 800) {
    const p = polar(random() * Math.PI * 2, LOOP_RADIUS + 2.4 + random() * (ISLAND_RADIUS - LOOP_RADIUS - 3.2));
    if (!free(p, 3, 1.4)) continue;
    add(TREES[Math.floor(random() * TREES.length)], p, 2.3 + random() * 0.7);
    // These trees may stand between the camera and the avatar, so they can fade.
    items.at(-1).fades = true;
  }
  const trees = items.length;

  // Palms on the beach. They stand beyond where the avatar can walk, so they
  // never hide it and are merged with the rest.
  for (let i = 0; i < 10; i++) {
    const p = polar((i / 10) * Math.PI * 2 + 0.4 + random() * 0.3, ISLAND_RADIUS + 0.6);
    if (free(p, 2)) add(random() < 0.5 ? 'tree_palmDetailedTall' : 'tree_palmShort', p, 2.6 + random() * 0.4);
  }

  // Bushes, stumps and mushrooms between the trees, a few on the meadow too.
  const extras = ['plant_bushDetailed', 'plant_bushDetailed', 'plant_bushLarge', 'mushroom_redGroup', 'stump_round', 'log'];
  tries = 0;
  while (items.length < trees + 46 && tries++ < 800) {
    const p = polar(random() * Math.PI * 2, PLAZA_RADIUS + 2 + random() * (ISLAND_RADIUS - PLAZA_RADIUS - 2.5));
    if (!free(p, 1.6)) continue;
    add(extras[Math.floor(random() * extras.length)], p, 1.5 + random() * 0.6);
  }

  // Flower patches, also on the open meadow: small and walkable.
  for (let patch = 0; patch < 60; patch++) {
    const centre = polar(random() * Math.PI * 2, PLAZA_RADIUS + 1 + random() * (ISLAND_RADIUS - PLAZA_RADIUS - 2));
    if (!free(centre, 1, 0.9)) continue;
    const name = FLOWERS[patch % FLOWERS.length];
    for (let i = 0; i < 3 + Math.floor(random() * 3); i++) {
      const dx = (random() - 0.5) * 1.4;
      const dz = (random() - 0.5) * 1.4;
      items.push({ name, path: nature(name), position: point(centre.x + dx, centre.y, centre.z + dz), rotation: random() * Math.PI * 2, scale: 1.2 + random() * 0.4, shadow: false });
    }
  }

  // Stones on the beach and lily pads on the water.
  for (let i = 0; i < 18; i++) {
    const p = polar(random() * Math.PI * 2, ISLAND_RADIUS + 0.5 + random() * 1.2);
    if (!free(p, 1)) continue;
    add(random() < 0.4 ? 'stone_largeA' : random() < 0.5 ? 'stone_smallA' : 'stone_smallC', p, 1.2 + random() * 0.8);
  }
  for (let i = 0; i < 8; i++) {
    const p = polar(random() * Math.PI * 2, BEACH_RADIUS + 2.5 + random() * 4, -0.2);
    items.push({ name: 'lily_large', path: nature('lily_large'), position: p, rotation: random() * Math.PI * 2, scale: 3, shadow: false });
  }
  return items;
}

// The decoration exactly as the island plants it.
export function islandDecoration(stands = placeStands()) {
  return planDecoration(seededRandom(ISLAND_SEED, RANDOM_BEFORE_DECORATION), decorationInputs(stands));
}
