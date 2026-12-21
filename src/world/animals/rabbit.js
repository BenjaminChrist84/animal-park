// The grown-up rabbit at its stand, built in code in the chunky style of Kenney's
// Cube Pets (see modelKit.js). Faces +z.
// It sits upright on big hind feet: a round head with long ears (one bends over at
// the tip), a pink nose, two buck teeth and whiskers, a cream belly and a white
// puff of a tail. Its nose sniffs, its ears twitch, it blinks, and now and then it
// does two little hops.
// Returns a controller: { object, update(dt, time), setSleep(amount) }.
import * as THREE from 'three';
import { bakeStatic } from '../merge.js';
import { chunkyBox, disc, part, petEye } from '../modelKit.js';

const FUR = 0xb89c80;
const DARK_FUR = 0x9a7f64;
const CREAM = 0xf6ecdc;
const PINK = 0xf4a6b8;
const NOSE = 0xe87a95;
const WHITE = 0xffffff;
const WHISKER = 0x6b5646;

export function createRabbit() {
  const group = new THREE.Group();
  // Everything hops together.
  const hopper = new THREE.Group();
  group.add(hopper);

  // Big long hind feet with pink pads at the heels, and the round haunches.
  for (const side of [-1, 1]) {
    hopper.add(part(chunkyBox(0.17, 0.1, 0.46, 0.04), FUR, [side * 0.21, 0.05, 0.1]));
    hopper.add(part(chunkyBox(0.15, 0.04, 0.1, 0.015), CREAM, [side * 0.21, 0.07, 0.31]));
    hopper.add(part(chunkyBox(0.24, 0.3, 0.38, 0.09), FUR, [side * 0.2, 0.22, -0.04]));
  }

  // The body: pear-shaped and upright, with a cream belly.
  const body = new THREE.Group();
  hopper.add(body);
  body.add(part(chunkyBox(0.56, 0.42, 0.48, 0.12), FUR, [0, 0.3, -0.02]));
  body.add(part(chunkyBox(0.44, 0.26, 0.38, 0.1), FUR, [0, 0.52, -0.02]));
  body.add(part(chunkyBox(0.34, 0.42, 0.08, 0.04), CREAM, [0, 0.36, 0.22]));
  body.add(part(chunkyBox(0.26, 0.14, 0.06, 0.03), CREAM, [0, 0.56, 0.17]));
  // Little front paws held up in front of the chest.
  for (const side of [-1, 1]) {
    const paw = part(chunkyBox(0.1, 0.17, 0.1, 0.035), FUR, [side * 0.11, 0.46, 0.22]);
    paw.rotation.x = 0.4;
    body.add(paw);
    body.add(part(chunkyBox(0.09, 0.06, 0.09, 0.025), CREAM, [side * 0.11, 0.38, 0.26]));
  }
  // The white puff tail, round at the back and a bit to the side.
  const tail = part(chunkyBox(0.24, 0.24, 0.2, 0.1), WHITE, [0.1, 0.22, -0.3]);
  hopper.add(tail);

  // The round head on a pivot, so it can tilt.
  const head = new THREE.Group();
  head.position.set(0, 0.82, 0.02);
  body.add(head);
  head.add(part(chunkyBox(0.62, 0.5, 0.5, 0.16), FUR, [0, 0, 0]));
  // Fluffy cheeks at the sides.
  for (const side of [-1, 1]) {
    head.add(part(chunkyBox(0.16, 0.18, 0.28, 0.07), FUR, [side * 0.29, -0.11, 0.05]));
    head.add(part(disc(0.045, 0.02, 8), 0xf2b5b5, [side * 0.23, -0.07, 0.26]));
  }
  // The muzzle: two round cream pads with a pink nose above and two buck teeth below.
  for (const side of [-1, 1]) {
    head.add(part(chunkyBox(0.13, 0.12, 0.1, 0.05), CREAM, [side * 0.065, -0.11, 0.255]));
  }
  const nose = part(chunkyBox(0.1, 0.06, 0.06, 0.025), NOSE, [0, -0.04, 0.305]);
  head.add(nose);
  head.add(part(chunkyBox(0.04, 0.012, 0.02, 0.004), WHISKER, [0, -0.085, 0.31]));
  for (const side of [-1, 1]) head.add(part(chunkyBox(0.042, 0.07, 0.025, 0.008), WHITE, [side * 0.024, -0.2, 0.275]));
  // Whiskers: three thin lines on each side of the muzzle.
  for (const side of [-1, 1]) {
    for (const [y, tilt] of [[-0.08, 0.2], [-0.11, 0], [-0.14, -0.2]]) {
      const whisker = part(chunkyBox(0.18, 0.012, 0.012, 0.004), WHISKER, [side * 0.22, y, 0.275]);
      whisker.rotation.z = side * tilt;
      head.add(whisker);
    }
  }

  const eyes = new THREE.Group();
  eyes.position.set(0, 0.06, 0.26);
  for (const side of [-1, 1]) {
    const eye = petEye(0.09, { look: [-side * 0.06, -0.06], pupilSize: 0.68 });
    eye.position.x = side * 0.15;
    eye.add(part(disc(0.022, 0.02, 6), WHITE, [side * 0.025, 0.035, 0.04]));
    eyes.add(eye);
  }
  head.add(eyes);

  // Long ears on pivots with pink insides. The left one stands up straight; the
  // right one leans out and its tip bends over.
  const ears = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.13, 0.22, -0.04);
    pivot.add(part(chunkyBox(0.17, 0.3, 0.09, 0.045), FUR, [0, 0.14, 0]));
    pivot.add(part(chunkyBox(0.09, 0.25, 0.02, 0.008), PINK, [0, 0.14, 0.045]));
    const top = new THREE.Group();
    top.position.set(0, 0.27, 0);
    top.add(part(chunkyBox(0.16, 0.24, 0.09, 0.05), FUR, [0, 0.11, 0]));
    top.add(part(chunkyBox(0.08, 0.18, 0.02, 0.008), PINK, [0, 0.1, 0.045]));
    top.add(part(chunkyBox(0.12, 0.06, 0.08, 0.03), DARK_FUR, [0, 0.225, 0]));
    top.rotation.z = side > 0 ? -0.55 : 0;
    pivot.add(top);
    head.add(pivot);
    ears.push({ pivot, top, side });
  }

  for (const { pivot, top } of ears) {
    bakeStatic(top);
    bakeStatic(pivot, [top]);
  }
  bakeStatic(eyes);
  bakeStatic(head, [eyes, nose, ...ears.map((ear) => ear.pivot)]);
  bakeStatic(body, [head]);
  bakeStatic(hopper, [body]);

  let clock = 0;
  let sleep = 0;
  let nextBlink = 2;
  let nextTwitch = 1;
  return {
    object: group,
    // Asleep at a closed stand (closedStand.js), it keeps its eyes shut.
    setSleep(amount) {
      sleep = amount;
    },
    // `time` is optional: without it the rabbit keeps its own clock.
    update(dt, time = (clock += dt)) {
      // Now and then two little hops behind the counter, but not in its sleep.
      const since = time % 5;
      const hop = since < 1 && sleep === 0 ? Math.abs(Math.sin(since * Math.PI * 2)) : 0;
      hopper.position.y = hop * 0.22;
      hopper.rotation.x = -hop * 0.12;
      body.scale.y = 1 + Math.sin(time * 2.6) * 0.012;

      // The nose sniffs all the time, in quick little bursts.
      nose.scale.set(1 + Math.max(0, Math.sin(time * 14)) * 0.18 * (Math.sin(time * 1.3) > 0 ? 1 : 0), 1, 1);
      head.rotation.z = Math.sin(time * 0.8) * 0.08;
      head.rotation.y = Math.sin(time * 0.5 + 2) * 0.22;

      if (time > nextBlink) nextBlink = time + 2.5 + Math.random() * 3;
      const sinceBlink = nextBlink - time;
      eyes.scale.y = sleep > 0.5 || (sinceBlink > 0 && sinceBlink < 0.14) ? 0.12 : 1;

      // The ears flop back on a hop and twitch now and then.
      if (time > nextTwitch + 0.35) nextTwitch = time + 1.8 + Math.random() * 2.5;
      const twitch = time > nextTwitch && time < nextTwitch + 0.35 ? Math.sin(((time - nextTwitch) / 0.35) * Math.PI * 2) * 0.2 : 0;
      for (const { pivot, top, side } of ears) {
        pivot.rotation.z = -side * (side > 0 ? 0.22 : 0.08) + (side < 0 ? twitch : 0);
        pivot.rotation.x = -hop * 0.35;
        top.rotation.z = side > 0 ? -0.55 + Math.sin(time * 1.7) * 0.08 : 0;
      }
    },
  };
}
