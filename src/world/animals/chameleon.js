// The grown-up chameleon on the branch of its stand, built in code in the chunky
// style of Kenney's Cube Pets (see modelKit.js). Faces +z.
// A block body with a spiky crest and a tail rolled up into a spiral, a big head
// with a helmet (casque) and turret eyes that roll on their own. It slowly runs
// through all the colours of the rainbow, and now and then its tongue shoots out.
// Returns a controller: { object, update(dt, time) }.
import * as THREE from 'three';
import { bakeStatic } from '../merge.js';
import { chunkyBox, disc, part } from '../modelKit.js';

// Its body materials change colour every frame, so they are kept out of the
// colour merge (merge.js).
function animatedMaterial() {
  const result = new THREE.MeshStandardMaterial({ color: 0x4caf50, flatShading: true, roughness: 0.8 });
  result.userData.animatedColor = true;
  return result;
}

function mesh(geometry, mat, [x, y, z] = [0, 0, 0]) {
  const result = new THREE.Mesh(geometry, mat);
  result.position.set(x, y, z);
  result.castShadow = true;
  result.receiveShadow = true;
  return result;
}

// The tail: blocks along a spiral that rolls down and in, behind the body.
function addTail(body, skin, dark) {
  const count = 16;
  const turns = Math.PI * 3.2;
  const radius = 0.27;
  const [centerY, centerZ] = [0.3, -0.62];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const angle = t * turns;
    const r = radius * (1 - t * 0.78);
    const size = 0.21 - t * 0.13;
    const block = mesh(chunkyBox(size * 0.9, size, size * 1.25, 0.03), i === count - 1 ? dark : skin, [0, centerY + r * Math.cos(angle), centerZ - r * Math.sin(angle)]);
    block.rotation.x = -angle;
    body.add(block);
  }
}

export function createChameleon() {
  const group = new THREE.Group();
  const skin = animatedMaterial();
  const light = animatedMaterial();
  const dark = animatedMaterial();

  // The whole animal sways gently on its branch. It sits a bit sideways, so
  // the children see its curly tail.
  const body = new THREE.Group();
  body.rotation.y = 0.95;
  group.add(body);
  body.add(mesh(chunkyBox(0.54, 0.5, 0.86, 0.1), skin, [0, 0.48, -0.02]));
  body.add(mesh(chunkyBox(0.44, 0.12, 0.72, 0.04), light, [0, 0.24, 0]));
  // A row of spikes along the back, highest in the middle.
  for (let i = 0; i < 6; i++) {
    const size = 0.1 + Math.sin((i / 5) * Math.PI) * 0.05;
    const spike = mesh(chunkyBox(0.06, size, size, 0.015), dark, [0, 0.74, 0.32 - i * 0.14]);
    spike.rotation.x = Math.PI / 4;
    body.add(spike);
  }
  // Stripes on the sides.
  for (const side of [-1, 1]) {
    for (const z of [-0.22, 0.02, 0.24]) body.add(mesh(chunkyBox(0.04, 0.3, 0.08, 0.015), dark, [side * 0.27, 0.5, z]));
  }

  // Four stubby legs that grip the branch with two-fingered feet.
  for (const [x, z] of [[-0.21, 0.24], [0.21, 0.24], [-0.21, -0.26], [0.21, -0.26]]) {
    body.add(mesh(chunkyBox(0.14, 0.26, 0.14, 0.03), skin, [x, 0.15, z]));
    for (const toe of [-1, 1]) {
      const finger = mesh(chunkyBox(0.08, 0.06, 0.12, 0.02), dark, [x, 0.03, z + toe * 0.05]);
      finger.rotation.x = toe * 0.35;
      body.add(finger);
    }
  }
  addTail(body, skin, dark);

  // The head: a big block with a short snout, a helmet that rises at the back,
  // a long smile and pink cheeks.
  const head = new THREE.Group();
  head.position.set(0, 0.52, 0.44);
  body.add(head);
  head.add(mesh(chunkyBox(0.6, 0.5, 0.54, 0.1), skin, [0, 0.02, 0.14]));
  head.add(mesh(chunkyBox(0.38, 0.28, 0.2, 0.07), skin, [0, -0.04, 0.44]));
  const casque = mesh(chunkyBox(0.44, 0.16, 0.56, 0.06), dark, [0, 0.3, -0.02]);
  casque.rotation.x = 0.4;
  head.add(casque);
  head.add(part(chunkyBox(0.3, 0.025, 0.03, 0.01), 0x3a2a3a, [0, -0.12, 0.545]));
  for (const side of [-1, 1]) {
    head.add(part(chunkyBox(0.025, 0.025, 0.36, 0.01), 0x3a2a3a, [side * 0.19, -0.12, 0.36]));
    head.add(part(disc(0.05, 0.02, 8), 0xff8fb8, [side * 0.15, -0.04, 0.545]));
  }

  // Turret eyes that roll on their own, like a real chameleon's: a cone of skin
  // with the eye at its tip.
  const eyePivots = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.28, 0.1, 0.2);
    const turret = mesh(new THREE.CylinderGeometry(0.12, 0.17, 0.18, 8).rotateZ(-side * Math.PI / 2), skin, [side * 0.04, 0, 0]);
    pivot.add(turret);
    const eye = new THREE.Group();
    eye.position.set(side * 0.14, 0, 0);
    eye.rotation.y = side * Math.PI / 2;
    eye.add(part(disc(0.105, 0.03, 10), 0xf4f1e8));
    eye.add(part(disc(0.065, 0.03, 8), 0x383c4a, [0, 0, 0.02]));
    pivot.add(eye);
    head.add(pivot);
    eyePivots.push({ pivot, side, phase: side > 0 ? 0 : 2.1 });
  }

  // The tongue shoots out now and then.
  const tongue = new THREE.Group();
  tongue.position.set(0, -0.12, 0.5);
  tongue.add(part(chunkyBox(0.06, 0.04, 0.5, 0.015), 0xff5f8f, [0, 0, 0.25]));
  tongue.add(part(chunkyBox(0.12, 0.1, 0.1, 0.03), 0xff5f8f, [0, 0, 0.5]));
  tongue.scale.set(1, 1, 0.001);
  tongue.visible = false;
  head.add(tongue);

  for (const { pivot } of eyePivots) bakeStatic(pivot);
  bakeStatic(tongue);
  bakeStatic(head, [...eyePivots.map((e) => e.pivot), tongue]);
  bakeStatic(body, [head]);

  const hue = new THREE.Color();
  let nextTongue = 4;
  return {
    object: group,
    update(dt, time) {
      // Once around the rainbow in about half a minute.
      const h = (time * 0.035) % 1;
      skin.color.setHSL(h, 0.7, 0.5);
      light.color.copy(hue.setHSL(h, 0.75, 0.75));
      dark.color.copy(hue.setHSL((h + 0.04) % 1, 0.7, 0.34));

      body.rotation.x = Math.sin(time * 0.8) * 0.03;
      body.scale.y = 1 + Math.sin(time * 1.8) * 0.02;
      // The body is turned sideways to show the curly tail; the head looks at the children.
      head.rotation.y = -0.75 + Math.sin(time * 0.5) * 0.2;
      for (const { pivot, side, phase } of eyePivots) {
        pivot.rotation.y = -side * 0.8 + Math.sin(time * 0.9 + phase) * 0.45;
        pivot.rotation.x = Math.sin(time * 1.3 + phase * 1.7) * 0.35;
      }

      if (time > nextTongue + 0.7) nextTongue = time + 5 + Math.random() * 4;
      const flick = time - nextTongue;
      const out = flick > 0 && flick < 0.7 ? Math.sin((flick / 0.7) * Math.PI) : 0;
      tongue.visible = out > 0.01;
      tongue.scale.z = Math.max(0.001, out);
    },
  };
}
