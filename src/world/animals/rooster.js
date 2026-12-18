// The grown-up rooster at its stand, built in code in the chunky style of Kenney's
// Cube Pets (see modelKit.js). Faces +z.
// A white block body with a golden neck cape, a fan of arched tail feathers, a big
// head with a red comb and wattle, on yellow legs. It bobs and looks around, and
// now and then it puffs up, flaps its wings and crows.
// Returns a controller: { object, update(dt, time) }.
import * as THREE from 'three';
import { bakeStatic } from '../merge.js';
import { chunkyBox, disc, part, petEye } from '../modelKit.js';

const WHITE = 0xfbf6ea;
const CREAM = 0xeadcc2;
const GOLD = 0xf2a43a;
const RED = 0xe2362b;
const YELLOW = 0xf7c531;
const BEAK = 0xf59a23;

// Arched tail feathers: [colour, spread to the side, lean back, length].
const FEATHERS = [
  [0x1f7a63, 0, -0.25, 0.62],
  [0x2b55a8, -0.38, -0.35, 0.54],
  [0x2b55a8, 0.38, -0.35, 0.54],
  [0xe36a2a, -0.7, -0.45, 0.44],
  [0xe36a2a, 0.7, -0.45, 0.44],
];

export function createRooster() {
  const group = new THREE.Group();

  // Yellow legs with three toes in front and one behind.
  const legs = new THREE.Group();
  group.add(legs);
  for (const side of [-1, 1]) {
    legs.add(part(chunkyBox(0.09, 0.36, 0.09, 0.02), YELLOW, [side * 0.17, 0.2, 0]));
    for (const angle of [-0.5, 0, 0.5, Math.PI]) {
      const toe = part(chunkyBox(0.07, 0.05, 0.2, 0.02), YELLOW, [side * 0.17 + Math.sin(angle) * 0.07, 0.025, Math.cos(angle) * 0.08]);
      toe.rotation.y = angle;
      legs.add(toe);
    }
  }

  // Everything above the legs: it puffs up when the rooster crows.
  const body = new THREE.Group();
  body.position.y = 0.36;
  group.add(body);
  body.add(part(chunkyBox(0.8, 0.64, 0.9, 0.12), WHITE, [0, 0.33, -0.04]));
  const breast = part(chunkyBox(0.62, 0.46, 0.2, 0.08), WHITE, [0, 0.3, 0.42]);
  body.add(breast);
  // A golden saddle in front of the tail.
  body.add(part(chunkyBox(0.5, 0.12, 0.3, 0.04), GOLD, [0, 0.67, -0.3]));

  // The tail: a fan of feathers, each two blocks that arch over backwards.
  for (const [color, spread, lean, length] of FEATHERS) {
    const pivot = new THREE.Group();
    pivot.position.set(0, 0.55, -0.42);
    pivot.rotation.set(lean, 0, spread);
    pivot.add(part(chunkyBox(0.17, length, 0.2, 0.05), color, [0, length / 2, 0]));
    const tip = part(chunkyBox(0.15, length * 0.6, 0.18, 0.05), color, [0, length + length * 0.22, -length * 0.22]);
    tip.rotation.x = -0.8;
    pivot.add(tip);
    body.add(pivot);
  }

  // Wings on pivots, with a row of feather tips.
  const wings = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.41, 0.55, -0.04);
    pivot.add(part(chunkyBox(0.1, 0.36, 0.6, 0.04), CREAM, [side * 0.03, -0.15, 0]));
    pivot.add(part(chunkyBox(0.08, 0.1, 0.56, 0.03), GOLD, [side * 0.06, -0.02, 0.01]));
    for (const [z, length] of [[0.16, 0.1], [-0.02, 0.15], [-0.2, 0.2]]) {
      pivot.add(part(chunkyBox(0.09, length, 0.17, 0.03), CREAM, [side * 0.03, -0.32 - length / 2 + 0.04, z]));
    }
    body.add(pivot);
    wings.push({ pivot, side });
  }

  // A golden neck and a big head with a comb, a wattle and red ear patches.
  const head = new THREE.Group();
  head.position.set(0, 0.64, 0.3);
  body.add(head);
  head.add(part(chunkyBox(0.5, 0.34, 0.44, 0.08), GOLD, [0, 0.1, -0.04]));
  head.add(part(chunkyBox(0.6, 0.54, 0.52, 0.1), WHITE, [0, 0.46, 0.06]));
  for (const [z, height] of [[-0.16, 0.2], [0.0, 0.3], [0.16, 0.24]]) {
    head.add(part(chunkyBox(0.14, height, 0.16, 0.04), RED, [0, 0.72 + height / 2 - 0.02, z]));
  }
  for (const side of [-1, 1]) {
    const eye = petEye(0.1, { look: [-side * 0.1, 0] });
    eye.position.set(side * 0.15, 0.52, 0.32);
    head.add(eye);
    head.add(part(disc(0.06, 0.03, 8).rotateY(Math.PI / 2), RED, [side * 0.305, 0.4, 0.1]));
  }
  const beak = part(new THREE.ConeGeometry(0.1, 0.22, 4), BEAK, [0, 0.44, 0.42]);
  beak.rotation.x = Math.PI / 2;
  head.add(beak);
  const jaw = new THREE.Group();
  jaw.position.set(0, 0.38, 0.33);
  const lowerBeak = part(new THREE.ConeGeometry(0.065, 0.15, 4), 0xe0861a, [0, 0, 0.08]);
  lowerBeak.rotation.x = Math.PI / 2;
  jaw.add(lowerBeak);
  head.add(jaw);
  for (const side of [-1, 1]) {
    const wattle = part(chunkyBox(0.08, 0.17, 0.08, 0.03), RED, [side * 0.045, 0.27, 0.36]);
    wattle.rotation.z = side * 0.12;
    head.add(wattle);
  }

  bakeStatic(legs);
  for (const { pivot } of wings) bakeStatic(pivot);
  bakeStatic(head, [jaw]);
  bakeStatic(body, [breast, head, ...wings.map((w) => w.pivot)]);

  let nextCrow = 2.5;
  return {
    object: group,
    update(dt, time) {
      if (time > nextCrow + 2) nextCrow = time + 6 + Math.random() * 5;
      const since = time - nextCrow;
      const puff = since > 0 && since < 2 ? Math.sin((since / 2) * Math.PI) : 0;
      const crowing = since > 0.5 && since < 1.6;

      body.scale.setScalar(1 + puff * 0.07);
      body.position.y = 0.36 + puff * 0.08;
      breast.scale.set(1 + puff * 0.25, 1 + puff * 0.2, 1 + puff * 0.8);
      // Head up and beak open while crowing, otherwise a little bob and a look around.
      head.rotation.x = -puff * 0.4 + (1 - puff) * Math.max(0, Math.sin(time * 1.7)) * 0.12;
      head.rotation.y = (1 - puff) * Math.sin(time * 0.6) * 0.35;
      jaw.rotation.x = crowing ? 0.45 + Math.sin(time * 30) * 0.08 : 0;
      for (const { pivot, side } of wings) {
        pivot.rotation.z = side * puff * (0.7 + Math.sin(time * 18) * 0.3);
      }
    },
  };
}
