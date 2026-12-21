// The plan of the island as a small theme park, without any 3D: where the
// plaza, the round path, the stands and the jetty are, and the path network
// the avatar walks along. Plain { x, z } points, so it can be tested in Node.
//
// Directions are compass angles in degrees, seen from above: 0 = north (-z,
// straight ahead in the start view), 90 = east (+x), 180 = south (+z).

export const ISLAND_RADIUS = 27;
export const BEACH_RADIUS = ISLAND_RADIUS + 2;
// How far from the centre the avatar may walk on the grass.
export const WALK_RADIUS = ISLAND_RADIUS - 1;

// The paved plaza in the middle, with the fountain; the avatar starts here.
export const PLAZA_RADIUS = 3.6;
export const FOUNTAIN_RADIUS = 1.5;
// The walking ring around the fountain.
const PLAZA_RING_RADIUS = 2.5;
// The inner round path that leads past the first eight stands.
export const LOOP_RADIUS = 9.5;
const LOOP_NODES = 32;
// The outer round path, further out, for the stands added later.
export const OUTER_LOOP_RADIUS = 19.5;
const OUTER_LOOP_NODES = 48;
export const PATH_WIDTH = 1.3;

// Straight paths from the plaza out to the inner round path, and on to the outer one.
export const SPOKE_ANGLES = [0, 90, 180, 270];
// The east spoke goes on to the beach, through the welcome arch to the jetty.
export const JETTY_ANGLE = 90;
export const BOULEVARD_END = ISLAND_RADIUS + 0.6;
export const ARCH_DISTANCE = ISLAND_RADIUS - 2.5;
// The wooden jetty starts on the beach and leads out into the sea.
export const JETTY_START = BEACH_RADIUS - 1.2;
export const JETTY_PLANKS = 14;
export const JETTY_PLANK_GAP = 0.43;
export const JETTY_WIDTH = 1.5;
export const JETTY_HEIGHT = -0.05;

// How far in front of the counter the avatar stops.
const VISIT_DISTANCE = 2.2;
const STAND_DISTANCE = 14;
const OUTER_STAND_DISTANCE = OUTER_LOOP_RADIUS + 4.5;

// Eight stands all around the inner round path, between the spokes, each facing
// the plaza. The octopus stands further out, towards the jetty.
// The stands on the outer round path (`outer: true`) stand on the spokes'
// lines and between them, but never on the way to the jetty (east). All
// seven places are taken.
export const STAND_LAYOUT = [
  { id: 'bear', angle: 22.5, roofColor: 0xc0392b, animalHeight: 0.35 },
  { id: 'octopus', angle: 67.5, distance: 15.5, roofColor: 0x8e5bd0, animalHeight: 0.5 },
  { id: 'owl', angle: 112.5, roofColor: 0x6b8e4e, animalHeight: 0.5 },
  { id: 'rabbit', angle: 157.5, roofColor: 0xf28c28, stripeColor: 0x5cb85c, animalHeight: 0.35 },
  { id: 'rooster', angle: 202.5, roofColor: 0x3b82c4, animalHeight: 0.5 },
  { id: 'bee', angle: 247.5, roofColor: 0xf4b400, animalHeight: 0.85 },
  { id: 'chameleon', angle: 292.5, roofColor: 0xe85d9a, animalHeight: 1.06 },
  { id: 'fox', angle: 337.5, roofColor: 0xe8742a, animalHeight: 0.35 },
  { id: 'elephant', angle: 0, outer: true, roofColor: 0x7d8fa8, animalHeight: 0.5 },
  { id: 'frog', angle: 45, outer: true, roofColor: 0x2e9e6a, animalHeight: 0.5 },
  { id: 'parrot', angle: 315, outer: true, roofColor: 0xd63a3a, stripeColor: 0x2f7fd8, animalHeight: 0.5 },
  { id: 'squirrel', angle: 135, outer: true, roofColor: 0xc8642a, animalHeight: 0.5 },
  { id: 'beaver', angle: 180, outer: true, roofColor: 0x7a4a24, stripeColor: 0x6fb7d9, animalHeight: 0.5 },
  { id: 'penguin', angle: 225, outer: true, roofColor: 0x3b8beb, animalHeight: 0.5 },
  { id: 'dog', angle: 270, outer: true, roofColor: 0xd9a25c, stripeColor: 0xe85d5d, animalHeight: 0.5 },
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
    const distance = stand.distance ?? (stand.outer ? OUTER_STAND_DISTANCE : STAND_DISTANCE);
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
// 'loop' (the inner round path), 'outerLoop', 'spoke' (plaza to inner path),
// 'avenue' (inner to outer path), 'branch' (to a stand) or 'boulevard',
// and a weight that makes it count longer for finding the way.
// `standNodes` maps a stand id to the node at its visit point.
export function createPathGraph(stands = placeStands()) {
  const nodes = [];
  const edges = [];
  const addNode = (point) => nodes.push({ x: point.x, z: point.z }) - 1;
  // Going over the plaza counts a little longer than it is, so the avatar
  // prefers the round path past the stands (and the camera turns calmly).
  const addEdge = (a, b, kind) => edges.push({ a, b, kind, weight: kind === 'ring' || kind === 'spoke' ? 1.25 : 1 });
  const roundPath = (radius, count, kind) => {
    const step = 360 / count;
    const ring = Array.from({ length: count }, (_, i) => addNode(compass(i * step, radius)));
    ring.forEach((node, i) => addEdge(node, ring[(i + 1) % ring.length], kind));
    return (angle) => ring[Math.round(angle / step) % count];
  };

  const ring = Array.from({ length: 8 }, (_, i) => addNode(compass(i * 45, PLAZA_RING_RADIUS)));
  ring.forEach((node, i) => addEdge(node, ring[(i + 1) % ring.length], 'ring'));

  const loopNodeAt = roundPath(LOOP_RADIUS, LOOP_NODES, 'loop');
  const outerNodeAt = roundPath(OUTER_LOOP_RADIUS, OUTER_LOOP_NODES, 'outerLoop');

  for (const angle of SPOKE_ANGLES) {
    addEdge(ring[angle / 45], loopNodeAt(angle), 'spoke');
    addEdge(loopNodeAt(angle), outerNodeAt(angle), 'avenue');
  }

  const boulevard = addNode(compass(JETTY_ANGLE, BOULEVARD_END));
  addEdge(outerNodeAt(JETTY_ANGLE), boulevard, 'boulevard');

  const standNodes = {};
  for (const stand of stands) {
    standNodes[stand.id] = addNode(stand.visitPoint);
    // A stand beyond the inner path but short of the outer one (the octopus)
    // is reached from the inner path.
    const fromOuter = stand.visitPoint && Math.hypot(stand.visitPoint.x, stand.visitPoint.z) > OUTER_LOOP_RADIUS;
    addEdge(fromOuter ? outerNodeAt(stand.angle) : loopNodeAt(stand.angle), standNodes[stand.id], 'branch');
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
const OUTER_SIGNPOST_DISTANCE = OUTER_LOOP_RADIUS - 1.25;
const SIGNPOST_SIDEWAYS = 1.9;
const BENCH_ANGLES = [45, 135, 225, 315];
const FLOWER_BED_DISTANCE = 6.6;

// Where the park's furniture stands: signposts, benches, flower beds, the
// welcome arch and the lamp posts. `stands` come from placeStands.
//
// Each signpost has up to two arrow boards. Seen from the plaza, the left
// board (side -1, the upper one) shows the next two stands to the left, the
// right board (side 1) the next two to the right, the nearer one first. The
// signposts by the inner round path show the inner stands; those by the outer
// round path show the outer stands to the sides (the one straight ahead is in
// plain view). A signpost without any stand to show is left out.
export function placeFurniture(stands = placeStands()) {
  const standAt = (angle, outer) =>
    stands.find((stand) => Boolean(stand.outer) === outer && Math.abs(stand.angle - ((angle + 360) % 360)) < 1)?.id;
  const signpost = (angle, distance, outer, near, far) => ({
    angle,
    ...facingPlaza(angle, distance, SIGNPOST_SIDEWAYS),
    boards: [
      { side: -1, y: 1.8, standIds: [-near, -far].map((offset) => standAt(angle + offset, outer)).filter(Boolean) },
      { side: 1, y: 1.4, standIds: [near, far].map((offset) => standAt(angle + offset, outer)).filter(Boolean) },
    ].filter((board) => board.standIds.length > 0),
  });
  const signposts = [
    ...SPOKE_ANGLES.map((angle) => signpost(angle, SIGNPOST_DISTANCE, false, 22.5, 67.5)),
    ...SPOKE_ANGLES.map((angle) => signpost(angle, OUTER_SIGNPOST_DISTANCE, true, 45, 90)),
  ].filter((post) => post.boards.length > 0);

  // Lamp posts beside each stand's path, beside each bench, along the way to
  // the jetty and on the jetty itself (`y` is the height of their foot).
  const lampPosts = [
    ...stands.map((stand) => ({ ...facingPlaza(stand.angle, (stand.outer ? OUTER_LOOP_RADIUS : LOOP_RADIUS) + 1.15, 1.05), y: 0 })),
    ...BENCH_ANGLES.map((angle) => ({ ...facingPlaza(angle + 17, PLAZA_RADIUS + 0.7), y: 0 })),
    ...[-1, 1].map((side) => ({ ...facingPlaza(JETTY_ANGLE, ARCH_DISTANCE - 3.3, side * 1.1), y: 0 })),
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
