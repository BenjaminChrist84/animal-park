// The grown-up squirrel at its stand, built in code in the chunky style of Kenney's
// Cube Pets (see modelKit.js). Faces +z.
// It sits on a tree stump with an acorn in its paws and a big bushy tail curled up
// behind it. The tail swishes, the ears twitch, and now and then it nibbles the acorn.
// Returns a controller: { object, update(dt, time) }.
import * as THREE from 'three';
import { bakeStatic } from '../merge.js';
import { chunkyBox, disc, part, petEye } from '../modelKit.js';

const FUR = 0xc8642a;
const DARK_FUR = 0x9c4a1c;
const CREAM = 0xf6e3c4;
const TAIL_FUR = 0xd9773a;
const WOOD = 0x8a5a33;
const CUT_WOOD = 0xdcb27a;
// The tail leans to the squirrel's left, so it shows beside the head.
const TAIL_LEAN = -0.5;

function acorn() {
  const nut = new THREE.Group();
  nut.add(part(chunkyBox(0.13, 0.15, 0.13, 0.04), 0xc98a4b, [0, -0.02, 0]));
  nut.add(part(chunkyBox(0.16, 0.07, 0.16, 0.025), 0x7a4a24, [0, 0.07, 0]));
  nut.add(part(chunkyBox(0.03, 0.06, 0.03, 0.01), 0x5c3a1c, [0, 0.12, 0]));
  return nut;
}

export function createSquirrel() {
  const group = new THREE.Group();

  // The seat: a tree stump with its cut face and rings on top.
  // Its foot reaches a bit below 0: the stand's step is lower than where the animal stands.
  group.add(part(new THREE.CylinderGeometry(0.3, 0.36, 0.42, 10), WOOD, [0, 0.08, 0]));
  group.add(part(new THREE.CylinderGeometry(0.29, 0.29, 0.02, 10), CUT_WOOD, [0, 0.3, 0]));
  group.add(part(new THREE.TorusGeometry(0.16, 0.012, 4, 12), 0xb8875a, [0, 0.312, 0]).rotateX(Math.PI / 2));
  for (const angle of [0.4, 2.3, 4.2]) {
    const root = part(new THREE.ConeGeometry(0.08, 0.22, 5), WOOD, [Math.sin(angle) * 0.34, -0.06, Math.cos(angle) * 0.34]);
    root.rotation.set(Math.cos(angle) * 1.2, 0, -Math.sin(angle) * 1.2);
    group.add(root);
  }

  // Everything above the stump: it breathes and leans in to nibble.
  const body = new THREE.Group();
  body.position.y = 0.31;
  group.add(body);
  body.add(part(chunkyBox(0.5, 0.5, 0.42, 0.1), FUR, [0, 0.3, 0]));
  body.add(part(chunkyBox(0.32, 0.36, 0.06, 0.03), CREAM, [0, 0.27, 0.21]));
  for (const side of [-1, 1]) {
    // Folded hind legs and long feet pointing forward.
    body.add(part(chunkyBox(0.18, 0.22, 0.3, 0.06), FUR, [side * 0.22, 0.11, 0.04]));
    body.add(part(chunkyBox(0.12, 0.06, 0.24, 0.02), DARK_FUR, [side * 0.18, 0.03, 0.2]));
  }

  // Arms on pivots at the shoulders, with the acorn held between the paws.
  const arms = new THREE.Group();
  arms.position.set(0, 0.44, 0.12);
  body.add(arms);
  for (const side of [-1, 1]) {
    const arm = part(chunkyBox(0.09, 0.2, 0.09, 0.03), FUR, [side * 0.11, -0.06, 0.08]);
    arm.rotation.set(1.1, 0, side * 0.5);
    arms.add(arm);
    arms.add(part(chunkyBox(0.08, 0.07, 0.08, 0.02), DARK_FUR, [side * 0.07, -0.1, 0.17]));
  }
  const nut = acorn();
  nut.position.set(0, -0.06, 0.2);
  arms.add(nut);

  // The head: a big block with a cream muzzle, big eyes and tufted ears.
  const head = new THREE.Group();
  head.position.set(0, 0.74, 0.04);
  body.add(head);
  head.add(part(chunkyBox(0.56, 0.48, 0.48, 0.1), FUR, [0, 0, 0]));
  head.add(part(chunkyBox(0.28, 0.18, 0.12, 0.05), CREAM, [0, -0.1, 0.25]));
  head.add(part(chunkyBox(0.08, 0.06, 0.05, 0.02), 0x3a2418, [0, -0.03, 0.315]));
  head.add(part(chunkyBox(0.07, 0.06, 0.02, 0.008), 0xffffff, [0, -0.2, 0.3]));
  const ears = [];
  for (const side of [-1, 1]) {
    const eye = petEye(0.085, { look: [-side * 0.1, -0.05] });
    eye.position.set(side * 0.14, 0.05, 0.245);
    head.add(eye);
    head.add(part(disc(0.05, 0.02, 8), 0xf4a6a0, [side * 0.2, -0.09, 0.245]));
    // An ear on a pivot, so it can twitch; a dark tuft on its tip.
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.17, 0.22, -0.04);
    pivot.rotation.z = -side * 0.25;
    pivot.add(part(chunkyBox(0.17, 0.22, 0.09, 0.03), FUR, [0, 0.1, 0]));
    pivot.add(part(chunkyBox(0.1, 0.13, 0.02, 0.01), 0xf4c8a8, [0, 0.09, 0.05]));
    const tuft = part(chunkyBox(0.08, 0.16, 0.08, 0.02), DARK_FUR, [side * 0.01, 0.26, 0]);
    tuft.rotation.z = -side * 0.2;
    pivot.add(tuft);
    head.add(pivot);
    ears.push({ pivot, side });
  }

  // The big bushy tail: a chain of chunky tufts rising behind the back, leaning to
  // one side so it shows beside the head, and curling forward at the top. Two
  // parts, so the upper curl can swish on its own.
  const tail = new THREE.Group();
  tail.position.set(0.1, 0.1, -0.24);
  body.add(tail);
  for (const [y, z, size, tilt] of [[0.02, -0.1, 0.24, 0.3], [0.22, -0.22, 0.3, -0.2], [0.46, -0.3, 0.36, 0.25], [0.72, -0.3, 0.38, -0.15], [0.96, -0.22, 0.36, 0.2]]) {
    tail.add(part(chunkyBox(size, size, size, 0.06), TAIL_FUR, [0, y, z]).rotateX(tilt));
  }
  // Lighter fluff along its back.
  for (const [y, z] of [[0.36, -0.45], [0.62, -0.5], [0.86, -0.44]]) {
    tail.add(part(chunkyBox(0.24, 0.16, 0.12, 0.04), CREAM, [0, y, z]).rotateX(0.3));
  }
  const curl = new THREE.Group();
  curl.position.set(0, 1.06, -0.12);
  tail.add(curl);
  for (const [y, z, size, color] of [[0.08, 0.04, 0.34, TAIL_FUR], [0.12, 0.22, 0.28, TAIL_FUR], [0.04, 0.36, 0.2, DARK_FUR]]) {
    curl.add(part(chunkyBox(size, size, size, 0.05), color, [0, y, z]).rotateX(z * 2));
  }

  for (const { pivot } of ears) bakeStatic(pivot);
  bakeStatic(head, ears.map((ear) => ear.pivot));
  bakeStatic(arms);
  bakeStatic(curl);
  bakeStatic(tail, [curl]);
  bakeStatic(body, [head, arms, tail]);
  bakeStatic(group, [body]);

  // Scaled to stand behind the counter like the other animals.
  group.scale.setScalar(1.05);

  let nextNibble = 2.5;
  let nextTwitch = 1.5;
  return {
    object: group,
    update(dt, time) {
      // Now and then it lifts the acorn and nibbles, its head bobbing quickly.
      if (time > nextNibble + 1.8) nextNibble = time + 4 + Math.random() * 4;
      const since = time - nextNibble;
      const nibble = since > 0 && since < 1.8 ? Math.sin((since / 1.8) * Math.PI) : 0;
      arms.rotation.x = -nibble * 0.45;
      head.rotation.x = nibble * (0.2 + Math.sin(time * 28) * 0.05);
      head.rotation.y = (1 - nibble) * Math.sin(time * 0.6) * 0.3;
      head.rotation.z = (1 - nibble) * Math.sin(time * 0.9 + 1) * 0.08;
      body.scale.y = 1 + Math.sin(time * 2.4) * 0.015;

      // The tail swishes, its tip a little behind.
      tail.rotation.z = TAIL_LEAN + Math.sin(time * 1.3) * 0.08;
      tail.rotation.x = Math.sin(time * 0.9) * 0.05;
      curl.rotation.x = Math.sin(time * 1.3 - 0.8) * 0.15;

      // A quick ear twitch every few seconds.
      if (time > nextTwitch + 0.3) nextTwitch = time + 2 + Math.random() * 3;
      const twitch = time > nextTwitch && time < nextTwitch + 0.3 ? Math.sin(((time - nextTwitch) / 0.3) * Math.PI * 2) * 0.3 : 0;
      for (const { pivot, side } of ears) pivot.rotation.z = -side * (0.25 + twitch);
    },
  };
}
