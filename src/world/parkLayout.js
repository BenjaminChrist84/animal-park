// The plan of the island as a small theme park, without any 3D: where the
// plaza, the round path, the stands and the jetty are, and the path network
// the avatar walks along. Plain { x, z } points, so it can be tested in Node.
//
// Directions are compass angles in degrees, seen from above: 0 = north (-z,
// straight ahead in the start view), 90 = east (+x), 180 = south (+z).

export const ISLAND_RADIUS = 19;
export const BEACH_RADIUS = ISLAND_RADIUS + 2;
// How far from the centre the avatar may walk on the grass.
export const WALK_RADIUS = ISLAND_RADIUS - 1;

// The paved plaza in the middle, with the fountain; the avatar starts here.
export const PLAZA_RADIUS = 3.6;
export const FOUNTAIN_RADIUS = 1.5;
// The walking ring around the fountain.
const PLAZA_RING_RADIUS = 2.5;
// The round path that leads past all stands.
export const LOOP_RADIUS = 9.5;
const LOOP_NODES = 32;
export const PATH_WIDTH = 1.3;

// Straight paths from the plaza out to the round path.
export const SPOKE_ANGLES = [0, 90, 180, 270];
// The east spoke goes on to the beach, through the welcome arch to the jetty.
export const JETTY_ANGLE = 90;
export const BOULEVARD_END = ISLAND_RADIUS + 0.6;
export const ARCH_DISTANCE = 16.5;
// The wooden jetty starts on the beach and leads out into the sea.
export const JETTY_START = BEACH_RADIUS - 1.2;
export const JETTY_PLANKS = 14;
export const JETTY_PLANK_GAP = 0.43;
export const JETTY_WIDTH = 1.5;
export const JETTY_HEIGHT = -0.05;

// How far in front of the counter the avatar stops.
const VISIT_DISTANCE = 2.2;
const STAND_DISTANCE = 14;

// Eight stands all around the round path, between the spokes, each facing the
// plaza. The octopus stands further out, by the beach and the jetty.
export const STAND_LAYOUT = [
  { id: 'bear', angle: 22.5, roofColor: 0xc0392b },
  { id: 'octopus', angle: 67.5, distance: 15.5, roofColor: 0x8e5bd0, pool: true, animalHeight: 0.5 },
  { id: 'owl', angle: 112.5, roofColor: 0x6b8e4e, animalHeight: 0.5 },
  { id: 'rabbit', angle: 157.5, roofColor: 0xf28c28, stripeColor: 0x5cb85c, animalHeight: 0.65 },
  { id: 'rooster', angle: 202.5, roofColor: 0x3b82c4, animalHeight: 0.5 },
  { id: 'bee', angle: 247.5, roofColor: 0xf4b400, animalHeight: 0.85 },
  { id: 'chameleon', angle: 292.5, roofColor: 0xe85d9a, animalHeight: 1.06 },
  { id: 'fox', angle: 337.5, roofColor: 0xe8742a, animalHeight: 0.5 },
];

// Where the avatar starts: on the plaza, south of the fountain, looking north.
export const START_POSITION = { x: 0, z: 3.2 };
export const START_HEADING = Math.PI;

const toRadians = (degrees) => (degrees * Math.PI) / 180;

// A point at compass `angle` (degrees) and `distance` from the island's centre.
export function compass(angle, distance) {
  const a = toRadians(angle);
  return { x: Math.sin(a) * distance, z: -Math.cos(a) * distance };
}

// A heading as the avatar uses it (rotation.y): 0 looks to +z (south).
export function headingOf(direction) {
  return Math.atan2(direction.x, direction.z);
}

// Position, facing and visit point of each stand. Every stand faces the plaza.
export function placeStands(layout = STAND_LAYOUT) {
  return layout.map((stand) => {
    const distance = stand.distance ?? STAND_DISTANCE;
    const position = compass(stand.angle, distance);
    return {
      ...stand,
      distance,
      position,
      // Rotation about y that turns the stand's front (+z) towards the plaza.
      rotationY: headingOf({ x: -position.x, z: -position.z }),
      visitPoint: compass(stand.angle, distance - VISIT_DISTANCE),
    };
  });
}

// The path network as a graph. Nodes are points; each edge has a kind that
// says how it is drawn: 'ring' (around the fountain, on the paved plaza),
// 'loop' (the round path), 'spoke', 'branch' (to a stand) or 'boulevard',
// and a weight that makes it count longer for finding the way.
// `standNodes` maps a stand id to the node at its visit point.
export function createPathGraph(stands = placeStands()) {
  const nodes = [];
  const edges = [];
  const addNode = (point) => nodes.push({ x: point.x, z: point.z }) - 1;
  // Going over the plaza counts a little longer than it is, so the avatar
  // prefers the round path past the stands (and the camera turns calmly).
  const addEdge = (a, b, kind) => edges.push({ a, b, kind, weight: kind === 'ring' || kind === 'spoke' ? 1.25 : 1 });

  const ring = Array.from({ length: 8 }, (_, i) => addNode(compass(i * 45, PLAZA_RING_RADIUS)));
  ring.forEach((node, i) => addEdge(node, ring[(i + 1) % ring.length], 'ring'));

  const loopStep = 360 / LOOP_NODES;
  const loop = Array.from({ length: LOOP_NODES }, (_, i) => addNode(compass(i * loopStep, LOOP_RADIUS)));
  loop.forEach((node, i) => addEdge(node, loop[(i + 1) % loop.length], 'loop'));
  const loopNodeAt = (angle) => loop[Math.round(angle / loopStep) % LOOP_NODES];

  for (const angle of SPOKE_ANGLES) addEdge(ring[angle / 45], loopNodeAt(angle), 'spoke');

  const boulevard = addNode(compass(JETTY_ANGLE, BOULEVARD_END));
  addEdge(loopNodeAt(JETTY_ANGLE), boulevard, 'boulevard');

  const standNodes = {};
  for (const stand of stands) {
    standNodes[stand.id] = addNode(stand.visitPoint);
    addEdge(loopNodeAt(stand.angle), standNodes[stand.id], 'branch');
  }
  return { nodes, edges, standNodes, junctions: SPOKE_ANGLES.map(loopNodeAt) };
}

// A point at compass `angle` and `distance`, moved `sideways` (to the right,
// seen from the plaza), with the rotation about y that turns an object's front
// (+z) towards the plaza.
export function facingPlaza(angle, distance, sideways = 0) {
  const { x, z } = compass(angle, distance);
  const side = compass(angle + 90, sideways);
  return { x: x + side.x, z: z + side.z, rotationY: Math.atan2(-x, -z) };
}

// A point on the jetty, given in the jetty's own frame: `across` to the right,
// `along` out to sea from its start.
export function onJetty(across, along) {
  const start = compass(JETTY_ANGLE, JETTY_START);
  const out = compass(JETTY_ANGLE, 1);
  const right = compass(JETTY_ANGLE + 90, 1);
  return { x: start.x + right.x * across + out.x * along, z: start.z + right.z * across + out.z * along };
}

const SIGNPOST_DISTANCE = LOOP_RADIUS + 1.25;
const SIGNPOST_SIDEWAYS = 1.9;
const BENCH_ANGLES = [45, 135, 225, 315];
const FLOWER_BED_DISTANCE = 6.6;

// Where the park's furniture stands: signposts, benches, flower beds, the
// welcome arch and the lamp posts. `stands` come from placeStands.
//
// Each signpost has two arrow boards. Seen from the plaza, the left board
// (side -1, the upper one) shows the next two stands to the left, the right
// board (side 1) the next two to the right, the nearer one first.
export function placeFurniture(stands = placeStands()) {
  const standAt = (angle) => stands.find((stand) => Math.abs(stand.angle - ((angle + 360) % 360)) < 1)?.id;
  const signposts = SPOKE_ANGLES.map((angle) => ({
    angle,
    ...facingPlaza(angle, SIGNPOST_DISTANCE, SIGNPOST_SIDEWAYS),
    boards: [
      { side: -1, y: 1.8, standIds: [-22.5, -67.5].map((offset) => standAt(angle + offset)).filter(Boolean) },
      { side: 1, y: 1.4, standIds: [22.5, 67.5].map((offset) => standAt(angle + offset)).filter(Boolean) },
    ],
  }));

  // Lamp posts beside each stand's path, beside each bench, along the way to
  // the jetty and on the jetty itself (`y` is the height of their foot).
  const lampPosts = [
    ...stands.map((stand) => ({ ...facingPlaza(stand.angle, LOOP_RADIUS + 1.15, 1.05), y: 0 })),
    ...BENCH_ANGLES.map((angle) => ({ ...facingPlaza(angle + 17, PLAZA_RADIUS + 0.7), y: 0 })),
    ...[-1, 1].map((side) => ({ ...facingPlaza(JETTY_ANGLE, 13.2, side * 1.1), y: 0 })),
    { ...onJetty(0.6, 0.3), y: JETTY_HEIGHT + 0.09 },
    { ...onJetty(-0.6, 5.3), y: JETTY_HEIGHT + 0.09 },
  ].map(({ x, z, y }) => ({ x, z, y }));

  return {
    signposts,
    // Benches at the edge of the plaza, looking at the fountain.
    benches: BENCH_ANGLES.map((angle) => facingPlaza(angle, PLAZA_RADIUS + 0.55)),
    flowerBeds: BENCH_ANGLES.map((angle) => facingPlaza(angle, FLOWER_BED_DISTANCE)),
    arch: facingPlaza(JETTY_ANGLE, ARCH_DISTANCE),
    lampPosts,
  };
}

// Spots where no tree, bush or flower may grow: the plaza and the space around
// the signposts, flower beds and the arch.
export function keepClearSpots(furniture = placeFurniture()) {
  return [
    { x: 0, z: 0, radius: PLAZA_RADIUS + 0.8 },
    ...furniture.signposts.map(({ x, z }) => ({ x, z, radius: 1.4 })),
    ...furniture.flowerBeds.map(({ x, z }) => ({ x, z, radius: 1.8 })),
    { x: furniture.arch.x, z: furniture.arch.z, radius: 2.4 },
  ];
}
