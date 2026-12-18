// The grown-up owl at its stand, built in code in the chunky style of Kenney's
// Cube Pets (see modelKit.js). Faces +z.
// A big square head with a heart-shaped facial disc, round yellow eyes and ear
// tufts, on a block body with layered wings and a speckled belly. It breathes,
// blinks, looks around and lifts its wings a little.
// Returns a controller: { object, update(dt, time) }.
import * as THREE from 'three';
import { bakeStatic } from '../merge.js';
import { chunkyBox, disc, part, petEye } from '../modelKit.js';

const BROWN = 0x9a6644;
const DARK = 0x6e4630;
const TAN = 0xc79a6a;
const CREAM = 0xf2dfc0;
const ORANGE = 0xf2a23a;
const YELLOW = 0xffc93c;

const box = (width, height, depth) => new THREE.BoxGeometry(width, height, depth);

// A small "v" of two slanted bars, for the belly speckles and the brow.
function chevron(group, color, [x, y, z], width, thickness = 0.035) {
  for (const side of [-1, 1]) {
    const bar = part(box(width, thickness, 0.03), color, [x + side * width * 0.42, y + width * 0.22, z]);
    bar.rotation.z = side * 0.5;
    group.add(bar);
  }
}

export function createOwl() {
  const group = new THREE.Group();

  // Feet: three chunky orange toes each.
  for (const side of [-1, 1]) {
    for (const toe of [-1, 0, 1]) {
      const claw = part(chunkyBox(0.09, 0.08, 0.2, 0.025), ORANGE, [side * 0.22 + toe * 0.08, 0.04, 0.3]);
      claw.rotation.y = toe * 0.3;
      group.add(claw);
    }
  }

  // The body: a block with a cream belly full of little speckles.
  group.add(part(chunkyBox(0.96, 0.86, 0.82, 0.1), BROWN, [0, 0.5, 0]));
  group.add(part(chunkyBox(0.68, 0.66, 0.06, 0.03), CREAM, [0, 0.47, 0.41]));
  for (const [x, y] of [[-0.17, 0.65], [0.17, 0.65], [0, 0.5], [-0.2, 0.35], [0.2, 0.35]]) {
    chevron(group, TAN, [x, y, 0.45], 0.1);
  }

  // Wings on pivots at the shoulders, each with a row of feather tips at the bottom.
  const wings = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.48, 0.86, 0);
    pivot.add(part(chunkyBox(0.13, 0.56, 0.66, 0.05), DARK, [side * 0.04, -0.26, 0]));
    pivot.add(part(chunkyBox(0.1, 0.2, 0.6, 0.03), TAN, [side * 0.08, -0.12, 0.02]));
    for (const [z, length] of [[0.2, 0.16], [0, 0.24], [-0.2, 0.3]]) {
      pivot.add(part(chunkyBox(0.11, length, 0.18, 0.03), DARK, [side * 0.04, -0.52 - length / 2 + 0.06, z]));
    }
    group.add(pivot);
    wings.push({ pivot, side });
  }

  // The head sits on a pivot, so it can turn and tilt.
  const head = new THREE.Group();
  head.position.set(0, 0.92, 0);
  group.add(head);
  head.add(part(chunkyBox(1.16, 0.84, 0.92, 0.12), BROWN, [0, 0.4, 0]));
  // Heart-shaped facial disc: two round cream halves with a darker rim and a brow "v".
  for (const side of [-1, 1]) {
    head.add(part(disc(0.3, 0.04, 10), TAN, [side * 0.24, 0.4, 0.465]));
    head.add(part(disc(0.27, 0.04, 10), CREAM, [side * 0.24, 0.4, 0.48]));
  }
  head.add(part(box(0.2, 0.3, 0.04), CREAM, [0, 0.33, 0.48]));
  chevron(head, DARK, [0, 0.62, 0.5], 0.16, 0.06);
  const beak = part(new THREE.ConeGeometry(0.1, 0.24, 4), ORANGE, [0, 0.27, 0.54]);
  beak.rotation.x = Math.PI * 0.65;
  head.add(beak);
  // Ear tufts: two layered blocks on each corner, leaning out.
  for (const side of [-1, 1]) {
    const tuft = new THREE.Group();
    tuft.position.set(side * 0.4, 0.78, 0.05);
    tuft.rotation.z = -side * 0.5;
    tuft.add(part(chunkyBox(0.3, 0.2, 0.3, 0.05), BROWN, [0, 0.06, 0]));
    tuft.add(part(chunkyBox(0.16, 0.18, 0.22, 0.04), DARK, [side * 0.06, 0.2, 0]));
    head.add(tuft);
  }

  // Big round yellow eyes; they shut for a moment when the owl blinks.
  const eyes = new THREE.Group();
  eyes.position.set(0, 0.42, 0.5);
  for (const side of [-1, 1]) {
    const eye = petEye(0.17, { white: YELLOW, pupil: 0x2b2b33, look: [-side * 0.08, -0.05], pupilSize: 0.66 });
    eye.position.x = side * 0.24;
    eye.add(part(disc(0.035, 0.02, 6), 0xffffff, [side * 0.05, 0.06, 0.05]));
    eyes.add(eye);
  }
  head.add(eyes);

  bakeStatic(eyes);
  bakeStatic(head, [eyes]);
  for (const { pivot } of wings) bakeStatic(pivot);
  bakeStatic(group, [head, ...wings.map((w) => w.pivot)]);

  let nextBlink = 2;
  let nextLook = 3;
  let lookTarget = 0;
  return {
    object: group,
    update(dt, time) {
      // Breathing.
      group.scale.y = group.scale.x * (1 + Math.sin(time * 2) * 0.015);

      // Blink every few seconds.
      if (time > nextBlink) nextBlink = time + 2.5 + Math.random() * 3;
      const sinceBlink = nextBlink - time;
      eyes.scale.y = sinceBlink > 0 && sinceBlink < 0.15 ? 0.1 : 1;

      // Now and then look somewhere else.
      if (time > nextLook) {
        nextLook = time + 2 + Math.random() * 3;
        lookTarget = (Math.random() - 0.5) * 1.4;
      }
      head.rotation.y += (lookTarget - head.rotation.y) * Math.min(1, dt * 3);
      head.rotation.z = Math.sin(time * 0.9) * 0.06;

      for (const { pivot, side } of wings) pivot.rotation.z = side * (0.05 + Math.max(0, Math.sin(time * 1.3)) * 0.06);
    },
  };
}
