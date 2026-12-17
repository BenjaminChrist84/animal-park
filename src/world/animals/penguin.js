// The grown-up penguin at its stand, built in code in the chunky, cute style of
// models.js, with the building blocks of modelKit.js. Faces +z.
// Returns a controller: { object, update(dt, time) }.
// It stands on a little ice floe, wears a striped scarf, waddles from foot to foot now and then, and waves a flipper.
import * as THREE from 'three';
import { bakeStatic } from '../merge.js';
import { cartoonEye, part, roundedBox } from '../modelKit.js';

const SCALE = 1.05;

export function createPenguin() {
  const group = new THREE.Group();
  const dark = 0x27344d;
  const white = 0xfbfdff;
  const orange = 0xf59a23;
  const pink = 0xff9fb6;
  const scarf = 0xe2362b;
  const stripe = 0xffd23f;

  // It stands on a little ice floe, so it looks well over the counter.
  const floeTop = 0.2;
  group.add(part(new THREE.CylinderGeometry(0.5, 0.56, floeTop, 9), 0xd6f0ff, [0, floeTop / 2, 0]));
  group.add(part(new THREE.CylinderGeometry(0.48, 0.5, 0.03, 9), 0xfbfdff, [0, floeTop + 0.01, 0]));

  // Big orange feet, each on its own so they can lift while waddling.
  const feet = [];
  for (const side of [-1, 1]) {
    const foot = new THREE.Group();
    foot.position.set(side * 0.15, floeTop, 0.12);
    const sole = part(roundedBox(0.2, 0.07, 0.3, 0.03), orange, [0, 0.035, 0]);
    sole.rotation.y = side * 0.2;
    foot.add(sole);
    group.add(foot);
    feet.push(foot);
  }

  // Everything above the feet: it rocks from side to side when the penguin waddles.
  const body = new THREE.Group();
  body.position.y = floeTop + 0.06;
  group.add(body);
  const torso = part(new THREE.SphereGeometry(0.42, 16, 12), dark, [0, 0.5, 0]);
  torso.scale.set(1, 1.2, 0.92);
  body.add(torso);
  const belly = part(new THREE.SphereGeometry(0.35, 16, 12), white, [0, 0.46, 0.13]);
  belly.scale.set(0.95, 1.12, 0.75);
  body.add(belly);
  const tail = part(new THREE.ConeGeometry(0.1, 0.2, 5), dark, [0, 0.12, -0.34]);
  tail.rotation.x = -2.2;
  body.add(tail);

  // A striped scarf with an end hanging down at the front.
  const wrap = part(new THREE.TorusGeometry(0.29, 0.07, 6, 16), scarf, [0, 0.9, 0.02]);
  wrap.rotation.x = Math.PI / 2;
  wrap.scale.set(1, 0.92, 1);
  body.add(wrap);
  for (const [y, color] of [[0.78, scarf], [0.66, stripe], [0.56, scarf]]) {
    const piece = part(roundedBox(0.14, 0.12, 0.05, 0.02), color, [0.13, y, 0.36 - (0.78 - y) * 0.25]);
    piece.rotation.set(-0.25, 0, 0.12);
    body.add(piece);
  }
  for (const angle of [-0.6, 0.2, 1, 2.6, 3.4]) {
    body.add(part(new THREE.SphereGeometry(0.035, 6, 4), stripe, [Math.sin(angle) * 0.31, 0.9, Math.cos(angle) * 0.31 + 0.02]));
  }

  // Flippers hang from the shoulders on pivots, so they can wave.
  const flippers = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.37, 0.72, 0);
    const flipper = part(roundedBox(0.09, 0.46, 0.24, 0.045), dark, [side * 0.03, -0.21, 0]);
    flipper.rotation.z = side * 0.15;
    pivot.add(flipper);
    body.add(pivot);
    flippers.push({ pivot, side });
  }

  // The head: round, with a white face, big eyes, pink cheeks and an orange beak.
  const head = new THREE.Group();
  head.position.set(0, 1.12, 0.02);
  body.add(head);
  head.add(part(new THREE.SphereGeometry(0.32, 16, 12), dark, [0, 0, 0]));
  for (const side of [-1, 1]) {
    const patch = part(new THREE.SphereGeometry(0.16, 12, 10), white, [side * 0.085, 0.0, 0.19]);
    patch.scale.set(1, 1.2, 0.7);
    head.add(patch);
    const eye = cartoonEye(0.075);
    eye.position.set(side * 0.1, 0.05, 0.28);
    eye.rotation.y = side * 0.2;
    head.add(eye);
    const cheek = part(new THREE.SphereGeometry(0.05, 8, 6), pink, [side * 0.19, -0.08, 0.25]);
    cheek.scale.z = 0.4;
    head.add(cheek);
  }
  const chin = part(new THREE.SphereGeometry(0.2, 12, 8), white, [0, -0.1, 0.15]);
  chin.scale.set(1.15, 0.85, 0.75);
  head.add(chin);
  const beak = part(new THREE.ConeGeometry(0.07, 0.16, 6), orange, [0, -0.06, 0.38]);
  beak.rotation.x = Math.PI / 2;
  head.add(beak);

  bakeStatic(head);
  bakeStatic(body, [head, ...flippers.map((flipper) => flipper.pivot)]);
  bakeStatic(group, [body, ...feet]);
  group.scale.setScalar(SCALE);

  let nextWaddle = 1.5;
  let nextWave = 4;
  return {
    object: group,
    update(dt, time) {
      // A little waddle on the spot: rock from foot to foot, lifting the other one.
      if (time > nextWaddle + 2.4) nextWaddle = time + 3 + Math.random() * 3;
      const waddling = time > nextWaddle && time < nextWaddle + 2.4;
      const rock = waddling ? Math.sin((time - nextWaddle) * Math.PI * 2.5) : 0;
      body.rotation.z = rock * 0.12 + Math.sin(time * 1.3) * 0.02;
      body.position.y = floeTop + 0.06 + Math.abs(rock) * 0.02;
      feet[0].position.y = floeTop + Math.max(0, -rock) * 0.07;
      feet[1].position.y = floeTop + Math.max(0, rock) * 0.07;

      // Now and then it waves hello with its right flipper (seen from the front: our left).
      if (time > nextWave + 1.8) nextWave = time + 5 + Math.random() * 4;
      const since = time - nextWave;
      const wave = since > 0 && since < 1.8 ? Math.sin((since / 1.8) * Math.PI) : 0;
      for (const { pivot, side } of flippers) {
        const resting = side * (0.12 + Math.sin(time * 2 + side) * 0.04);
        pivot.rotation.z = side < 0 ? resting - wave * (2.2 + Math.sin(time * 14) * 0.35) : resting + rock * 0.2;
      }
      head.rotation.z = rock * -0.1 + wave * 0.15;
      head.rotation.y = (1 - wave) * Math.sin(time * 0.6) * 0.3;
    },
  };
}
