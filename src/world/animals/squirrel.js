// The grown-up squirrel at its stand, built in code in the chunky, cute style of
// models.js, with the building blocks of modelKit.js. Faces +z.
// It sits on a tree stump with an acorn in its paws and a big bushy tail curled up
// behind it. The tail swishes, the ears twitch, and now and then it nibbles the acorn.
// Returns a controller: { object, update(dt, time) }.
import * as THREE from 'three';
import { bakeStatic } from '../merge.js';
import { part, roundedBox, cartoonEye } from '../modelKit.js';

const FUR = 0xc8642a;
const DARK_FUR = 0x9c4a1c;
const CREAM = 0xf6e3c4;
const WOOD = 0x8a5a33;
const CUT_WOOD = 0xdcb27a;
// The tail leans to the squirrel's left, so it shows beside the head.
const TAIL_LEAN = -0.38;

// A fluffy ball: a low-poly sphere, so the flat faces look like tufts of fur.
const fluff = (radius, color, at) => part(new THREE.IcosahedronGeometry(radius, 1), color, at);

function acorn() {
  const nut = new THREE.Group();
  const body = part(new THREE.SphereGeometry(0.075, 10, 8), 0xc98a4b, [0, -0.01, 0]);
  body.scale.y = 1.2;
  nut.add(body);
  nut.add(part(new THREE.SphereGeometry(0.082, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x7a4a24, [0, 0.03, 0]));
  nut.add(part(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 5), 0x5c3a1c, [0, 0.11, 0]));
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
  const torso = fluff(0.27, FUR, [0, 0.3, 0]);
  torso.scale.set(1, 1.18, 0.9);
  body.add(torso);
  const belly = part(new THREE.SphereGeometry(0.2, 12, 8), CREAM, [0, 0.27, 0.14]);
  belly.scale.set(0.95, 1.15, 0.6);
  body.add(belly);
  for (const side of [-1, 1]) {
    // Folded hind legs and long feet pointing forward.
    const haunch = fluff(0.14, FUR, [side * 0.19, 0.11, 0.06]);
    haunch.scale.set(0.85, 0.85, 1.15);
    body.add(haunch);
    body.add(part(roundedBox(0.11, 0.06, 0.22, 0.03), DARK_FUR, [side * 0.16, 0.03, 0.2]));
  }

  // Arms on pivots at the shoulders, with the acorn held between the paws.
  const arms = new THREE.Group();
  arms.position.set(0, 0.44, 0.12);
  body.add(arms);
  for (const side of [-1, 1]) {
    const arm = part(new THREE.CapsuleGeometry(0.045, 0.14, 2, 6), FUR, [side * 0.1, -0.06, 0.08]);
    arm.rotation.set(1.1, 0, side * 0.5);
    arms.add(arm);
    arms.add(part(new THREE.SphereGeometry(0.045, 6, 4), DARK_FUR, [side * 0.065, -0.1, 0.17]));
  }
  const nut = acorn();
  nut.position.set(0, -0.06, 0.2);
  arms.add(nut);

  // The head: round with cream cheeks and muzzle, big eyes and tufted ears.
  const head = new THREE.Group();
  head.position.set(0, 0.7, 0.04);
  body.add(head);
  const skull = fluff(0.23, FUR, [0, 0, 0]);
  skull.scale.set(1.05, 0.95, 0.95);
  head.add(skull);
  const muzzle = part(new THREE.SphereGeometry(0.11, 10, 8), CREAM, [0, -0.07, 0.15]);
  muzzle.scale.set(1.2, 0.85, 0.9);
  head.add(muzzle);
  head.add(part(new THREE.SphereGeometry(0.032, 6, 4), 0x3a2418, [0, -0.03, 0.25]));
  head.add(part(roundedBox(0.05, 0.04, 0.02, 0.008), 0xffffff, [0, -0.13, 0.22]));
  const ears = [];
  for (const side of [-1, 1]) {
    const eye = cartoonEye(0.065);
    eye.position.set(side * 0.1, 0.04, 0.17);
    eye.rotation.y = side * 0.25;
    head.add(eye);
    const cheek = part(new THREE.SphereGeometry(0.045, 8, 6), 0xf4a6a0, [side * 0.16, -0.06, 0.15]);
    cheek.scale.z = 0.4;
    head.add(cheek);
    // An ear on a pivot, so it can twitch; a dark tuft on its tip.
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.13, 0.17, -0.02);
    pivot.rotation.z = -side * 0.25;
    const ear = part(new THREE.ConeGeometry(0.065, 0.17, 6), FUR, [0, 0.08, 0]);
    ear.scale.z = 0.6;
    pivot.add(ear);
    const inner = part(new THREE.ConeGeometry(0.04, 0.11, 6), 0xf4c8a8, [0, 0.06, 0.022]);
    inner.scale.z = 0.4;
    pivot.add(inner);
    pivot.add(part(new THREE.ConeGeometry(0.03, 0.1, 5), DARK_FUR, [0, 0.19, 0]));
    head.add(pivot);
    ears.push({ pivot, side });
  }

  // The big bushy tail: a chain of fluffy balls rising behind the back, leaning to one
  // side so it shows beside the head, and curling forward at the top. Two parts, so
  // the upper curl can swish on its own.
  const tail = new THREE.Group();
  tail.position.set(0.06, 0.1, -0.24);
  body.add(tail);
  for (const [y, z, radius] of [[0.02, -0.08, 0.14], [0.22, -0.2, 0.18], [0.46, -0.27, 0.22], [0.72, -0.26, 0.23], [0.96, -0.2, 0.22]]) {
    tail.add(fluff(radius, FUR, [0, y, z]));
  }
  tail.add(fluff(0.13, CREAM, [0, 0.5, -0.44]));
  const curl = new THREE.Group();
  curl.position.set(0, 1.04, -0.12);
  tail.add(curl);
  for (const [y, z, radius, color] of [[0.08, 0.04, 0.2, FUR], [0.14, 0.2, 0.17, FUR], [0.08, 0.32, 0.12, DARK_FUR]]) {
    curl.add(fluff(radius, color, [0, y, z]));
  }

  bakeStatic(head, ears.map((ear) => ear.pivot));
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
