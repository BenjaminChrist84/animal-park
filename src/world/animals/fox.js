// The grown-up fox at its stand, built in code in the chunky style of Kenney's
// Cube Pets (see modelKit.js). Faces +z.
// It sits upright: big pointed ears with dark tips, a narrow snout with a white
// muzzle and flaring white cheeks, a white bib, dark socks, and a big bushy tail
// with a white tip curled round to its side. Its almond eyes glance sideways under
// one raised brow: a clever look. It blinks, tilts its head, twitches its ears and
// wags its tail.
// Returns a controller: { object, update(dt, time), setSleep(amount) }.
import * as THREE from 'three';
import { bakeStatic } from '../merge.js';
import { chunkyBox, disc, part, petEye } from '../modelKit.js';

const ORANGE = 0xe8742a;
const DARK_ORANGE = 0xc95a1e;
const WHITE = 0xfaf3e8;
const DARK = 0x3b2a22;
const NOSE = 0x241a16;

// A pyramid with a flat front face, for the pointed ears: four sides, turned so a
// face looks forward, flattened front to back.
function pyramid(radius, height, color, [x, y, z], depth = 0.5) {
  const mesh = part(new THREE.ConeGeometry(radius, height, 4, 1).rotateY(Math.PI / 4), color, [x, y, z]);
  mesh.scale.z = depth;
  return mesh;
}

export function createFox() {
  const group = new THREE.Group();

  // Haunches and long hind feet, with dark socks.
  for (const side of [-1, 1]) {
    group.add(part(chunkyBox(0.22, 0.3, 0.4, 0.07), ORANGE, [side * 0.22, 0.17, -0.04]));
    group.add(part(chunkyBox(0.14, 0.08, 0.26, 0.03), DARK, [side * 0.24, 0.04, 0.17]));
  }

  // Everything above the hind legs: it breathes and turns a little.
  const body = new THREE.Group();
  group.add(body);
  const torso = part(chunkyBox(0.5, 0.56, 0.42, 0.1), ORANGE, [0, 0.5, -0.02]);
  torso.rotation.x = -0.08;
  body.add(torso);
  // The white bib: wide under the chin, narrowing down the chest.
  body.add(part(chunkyBox(0.36, 0.24, 0.08, 0.04), WHITE, [0, 0.66, 0.2]));
  body.add(part(chunkyBox(0.24, 0.2, 0.08, 0.04), WHITE, [0, 0.47, 0.21]));
  // Straight front legs with dark socks and paws.
  for (const side of [-1, 1]) {
    body.add(part(chunkyBox(0.13, 0.26, 0.13, 0.04), ORANGE, [side * 0.15, 0.36, 0.18]));
    body.add(part(chunkyBox(0.14, 0.26, 0.14, 0.04), DARK, [side * 0.15, 0.15, 0.19]));
    body.add(part(chunkyBox(0.15, 0.07, 0.19, 0.03), DARK, [side * 0.15, 0.035, 0.23]));
  }

  // The head sits on a pivot, so it can tilt and turn.
  const head = new THREE.Group();
  head.position.set(0, 0.96, 0.04);
  body.add(head);
  head.add(part(chunkyBox(0.6, 0.44, 0.46, 0.1), ORANGE, [0, 0.02, 0]));
  // The lower half of the face is white and flares out at the cheeks into points:
  // the fox's triangular face.
  head.add(part(chunkyBox(0.64, 0.17, 0.4, 0.05), WHITE, [0, -0.13, 0.04]));
  for (const side of [-1, 1]) {
    const cheek = part(chunkyBox(0.14, 0.08, 0.3, 0.03), WHITE, [side * 0.33, -0.18, 0.02]);
    cheek.rotation.z = -side * 0.5;
    head.add(cheek);
  }
  // A pointed snout in two steps: orange on top, white below, a dark nose on the tip.
  head.add(part(chunkyBox(0.26, 0.11, 0.18, 0.04), ORANGE, [0, -0.04, 0.3]));
  head.add(part(chunkyBox(0.26, 0.1, 0.18, 0.04), WHITE, [0, -0.14, 0.3]));
  head.add(part(chunkyBox(0.17, 0.08, 0.14, 0.03), ORANGE, [0, -0.06, 0.42]));
  head.add(part(chunkyBox(0.17, 0.08, 0.14, 0.03), WHITE, [0, -0.13, 0.42]));
  head.add(part(chunkyBox(0.1, 0.07, 0.06, 0.025), NOSE, [0, -0.05, 0.5]));
  // A small smile under the nose.
  for (const side of [-1, 1]) {
    const smile = part(chunkyBox(0.07, 0.02, 0.02, 0.006), DARK, [side * 0.03, -0.165, 0.495]);
    smile.rotation.z = side * 0.35;
    head.add(smile);
  }

  // Big almond eyes glancing to the side: a clever look. One brow is raised.
  const eyes = new THREE.Group();
  eyes.position.set(0, 0.07, 0.235);
  for (const side of [-1, 1]) {
    const eye = petEye(0.085, { look: [0.18, -0.02], pupilSize: 0.64 });
    eye.position.x = side * 0.15;
    eye.rotation.z = side * 0.18;
    eye.scale.set(1.12, 0.95, 1);
    eye.add(part(disc(0.022, 0.02, 6), 0xffffff, [0.04, 0.035, 0.04]));
    eyes.add(eye);
    const brow = part(chunkyBox(0.11, 0.03, 0.03, 0.01), DARK_ORANGE, [side * 0.16, side > 0 ? 0.135 : 0.115, 0.01]);
    brow.rotation.z = side > 0 ? 0.25 : -0.12;
    eyes.add(brow);
  }
  head.add(eyes);

  // Big pointed ears on pivots, so they can twitch: orange with a white inside and dark tips.
  const ears = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.18, 0.22, -0.04);
    pivot.add(pyramid(0.2, 0.38, ORANGE, [0, 0.17, 0]));
    pivot.add(pyramid(0.12, 0.24, WHITE, [0, 0.12, 0.045], 0.3));
    pivot.add(pyramid(0.08, 0.15, DARK, [0, 0.3, 0.004], 0.56));
    head.add(pivot);
    ears.push({ pivot, side });
  }

  // The big bushy tail: from the back it sweeps out to the fox's left and up beside
  // the body, so it shows from the front, its white tip pointing up and out.
  const tail = new THREE.Group();
  tail.position.set(0.16, 0.2, -0.22);
  group.add(tail);
  for (const [x, y, z, size, tilt] of [
    [0.04, 0.0, -0.04, 0.24, 0.2],
    [0.24, 0.1, -0.02, 0.34, -0.3],
    [0.42, 0.3, 0.04, 0.4, 0.25],
    [0.5, 0.56, 0.08, 0.38, -0.2],
  ]) {
    tail.add(part(chunkyBox(size, size, size, 0.08), ORANGE, [x, y, z]).rotateZ(tilt));
  }
  const tip = new THREE.Group();
  tip.position.set(0.5, 0.76, 0.08);
  tail.add(tip);
  tip.add(part(chunkyBox(0.3, 0.16, 0.3, 0.06), WHITE, [0, 0.02, 0]).rotateZ(-0.2));
  tip.add(part(chunkyBox(0.2, 0.12, 0.2, 0.04), WHITE, [0.03, 0.13, 0]).rotateZ(-0.35));
  tip.add(part(chunkyBox(0.1, 0.08, 0.1, 0.02), WHITE, [0.06, 0.21, 0]).rotateZ(-0.5));

  for (const { pivot } of ears) bakeStatic(pivot);
  bakeStatic(eyes);
  bakeStatic(head, [eyes, ...ears.map((ear) => ear.pivot)]);
  bakeStatic(tip);
  bakeStatic(tail, [tip]);
  bakeStatic(body, [head]);
  bakeStatic(group, [body, tail]);

  let clock = 0;
  let sleep = 0;
  let nextBlink = 2;
  let nextTwitch = 1.5;
  return {
    object: group,
    // Asleep at a closed stand (closedStand.js), it keeps its eyes shut.
    setSleep(amount) {
      sleep = amount;
    },
    // `time` is optional: without it the fox keeps its own clock.
    update(dt, time = (clock += dt)) {
      body.scale.y = 1 + Math.sin(time * 2.2) * 0.012;
      // A curious, clever head tilt that comes and goes.
      head.rotation.z = Math.sin(time * 0.7) * 0.14;
      head.rotation.y = Math.sin(time * 0.45 + 1) * 0.25;
      head.rotation.x = Math.sin(time * 0.9) * 0.04;

      if (time > nextBlink) nextBlink = time + 2.5 + Math.random() * 3;
      const sinceBlink = nextBlink - time;
      eyes.scale.y = sleep > 0.5 || (sinceBlink > 0 && sinceBlink < 0.14) ? 0.12 : 1;

      // The tail wags gently from side to side, its white tip a little behind.
      tail.rotation.y = Math.sin(time * 1.6) * 0.12;
      tail.rotation.z = Math.sin(time * 1.6 + 0.5) * 0.05;
      tip.rotation.z = Math.sin(time * 1.6 - 0.8) * 0.18;

      // One ear twitches every few seconds.
      if (time > nextTwitch + 0.3) nextTwitch = time + 2 + Math.random() * 3;
      const twitch = time > nextTwitch && time < nextTwitch + 0.3 ? Math.sin(((time - nextTwitch) / 0.3) * Math.PI * 2) * 0.25 : 0;
      ears[0].pivot.rotation.z = 0.12 + twitch;
      ears[1].pivot.rotation.z = -0.12;
    },
  };
}
