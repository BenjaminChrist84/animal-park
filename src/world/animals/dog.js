// The grown-up dog at its stand, built in code in the chunky, cute style of
// models.js, with the building blocks of modelKit.js. Faces +z.
// It sits behind the counter with floppy ears and wags its tail; now and then it
// tilts its head, as if asking "How do you feel?", and pants happily.
// Returns a controller: { object, update(dt, time) }.
import * as THREE from 'three';
import { part, roundedBox, cartoonEye } from '../modelKit.js';
import { bakeStatic } from '../merge.js';

const FUR = 0xd9a25c;
const EAR = 0x8a5a33;
const CREAM = 0xfff1dc;
const INK = 0x2a1d16;

// Big enough to look over the counter like the other grown-up animals.
const SCALE = 1.15;

export function createDog() {
  const group = new THREE.Group();

  // Sitting: round haunches, the hind paws in front of them, and two straight front legs.
  for (const side of [-1, 1]) {
    const haunch = part(new THREE.SphereGeometry(0.2, 10, 8), FUR, [side * 0.19, 0.2, -0.08]);
    haunch.scale.set(0.9, 1, 1.25);
    group.add(haunch);
    group.add(part(roundedBox(0.14, 0.08, 0.22, 0.04), CREAM, [side * 0.24, 0.04, 0.08]));
    group.add(part(new THREE.CylinderGeometry(0.065, 0.075, 0.46, 8), FUR, [side * 0.12, 0.27, 0.16]));
    group.add(part(roundedBox(0.14, 0.08, 0.18, 0.04), CREAM, [side * 0.12, 0.04, 0.22]));
  }

  // The body: upright and a little leaning back, with a light chest.
  const body = new THREE.Group();
  group.add(body);
  const torso = part(roundedBox(0.46, 0.66, 0.42, 0.18), FUR, [0, 0.52, 0]);
  torso.rotation.x = -0.18;
  body.add(torso);
  const chest = part(new THREE.SphereGeometry(0.16, 10, 8), CREAM, [0, 0.52, 0.16]);
  chest.scale.set(1, 1.2, 0.45);
  body.add(chest);

  // A red collar with a round golden tag.
  const collar = part(new THREE.TorusGeometry(0.18, 0.035, 6, 16), 0xe63b3b, [0, 0.83, 0.02]);
  collar.rotation.x = Math.PI / 2 + 0.25;
  body.add(collar);
  const tag = part(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 10), 0xffd23f, [0, 0.76, 0.21]);
  tag.rotation.x = Math.PI / 2;
  body.add(tag);

  // The tail on a pivot at the back, so it can wag.
  const tail = new THREE.Group();
  tail.position.set(0, 0.16, -0.26);
  const tailPiece = part(new THREE.CapsuleGeometry(0.05, 0.3, 4, 8), FUR, [0, 0.17, -0.05]);
  tailPiece.rotation.x = -0.4;
  tail.add(tailPiece);
  tail.add(part(new THREE.SphereGeometry(0.06, 8, 6), CREAM, [0, 0.33, -0.12]));
  group.add(tail);

  // The head: round fur, a light muzzle with a big nose, big eyes and brows.
  const head = new THREE.Group();
  head.position.set(0, 1.08, 0.06);
  body.add(head);
  head.add(part(roundedBox(0.54, 0.46, 0.46, 0.2), FUR, [0, 0, 0]));
  head.add(part(roundedBox(0.3, 0.2, 0.22, 0.09), CREAM, [0, -0.1, 0.24]));
  const nose = part(new THREE.SphereGeometry(0.06, 10, 8), INK, [0, -0.03, 0.36]);
  nose.scale.set(1.3, 0.85, 0.9);
  head.add(nose);
  head.add(part(new THREE.SphereGeometry(0.015, 6, 4), 0xffffff, [-0.025, -0.01, 0.41]));
  for (const side of [-1, 1]) {
    const eye = cartoonEye(0.07);
    eye.position.set(side * 0.12, 0.07, 0.2);
    eye.rotation.y = side * 0.15;
    head.add(eye);
    const brow = part(roundedBox(0.1, 0.025, 0.03, 0.012), EAR, [side * 0.12, 0.17, 0.225]);
    brow.rotation.z = -side * 0.18;
    head.add(brow);
    const cheek = part(new THREE.SphereGeometry(0.045, 8, 6), 0xffa8a8, [side * 0.2, -0.06, 0.2]);
    cheek.scale.z = 0.4;
    head.add(cheek);
  }
  // A happy smile under the nose, and a tongue that comes out when it pants.
  for (const side of [-1, 1]) {
    const smile = part(new THREE.CapsuleGeometry(0.013, 0.06, 2, 6), INK, [side * 0.045, -0.14, 0.35]);
    smile.rotation.z = -side * 1.0;
    head.add(smile);
  }
  const tongue = part(roundedBox(0.08, 0.1, 0.03, 0.015), 0xff8fa3, [0, -0.17, 0.34]);
  head.add(tongue);

  // Floppy ears on pivots at the top corners of the head.
  const ears = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.25, 0.16, 0);
    const ear = part(roundedBox(0.09, 0.36, 0.22, 0.045), EAR, [side * 0.03, -0.16, 0]);
    ear.rotation.z = side * 0.12;
    pivot.add(ear);
    head.add(pivot);
    ears.push({ pivot, side });
  }

  bakeStatic(head, [...ears.map((ear) => ear.pivot), tongue]);
  bakeStatic(body, [head]);
  bakeStatic(tail);
  bakeStatic(group, [body, tail]);

  group.scale.setScalar(SCALE);

  let nextTilt = 2;
  let nextPant = 4;
  return {
    object: group,
    update(dt, time) {
      // The tail wags all the time, faster in short happy bursts.
      const burst = Math.sin(time * 0.7) > 0.4;
      tail.rotation.z = Math.sin(time * (burst ? 16 : 6)) * (burst ? 0.55 : 0.3);

      // Now and then a curious head tilt; the ears swing along.
      if (time > nextTilt + 2) nextTilt = time + 3 + Math.random() * 4;
      const since = time - nextTilt;
      const tilt = since > 0 && since < 2 ? Math.sin((since / 2) * Math.PI) : 0;
      head.rotation.z = tilt * 0.3 + Math.sin(time * 0.9) * 0.04;
      head.rotation.y = Math.sin(time * 0.5) * 0.2;

      // Panting: the tongue comes out and the body breathes quickly.
      if (time > nextPant + 2.5) nextPant = time + 4 + Math.random() * 4;
      const panting = time > nextPant && time < nextPant + 2.5;
      tongue.position.y = -0.17 - (panting ? 0.05 + Math.abs(Math.sin(time * 12)) * 0.02 : 0);
      tongue.visible = panting;
      body.position.y = panting ? Math.abs(Math.sin(time * 12)) * 0.01 : Math.sin(time * 1.8) * 0.008;

      for (const { pivot, side } of ears) {
        pivot.rotation.z = side * (0.1 + tilt * 0.25 + Math.sin(time * 2.3 + side) * 0.05);
        pivot.rotation.x = Math.sin(time * 1.7) * 0.06;
      }
    },
  };
}
