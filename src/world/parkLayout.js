// The plan of the island as a small theme park, without any 3D: where the
// plaza, the round path, the stands and the jetty are, and the path network
// the avatar walks along. Plain { x, z } points, so it can be tested in Node.
//
// Directions are compass angles in degrees, seen from above: 0 = north (-z,
// straight ahead in the start view), 90 = east (+x), 180 = south (+z).

export const ISLAND_RADIUS = 19;
export const BEACH_RADIUS = ISLAND_RADIUS + 2;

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
