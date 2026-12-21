// The grown-up bear at its stand (and in its Connect Four), built in code in the
// chunky style of Kenney's Cube Pets (see modelKit.js). Faces +z.
// A big, round brown bear sitting with its feet stuck out: a wide head with small
// round ears, a short tan muzzle with a big dark nose, a tan belly, thick arms and
// paws with light pads. It breathes, blinks, sways its head and pats its belly;
// `play('dance')` or `play('gesture-positive')` makes it cheer with its arms up.
// Returns a controller: { object, update(dt, time), play(clip), setSleep(amount) }.
import * as THREE from 'three';
import { bakeStatic } from '../merge.js';
import { chunkyBox, disc, part, petEye } from '../modelKit.js';

const BROWN = 0x8a5a3b;
const DARK_BROWN = 0x6e452c;
const TAN = 0xd9b48a;
const NOSE = 0x2a1c14;

const CHEER_SECONDS = 2.4;

export function createBear() {
  const group = new THREE.Group();

  // Thick hind legs stuck out in front, with big light pads on the soles.
  for (const side of [-1, 1]) {
    group.add(part(chunkyBox(0.3, 0.28, 0.46, 0.1), BROWN, [side * 0.3, 0.14, 0.16]));
    group.add(part(chunkyBox(0.24, 0.22, 0.04, 0.02), TAN, [side * 0.3, 0.14, 0.4]));
    for (const toe of [-1, 0, 1]) group.add(part(disc(0.035, 0.02, 6), TAN, [side * 0.3 + toe * 0.07, 0.29, 0.39]));
  }

  // The big round body with its tan belly.
  const body = new THREE.Group();
  group.add(body);
  body.add(part(chunkyBox(0.96, 0.74, 0.74, 0.22), BROWN, [0, 0.44, -0.04]));
  body.add(part(chunkyBox(0.58, 0.48, 0.08, 0.06), TAN, [0, 0.42, 0.33]));
  body.add(part(chunkyBox(0.16, 0.1, 0.18, 0.05), BROWN, [0, 0.14, -0.44]));

  // Thick arms on pivots at the shoulders, resting on the belly; light paw pads.
  const arms = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.46, 0.7, 0.04);
    pivot.add(part(chunkyBox(0.24, 0.4, 0.26, 0.09), BROWN, [side * 0.02, -0.17, 0.04]));
    pivot.add(part(chunkyBox(0.22, 0.1, 0.22, 0.05), DARK_BROWN, [side * 0.02, -0.37, 0.06]));
    pivot.add(part(chunkyBox(0.15, 0.13, 0.03, 0.015), TAN, [side * 0.02, -0.31, 0.175]));
    body.add(pivot);
    arms.push({ pivot, side });
  }

  // The wide head on a pivot.
  const head = new THREE.Group();
  head.position.set(0, 0.96, 0.04);
  body.add(head);
  head.add(part(chunkyBox(0.84, 0.62, 0.64, 0.2), BROWN, [0, 0.1, 0]));
  // Small round ears on the top corners, tan inside.
  for (const side of [-1, 1]) {
    head.add(part(disc(0.14, 0.12, 10), BROWN, [side * 0.32, 0.4, -0.04]));
    head.add(part(disc(0.08, 0.04, 10), TAN, [side * 0.32, 0.39, 0.03]));
  }
  // A short, wide tan muzzle with a big dark nose and a little smile.
  head.add(part(chunkyBox(0.38, 0.24, 0.14, 0.08), TAN, [0, -0.04, 0.35]));
  head.add(part(chunkyBox(0.17, 0.1, 0.08, 0.04), NOSE, [0, 0.03, 0.43]));
  head.add(part(chunkyBox(0.03, 0.07, 0.03, 0.01), NOSE, [0, -0.05, 0.425]));
  for (const side of [-1, 1]) {
    const smile = part(chunkyBox(0.09, 0.03, 0.03, 0.01), NOSE, [side * 0.05, -0.1, 0.42]);
    smile.rotation.z = side * 0.4;
    head.add(smile);
    head.add(part(disc(0.06, 0.02, 8), 0xe39a86, [side * 0.29, -0.02, 0.325]));
  }

  const eyes = new THREE.Group();
  eyes.position.set(0, 0.17, 0.325);
  for (const side of [-1, 1]) {
    const eye = petEye(0.075, { look: [-side * 0.06, -0.06], pupilSize: 0.7 });
    eye.position.x = side * 0.17;
    eye.add(part(disc(0.02, 0.02, 6), 0xffffff, [side * 0.025, 0.03, 0.04]));
    eyes.add(eye);
    // Friendly brows, a little raised.
    const brow = part(chunkyBox(0.1, 0.025, 0.02, 0.008), DARK_BROWN, [side * 0.17, 0.12, 0.0]);
    brow.rotation.z = side * 0.2;
    eyes.add(brow);
  }
  head.add(eyes);

  bakeStatic(eyes);
  bakeStatic(head, [eyes]);
  for (const { pivot } of arms) bakeStatic(pivot);
  bakeStatic(body, [head, ...arms.map((arm) => arm.pivot)]);
  bakeStatic(group, [body]);

  let clock = 0;
  let sleep = 0;
  let nextBlink = 2;
  let cheerUntil = -1;
  let cheerFrom = -1;
  let wantCheer = false;
  return {
    object: group,
    // Asleep at a closed stand (closedStand.js), it keeps its eyes shut.
    setSleep(amount) {
      sleep = amount;
    },
    // The bear's Connect Four asks for a cheer at the end of a game.
    play(clip) {
      if (clip === 'dance' || clip === 'gesture-positive') wantCheer = true;
    },
    // `time` is optional: without it the bear keeps its own clock.
    update(dt, time = (clock += dt)) {
      if (wantCheer) {
        wantCheer = false;
        cheerFrom = time;
        cheerUntil = time + CHEER_SECONDS;
      }
      const cheering = time < cheerUntil;
      const up = cheering ? Math.sin(Math.min(1, (time - cheerFrom) / 0.3) * Math.PI * 0.5) : 0;

      body.scale.set(1 + Math.sin(time * 1.8) * 0.01, 1 + Math.sin(time * 1.8) * 0.018, 1);
      head.rotation.z = Math.sin(time * 0.6) * 0.07;
      head.rotation.y = Math.sin(time * 0.4 + 1) * 0.18;

      if (time > nextBlink) nextBlink = time + 2.5 + Math.random() * 3;
      const sinceBlink = nextBlink - time;
      eyes.scale.y = sleep > 0.5 || (sinceBlink > 0 && sinceBlink < 0.16) ? 0.12 : 1;

      // Resting, it pats its round belly now and then; cheering, both arms go up.
      const pat = Math.max(0, Math.sin(time * 0.9)) ** 4 * Math.abs(Math.sin(time * 9));
      for (const { pivot, side } of arms) {
        const wave = cheering ? Math.sin(time * 9 + side) * 0.2 : 0;
        pivot.rotation.z = side * (0.12 + up * 2.3 + wave);
        pivot.rotation.x = (1 - up) * (-0.3 - (side > 0 ? pat * 0.25 : 0));
      }
    },
  };
}
