// The grown-up frog at its stand, built in code in the chunky style of Kenney's
// Cube Pets (see modelKit.js). Faces +z.
// It sits on a stump with a lily pad, so it looks over the counter: a wide block
// head with big eyes on top and a wide smile, folded legs with webbed feet and a
// red bow tie (the frog is the park's musician). Now and then it croaks: its
// throat puffs up twice and it gives a little bob. It blinks and looks around.
// Returns a controller: { object, update(dt, time) }.
import * as THREE from 'three';
import { bakeStatic } from '../merge.js';
import { chunkyBox, disc, part, petEye } from '../modelKit.js';

const GREEN = 0x4fae45;
const DARK = 0x3a8a3a;
const BELLY = 0xdff2b0;
const PAD = 0x5cbf4a;
const MOUTH = 0x2a3a2a;

// A flat foot with three round toe pads, pointing forward.
function foot(group, [x, y, z], turn) {
  const holder = new THREE.Group();
  holder.position.set(x, y, z);
  holder.rotation.y = turn;
  holder.add(part(chunkyBox(0.18, 0.05, 0.24, 0.02), DARK, [0, 0.025, 0]));
  for (const toe of [-1, 0, 1]) holder.add(part(chunkyBox(0.06, 0.05, 0.08, 0.02), DARK, [toe * 0.065, 0.025, 0.14 - Math.abs(toe) * 0.02]));
  group.add(holder);
}

export function createFrog() {
  const group = new THREE.Group();

  // The seat: a stump with a lily pad on top (the notch faces the back).
  group.add(part(new THREE.CylinderGeometry(0.36, 0.42, 0.32, 10), 0x8a5a33, [0, 0.16, 0]));
  group.add(part(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 16, 1, false, Math.PI * 0.12, Math.PI * 1.76), PAD, [0, 0.34, 0]));

  // Everything above the seat: it bobs when the frog croaks.
  const body = new THREE.Group();
  body.position.y = 0.36;
  group.add(body);

  // Folded back legs on both sides with big webbed feet, and short front arms.
  for (const side of [-1, 1]) {
    body.add(part(chunkyBox(0.22, 0.26, 0.42, 0.07), DARK, [side * 0.36, 0.14, -0.04]));
    foot(body, [side * 0.38, 0, 0.2], side * 0.25);
    body.add(part(chunkyBox(0.1, 0.26, 0.1, 0.03), GREEN, [side * 0.2, 0.15, 0.26]));
    foot(body, [side * 0.2, 0, 0.3], side * 0.1);
  }
  body.add(part(chunkyBox(0.68, 0.48, 0.56, 0.1), GREEN, [0, 0.3, 0]));
  body.add(part(chunkyBox(0.46, 0.34, 0.06, 0.03), BELLY, [0, 0.27, 0.28]));

  // The head: wide, with a big smile, pink cheeks and two nostrils.
  const head = new THREE.Group();
  head.position.set(0, 0.56, 0.02);
  body.add(head);
  head.add(part(chunkyBox(0.92, 0.38, 0.66, 0.12), GREEN, [0, 0.14, 0]));
  head.add(part(chunkyBox(0.56, 0.04, 0.03, 0.01), MOUTH, [0, 0.04, 0.335]));
  for (const side of [-1, 1]) {
    const corner = part(chunkyBox(0.12, 0.04, 0.03, 0.01), MOUTH, [side * 0.32, 0.07, 0.335]);
    corner.rotation.z = side * 0.45;
    head.add(corner);
    head.add(part(disc(0.065, 0.02, 8), 0xff8fa3, [side * 0.34, 0.15, 0.335]));
    head.add(part(chunkyBox(0.04, 0.03, 0.03, 0.01), MOUTH, [side * 0.06, 0.24, 0.335]));
    // The bumps on top that carry the eyes.
    head.add(part(chunkyBox(0.32, 0.26, 0.3, 0.08), GREEN, [side * 0.25, 0.36, 0.1]));
  }

  // Big eyes on the bumps; they shut for a moment when the frog blinks.
  const eyes = new THREE.Group();
  eyes.position.set(0, 0.38, 0.255);
  for (const side of [-1, 1]) {
    const eye = petEye(0.12, { look: [-side * 0.1, -0.05] });
    eye.position.x = side * 0.25;
    eyes.add(eye);
  }
  head.add(eyes);

  // A red bow tie.
  body.add(part(chunkyBox(0.07, 0.07, 0.05, 0.02), 0xb8231c, [0, 0.4, 0.33]));
  for (const side of [-1, 1]) {
    const wing = part(chunkyBox(0.12, 0.11, 0.04, 0.02), 0xe2362b, [side * 0.08, 0.4, 0.32]);
    wing.rotation.z = side * 0.2;
    body.add(wing);
  }

  // The throat sac, small until the frog croaks.
  const throat = part(chunkyBox(0.3, 0.16, 0.14, 0.06), 0xf1f8cf, [0, 0.5, 0.3]);
  throat.scale.set(1, 0.5, 0.5);
  body.add(throat);

  bakeStatic(eyes);
  bakeStatic(head, [eyes]);
  bakeStatic(body, [head, throat]);
  bakeStatic(group, [body]);

  let nextCroak = 2;
  let nextBlink = 1.5;
  return {
    object: group,
    update(dt, time) {
      if (time > nextCroak + 1.4) nextCroak = time + 4 + Math.random() * 4;
      const since = time - nextCroak;
      // Two puffs in 1.2 s.
      const puff = since > 0 && since < 1.2 ? Math.abs(Math.sin((since / 1.2) * Math.PI * 2)) : 0;
      throat.scale.set(1 + puff * 0.6, 0.5 + puff * 1.2, 0.5 + puff * 1.4);
      body.position.y = 0.36 + puff * 0.04;
      body.scale.y = 1 + Math.sin(time * 2.2) * 0.012;
      head.rotation.x = -puff * 0.12;
      head.rotation.y = (1 - puff) * Math.sin(time * 0.5) * 0.25;

      if (time > nextBlink) nextBlink = time + 2.5 + Math.random() * 3;
      const sinceBlink = nextBlink - time;
      eyes.scale.y = sinceBlink > 0 && sinceBlink < 0.15 ? 0.1 : 1;
    },
  };
}
