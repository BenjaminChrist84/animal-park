// The grown-up beaver at its stand, built in code in the chunky, cute style of
// models.js, with the building blocks of modelKit.js. Faces +z.
// Returns a controller: { object, update(dt, time) }.
//
// The beaver sits up on its flat paddle tail, wears a yellow builder's helmet
// and holds a gnawed stick. Now and then it taps its tail twice on the ground,
// and sometimes it nibbles at the stick.
import * as THREE from 'three';
import { cartoonEye, part, roundedBox } from '../modelKit.js';
import { bakeStatic } from '../merge.js';

const BROWN = 0x8b5a2b;
const DARK = 0x6b4423;
const TAN = 0xe0bb8a;
const TAIL = 0x4f3a2c;
const TOOTH = 0xfff6e2;
const PINK = 0xf4a6b8;
const HELMET = 0xffc21a;
const STICK = 0xb98a55;
const WOOD_LIGHT = 0xf1d6a8;

const SCALE = 1.08;

function squashed(mesh, [x, y, z]) {
  mesh.scale.set(x, y, z);
  return mesh;
}

export function createBeaver() {
  const group = new THREE.Group();

  // The tail: a flat paddle lying behind, on a pivot at its root so it can tap.
  const tail = new THREE.Group();
  tail.position.set(0, 0.12, -0.3);
  group.add(tail);
  const paddle = part(roundedBox(0.46, 0.07, 0.62, 0.03), TAIL, [0, 0, -0.34]);
  tail.add(paddle);
  // A criss-cross pattern of scales on top.
  for (const x of [-0.12, 0, 0.12]) tail.add(part(new THREE.BoxGeometry(0.015, 0.01, 0.5), 0x3c2c22, [x, 0.04, -0.36]));
  for (const z of [-0.18, -0.34, -0.5]) tail.add(part(new THREE.BoxGeometry(0.38, 0.01, 0.015), 0x3c2c22, [0, 0.04, z]));

  // Feet in front, flat and wide.
  for (const side of [-1, 1]) {
    const foot = part(roundedBox(0.2, 0.08, 0.28, 0.04), DARK, [side * 0.2, 0.04, 0.2]);
    foot.rotation.y = side * 0.2;
    group.add(foot);
  }

  // Everything above the feet: it bobs while the beaver breathes and nibbles.
  const body = new THREE.Group();
  group.add(body);
  const torso = part(new THREE.SphereGeometry(0.44, 14, 10), BROWN, [0, 0.62, 0]);
  torso.scale.set(1, 1.25, 0.92);
  body.add(torso);
  const belly = part(new THREE.SphereGeometry(0.33, 12, 8), TAN, [0, 0.58, 0.16]);
  belly.scale.set(0.95, 1.2, 0.75);
  body.add(belly);
  // Haunches at the sides.
  for (const side of [-1, 1]) {
    const haunch = part(new THREE.SphereGeometry(0.22, 10, 8), BROWN, [side * 0.3, 0.26, 0.04]);
    haunch.scale.set(0.8, 0.9, 1.1);
    body.add(haunch);
  }

  // Arms holding a gnawed stick in front of the tummy.
  const stick = new THREE.Group();
  stick.position.set(0, 0.86, 0.38);
  body.add(stick);
  const twig = part(new THREE.CylinderGeometry(0.045, 0.045, 0.62, 8), STICK, [0, 0, 0]);
  twig.rotation.z = Math.PI / 2 - 0.12;
  stick.add(twig);
  for (const side of [-1, 1]) stick.add(part(new THREE.CylinderGeometry(0.046, 0.046, 0.01, 8), WOOD_LIGHT, [side * 0.31, side * -0.04, 0]).rotateZ(Math.PI / 2 - 0.12));
  // A gnawed notch and a little leaf.
  stick.add(part(new THREE.SphereGeometry(0.05, 6, 4), WOOD_LIGHT, [0.05, 0.03, 0.02]));
  const leaf = part(new THREE.SphereGeometry(0.06, 6, 4), 0x5cbf4a, [-0.2, 0.08, 0]);
  leaf.scale.set(1.4, 0.5, 0.8);
  leaf.rotation.z = 0.6;
  stick.add(leaf);
  for (const side of [-1, 1]) {
    const arm = part(new THREE.CapsuleGeometry(0.07, 0.2, 3, 8), BROWN, [side * 0.26, 0.92, 0.26]);
    arm.rotation.x = 1.0;
    arm.rotation.z = side * 0.5;
    body.add(arm);
    body.add(part(new THREE.SphereGeometry(0.07, 8, 6), DARK, [side * 0.15, 0.86, 0.4]));
  }

  // The head, on top of the body.
  const head = new THREE.Group();
  head.position.set(0, 1.28, 0.04);
  body.add(head);
  const skull = part(new THREE.SphereGeometry(0.34, 14, 10), BROWN, [0, 0, 0]);
  skull.scale.set(1.08, 0.95, 1);
  head.add(skull);
  // The muzzle: two round cheeks, a big dark nose and two big front teeth.
  for (const side of [-1, 1]) {
    const cheek = part(new THREE.SphereGeometry(0.12, 10, 8), TAN, [side * 0.08, -0.1, 0.27]);
    cheek.scale.set(1, 0.85, 0.8);
    head.add(cheek);
    head.add(squashed(part(new THREE.SphereGeometry(0.055, 8, 6), PINK, [side * 0.23, -0.06, 0.24]), [1, 0.7, 0.4]));
  }
  head.add(part(roundedBox(0.14, 0.08, 0.08, 0.035), 0x2b1a12, [0, -0.02, 0.37]));
  for (const side of [-1, 1]) head.add(part(roundedBox(0.075, 0.15, 0.04, 0.014), TOOTH, [side * 0.04, -0.26, 0.32]));
  for (const side of [-1, 1]) {
    const eye = cartoonEye(0.075);
    eye.position.set(side * 0.14, 0.1, 0.27);
    head.add(eye);
    // Small round ears.
    head.add(squashed(part(new THREE.SphereGeometry(0.07, 8, 6), DARK, [side * 0.31, 0.1, -0.02]), [0.6, 1, 1]));
  }
  // Whiskers.
  for (const side of [-1, 1]) {
    for (const tilt of [-0.15, 0.12]) {
      const whisker = part(new THREE.CylinderGeometry(0.006, 0.006, 0.18, 3), 0x3c2c22, [side * 0.2, -0.12 + tilt * 0.2, 0.31]);
      whisker.rotation.z = Math.PI / 2 + side * tilt;
      head.add(whisker);
    }
  }

  // A yellow builder's helmet: the beaver builds dams.
  const helmet = part(new THREE.SphereGeometry(0.3, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), HELMET, [0, 0.16, -0.02]);
  helmet.scale.set(1.08, 0.85, 1.05);
  head.add(helmet);
  const brim = part(new THREE.CylinderGeometry(0.36, 0.36, 0.03, 16), HELMET, [0, 0.16, 0.03]);
  brim.scale.set(1, 1, 1.05);
  head.add(brim);
  head.add(part(roundedBox(0.06, 0.06, 0.5, 0.02), 0xf0a800, [0, 0.33, -0.02]));

  bakeStatic(stick);
  bakeStatic(head);
  bakeStatic(body, [head, stick]);
  bakeStatic(tail);
  bakeStatic(group, [body, tail]);
  group.scale.setScalar(SCALE);

  let nextTap = 2;
  let nextNibble = 5;
  return {
    object: group,
    update(dt, time) {
      // Two quick taps of the tail every few seconds.
      if (time > nextTap + 0.9) nextTap = time + 3 + Math.random() * 3;
      const sinceTap = time - nextTap;
      const tap = sinceTap > 0 && sinceTap < 0.9 ? Math.abs(Math.sin((sinceTap / 0.9) * Math.PI * 2)) : 0;
      tail.rotation.x = -0.18 + tap * 0.5;

      // Now and then it nibbles: the stick comes up to the teeth for a moment.
      if (time > nextNibble + 1.6) nextNibble = time + 5 + Math.random() * 4;
      const sinceNibble = time - nextNibble;
      const nibble = sinceNibble > 0 && sinceNibble < 1.6 ? Math.sin((sinceNibble / 1.6) * Math.PI) : 0;
      const chew = nibble * Math.abs(Math.sin(time * 18)) * 0.04;
      stick.position.set(0, 0.86 + nibble * 0.15, 0.38 + nibble * 0.08);
      head.rotation.x = nibble * 0.12 + chew;

      body.position.y = Math.sin(time * 1.9) * 0.012 + tap * 0.02;
      head.rotation.y = (1 - nibble) * Math.sin(time * 0.5) * 0.3;
      head.rotation.z = Math.sin(time * 0.8) * 0.04;
    },
  };
}
