// Avatars and grown-up animals. Most of them are CC0 glTF models (see
// docs/ASSETS.md); the primitive models in this file are their placeholders
// until the glTF model has loaded. The owl, the octopus, the chameleon, the
// rooster, the frog, the elephant and the parrot have no matching CC0 model at
// hand, so they are built here in the same chunky, cute style.
// All models face +z.
//
// A model is returned as a controller: { object, update(dt, time), play?(clip) }.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createModelSlot } from './assets.js';
import { bakeStatic } from './merge.js';

const materials = new Map();
function material(color) {
  if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85 }));
  return materials.get(color);
}

function part(geometry, color, [x, y, z] = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, material(color));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function roundedBox(width, height, depth, radius = 0.08) {
  return new RoundedBoxGeometry(width, height, depth, 2, Math.min(radius, width / 2, height / 2, depth / 2));
}

function eyes(group, { y, z, spread, size = 0.06 }) {
  for (const side of [-1, 1]) {
    group.add(part(new THREE.SphereGeometry(size, 8, 6), 0x1d1d1d, [side * spread, y, z]));
  }
}

// Big cartoon eye: white, a dark pupil and a small highlight.
function cartoonEye(size) {
  const eye = new THREE.Group();
  eye.add(part(new THREE.SphereGeometry(size, 12, 10), 0xffffff));
  eye.add(part(new THREE.SphereGeometry(size * 0.6, 10, 8), 0x1d1d1d, [0, -size * 0.05, size * 0.55]));
  eye.add(part(new THREE.SphereGeometry(size * 0.2, 6, 4), 0xffffff, [size * 0.2, size * 0.2, size * 1.05]));
  return eye;
}

function scaled(object, factor) {
  object.scale.setScalar(factor);
  return object;
}

// --- Placeholders -----------------------------------------------------------

// Four-legged animal (fox, cat) with a configurable look.
function quadruped({ body, belly, tailTip, snout, earHeight, tailUp }) {
  const group = new THREE.Group();

  const torso = part(new THREE.CapsuleGeometry(0.3, 0.5, 4, 8), body, [0, 0.55, 0]);
  torso.rotation.x = Math.PI / 2;
  group.add(torso);
  group.add(part(new THREE.SphereGeometry(0.22, 10, 8), belly, [0, 0.48, 0.25]));

  for (const [x, z] of [[-0.18, 0.3], [0.18, 0.3], [-0.18, -0.3], [0.18, -0.3]]) {
    group.add(part(new THREE.CylinderGeometry(0.07, 0.07, 0.4, 6), body, [x, 0.2, z]));
  }

  group.add(part(new THREE.SphereGeometry(0.3, 10, 8), body, [0, 0.95, 0.5]));
  const nose = part(new THREE.ConeGeometry(0.13, snout, 8), belly, [0, 0.9, 0.78 + snout / 2 - 0.1]);
  nose.rotation.x = Math.PI / 2;
  group.add(nose);
  group.add(part(new THREE.SphereGeometry(0.04, 6, 4), 0x1d1d1d, [0, 0.9, 0.68 + snout]));
  eyes(group, { y: 1.02, z: 0.76, spread: 0.12 });

  for (const side of [-1, 1]) {
    const ear = part(new THREE.ConeGeometry(0.1, earHeight, 4), body, [side * 0.16, 1.22, 0.45]);
    ear.rotation.z = -side * 0.25;
    group.add(ear);
  }

  const tail = part(new THREE.CapsuleGeometry(0.1, 0.5, 4, 8), body, [0, 0.75, -0.6]);
  tail.rotation.x = tailUp;
  group.add(tail);
  group.add(part(new THREE.SphereGeometry(0.11, 8, 6), tailTip, [0, 0.75 + Math.cos(tailUp) * 0.35, -0.6 - Math.sin(tailUp) * 0.35]));

  return group;
}

function placeholderFox() {
  return quadruped({ body: 0xe8742a, belly: 0xf7efe3, tailTip: 0xf7efe3, snout: 0.3, earHeight: 0.28, tailUp: 1.1 });
}

function placeholderCat() {
  return quadruped({ body: 0x8d8d99, belly: 0xe6e3ea, tailTip: 0x8d8d99, snout: 0.12, earHeight: 0.2, tailUp: 0.3 });
}

function placeholderBear() {
  return quadruped({ body: 0x8a5a3b, belly: 0xd9b48a, tailTip: 0x8a5a3b, snout: 0.15, earHeight: 0.12, tailUp: 0.2 });
}

function placeholderRabbit() {
  return quadruped({ body: 0xe3a27f, belly: 0xf7efe3, tailTip: 0xffffff, snout: 0.1, earHeight: 0.5, tailUp: 0.2 });
}

function placeholderChild({ shirt, hair, longHair }) {
  const group = new THREE.Group();
  const skin = 0xf3c9a5;

  for (const side of [-1, 1]) {
    group.add(part(new THREE.CylinderGeometry(0.09, 0.09, 0.45, 8), 0x34495e, [side * 0.11, 0.23, 0]));
    const arm = part(new THREE.CapsuleGeometry(0.07, 0.3, 4, 6), skin, [side * 0.3, 0.68, 0]);
    arm.rotation.z = side * 0.25;
    group.add(arm);
  }
  group.add(part(new THREE.CapsuleGeometry(0.22, 0.25, 4, 8), shirt, [0, 0.7, 0]));
  group.add(part(new THREE.SphereGeometry(0.27, 12, 10), skin, [0, 1.17, 0]));
  eyes(group, { y: 1.2, z: 0.24, spread: 0.09, size: 0.04 });

  group.add(part(new THREE.SphereGeometry(0.29, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), hair, [0, 1.2, -0.02]));
  if (longHair) {
    for (const side of [-1, 1]) {
      group.add(part(new THREE.SphereGeometry(0.11, 8, 6), hair, [side * 0.3, 1.05, -0.08]));
    }
  }
  return group;
}

// --- Procedural animals: owl and octopus -------------------------------------

function createOwl() {
  const group = new THREE.Group();
  const brown = 0x9a6644;
  const dark = 0x6e4630;
  const cream = 0xf2dfc0;
  const orange = 0xf2a23a;

  const body = part(roundedBox(0.95, 0.95, 0.8, 0.22), brown, [0, 0.6, 0]);
  group.add(body);
  group.add(part(roundedBox(0.66, 0.62, 0.1, 0.05), cream, [0, 0.55, 0.38]));
  // Belly feathers: small darker chevrons.
  for (const [x, y] of [[-0.15, 0.68], [0.15, 0.68], [0, 0.52], [-0.15, 0.38], [0.15, 0.38]]) {
    const feather = part(new THREE.ConeGeometry(0.05, 0.08, 3), 0xd7b98e, [x, y, 0.44]);
    feather.rotation.x = Math.PI;
    group.add(feather);
  }

  const wings = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.47, 0.85, 0);
    const wing = part(roundedBox(0.14, 0.62, 0.6, 0.06), dark, [side * 0.04, -0.28, 0]);
    pivot.add(wing);
    group.add(pivot);
    wings.push({ pivot, side });
    group.add(part(roundedBox(0.12, 0.06, 0.2, 0.03), orange, [side * 0.2, 0.1, 0.18]));
  }

  // The head sits on a pivot, so it can turn and tilt.
  const head = new THREE.Group();
  head.position.set(0, 1.07, 0);
  group.add(head);
  head.add(part(roundedBox(1.05, 0.72, 0.85, 0.24), brown, [0, 0.3, 0]));
  head.add(part(roundedBox(0.86, 0.5, 0.08, 0.04), cream, [0, 0.28, 0.41]));
  const lids = [];
  for (const side of [-1, 1]) {
    const eye = cartoonEye(0.16);
    eye.position.set(side * 0.21, 0.32, 0.45);
    head.add(eye);
    // Eyelid: invisible (scaled to 0) until the owl blinks.
    const lid = part(new THREE.SphereGeometry(0.172, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), brown, [side * 0.21, 0.32, 0.45]);
    lid.rotation.x = 0.2;
    lid.scale.y = 0.01;
    head.add(lid);
    lids.push(lid);
    const tuft = part(roundedBox(0.14, 0.3, 0.14, 0.05), dark, [side * 0.4, 0.68, 0]);
    tuft.rotation.z = -side * 0.45;
    head.add(tuft);
  }
  const beak = part(new THREE.ConeGeometry(0.08, 0.2, 4), orange, [0, 0.14, 0.5]);
  beak.rotation.x = Math.PI * 0.62;
  head.add(beak);

  bakeStatic(head, lids);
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
      const closed = sinceBlink > 0 && sinceBlink < 0.15;
      for (const lid of lids) lid.scale.y = closed ? 1 : 0.01;

      // Now and then look somewhere else.
      if (time > nextLook) {
        nextLook = time + 2 + Math.random() * 3;
        lookTarget = (Math.random() - 0.5) * 1.4;
      }
      head.rotation.y += (lookTarget - head.rotation.y) * Math.min(1, dt * 3);
      head.rotation.z = Math.sin(time * 0.9) * 0.06;

      for (const { pivot, side } of wings) pivot.rotation.z = side * (0.05 + Math.max(0, Math.sin(time * 1.3)) * 0.05);
    },
  };
}

function createOctopus() {
  const group = new THREE.Group();
  const purple = 0xb06ad9;
  const light = 0xd8a8f0;

  const body = new THREE.Group();
  group.add(body);
  const head = part(new THREE.SphereGeometry(0.62, 16, 12), purple, [0, 1.05, 0]);
  head.scale.set(1, 1.08, 0.95);
  body.add(head);
  for (const [x, y, z, r] of [[-0.32, 1.45, 0.3, 0.08], [0.25, 1.55, 0.35, 0.06], [0.4, 1.25, 0.38, 0.07], [0.05, 1.65, 0.2, 0.05]]) {
    body.add(part(new THREE.SphereGeometry(r, 8, 6), light, [x, y, z]));
  }
  for (const side of [-1, 1]) {
    const eye = cartoonEye(0.17);
    eye.position.set(side * 0.22, 1.02, 0.5);
    body.add(eye);
    const cheek = part(new THREE.SphereGeometry(0.08, 8, 6), 0xf47fb0, [side * 0.42, 0.82, 0.42]);
    cheek.scale.z = 0.4;
    body.add(cheek);
  }
  // A small smile.
  const smile = part(new THREE.TorusGeometry(0.1, 0.022, 6, 12, Math.PI), 0x5b2a6e, [0, 0.8, 0.58]);
  smile.rotation.z = Math.PI;
  body.add(smile);

  // Eight tentacles: kids like to count them. Each has three segments that wave.
  const tentacles = [];
  const segmentGeometries = [0.13, 0.1, 0.075].map((r) => new THREE.CapsuleGeometry(r, 0.22, 3, 8));
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const root = new THREE.Group();
    root.position.set(Math.sin(angle) * 0.4, 0.6, Math.cos(angle) * 0.4);
    root.rotation.y = angle;
    body.add(root);
    const segments = [];
    let parent = root;
    for (const geometry of segmentGeometries) {
      const joint = new THREE.Group();
      if (parent !== root) joint.position.y = -0.27;
      const segment = new THREE.Mesh(geometry, material(purple));
      segment.castShadow = true;
      segment.position.y = -0.13;
      joint.add(segment);
      parent.add(joint);
      segments.push(joint);
      parent = joint;
    }
    tentacles.push({ segments, phase: i * 0.8 });
  }

  bakeStatic(body, [head, ...tentacles.map((t) => t.segments[0].parent)]);

  return {
    object: group,
    update(dt, time) {
      body.position.y = Math.sin(time * 1.6) * 0.06;
      head.scale.y = 1.08 + Math.sin(time * 1.6 + 1) * 0.03;
      for (const { segments, phase } of tentacles) {
        segments.forEach((joint, index) => {
          // Curl outwards, more at the tip, and wave gently.
          joint.rotation.x = 0.55 + index * 0.25 + Math.sin(time * 2 + phase + index * 0.7) * 0.25;
        });
      }
    },
  };
}

// --- Procedural animals: chameleon and rooster --------------------------------

// The chameleon slowly runs through all the colours of the rainbow: its body
// materials change colour every frame, so they are kept out of the colour merge.
function animatedMaterial() {
  const result = new THREE.MeshStandardMaterial({ color: 0x4caf50, flatShading: true, roughness: 0.8 });
  result.userData.animatedColor = true;
  return result;
}

function createChameleon() {
  const group = new THREE.Group();
  const skin = animatedMaterial();
  const light = animatedMaterial();
  const dark = animatedMaterial();
  const colored = (geometry, mat, [x, y, z] = [0, 0, 0]) => {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // The whole animal sways gently on its branch. It sits a bit sideways, so
  // the children see its curly tail.
  const body = new THREE.Group();
  body.rotation.y = 0.95;
  group.add(body);
  body.add(colored(roundedBox(0.52, 0.5, 0.86, 0.2), skin, [0, 0.47, 0]));
  body.add(colored(roundedBox(0.4, 0.14, 0.7, 0.06), light, [0, 0.24, 0.02]));
  // A row of soft spikes along the back.
  for (let i = 0; i < 5; i++) {
    const spike = colored(new THREE.ConeGeometry(0.06, 0.13, 4), dark, [0, 0.75, 0.3 - i * 0.16]);
    spike.rotation.x = -0.25;
    body.add(spike);
  }
  // Stripes on the sides.
  for (const side of [-1, 1]) {
    for (const z of [-0.18, 0.08]) body.add(colored(roundedBox(0.04, 0.3, 0.08, 0.02), dark, [side * 0.26, 0.5, z]));
  }

  // Four little legs that hold on to the branch.
  for (const [x, z] of [[-0.2, 0.26], [0.2, 0.26], [-0.2, -0.26], [0.2, -0.26]]) {
    body.add(colored(roundedBox(0.13, 0.26, 0.13, 0.05), skin, [x, 0.13, z]));
    body.add(colored(roundedBox(0.17, 0.07, 0.16, 0.03), dark, [x, 0.03, z + 0.02]));
  }

  // The curly tail.
  const tail = colored(new THREE.TorusGeometry(0.21, 0.085, 6, 16, Math.PI * 1.55), skin, [0, 0.36, -0.6]);
  tail.rotation.set(0, Math.PI / 2, Math.PI * 0.05);
  body.add(tail);
  const curl = colored(new THREE.TorusGeometry(0.09, 0.05, 5, 12, Math.PI * 1.6), dark, [0, 0.3, -0.62]);
  curl.rotation.set(0, Math.PI / 2, Math.PI * 0.8);
  body.add(curl);

  // Head with a helmet-like crest, a smile and pink cheeks.
  const head = new THREE.Group();
  head.position.set(0, 0.52, 0.46);
  body.add(head);
  head.add(colored(roundedBox(0.5, 0.46, 0.5, 0.18), skin, [0, 0.02, 0.12]));
  // A short, rounded snout.
  head.add(colored(roundedBox(0.32, 0.24, 0.14, 0.09), skin, [0, -0.06, 0.38]));
  const crest = colored(new THREE.ConeGeometry(0.17, 0.34, 4), dark, [0, 0.27, -0.04]);
  crest.rotation.x = -0.55;
  head.add(crest);
  const smile = part(new THREE.TorusGeometry(0.06, 0.014, 5, 10, Math.PI), 0x3a2a3a, [0, -0.08, 0.452]);
  smile.rotation.z = Math.PI;
  head.add(smile);
  for (const side of [-1, 1]) {
    const cheek = part(new THREE.SphereGeometry(0.05, 8, 6), 0xff8fb8, [side * 0.2, -0.08, 0.37]);
    cheek.scale.z = 0.4;
    head.add(cheek);
  }

  // Turret eyes that roll on their own, like a real chameleon's.
  const eyePivots = [];
  for (const side of [-1, 1]) {
    const turret = colored(new THREE.SphereGeometry(0.14, 10, 8), skin, [side * 0.24, 0.1, 0.17]);
    head.add(turret);
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.24, 0.1, 0.17);
    const eye = cartoonEye(0.085);
    eye.position.set(side * 0.04, 0, 0.09);
    pivot.add(eye);
    head.add(pivot);
    eyePivots.push({ pivot, side, phase: side > 0 ? 0 : 2.1 });
  }

  // The tongue shoots out now and then.
  const tongue = new THREE.Group();
  tongue.position.set(0, -0.11, 0.42);
  const tongueRod = part(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), 0xff5f8f, [0, 0, 0.25]);
  tongueRod.rotation.x = Math.PI / 2;
  tongue.add(tongueRod);
  tongue.add(part(new THREE.SphereGeometry(0.06, 8, 6), 0xff5f8f, [0, 0, 0.5]));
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
        pivot.rotation.y = side * 0.35 + Math.sin(time * 0.9 + phase) * 0.5;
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

function createRooster() {
  const group = new THREE.Group();
  const white = 0xfbf6ea;
  const cream = 0xeadcc2;
  const gold = 0xf2a43a;
  const red = 0xe2362b;
  const yellow = 0xf7c531;

  const legs = new THREE.Group();
  group.add(legs);
  for (const side of [-1, 1]) {
    legs.add(part(new THREE.CylinderGeometry(0.045, 0.045, 0.34, 6), yellow, [side * 0.15, 0.2, 0]));
    for (const angle of [-0.5, 0, 0.5]) {
      const toe = part(roundedBox(0.06, 0.04, 0.18, 0.02), yellow, [side * 0.15 + Math.sin(angle) * 0.06, 0.02, 0.06 + Math.cos(angle) * 0.03]);
      toe.rotation.y = angle;
      legs.add(toe);
    }
  }

  // Everything above the legs: it puffs up when the rooster crows.
  const body = new THREE.Group();
  body.position.y = 0.34;
  group.add(body);
  body.add(part(roundedBox(0.72, 0.62, 0.86, 0.24), white, [0, 0.32, -0.02]));
  const breast = part(roundedBox(0.56, 0.46, 0.2, 0.1), white, [0, 0.3, 0.34]);
  body.add(breast);

  // A proud tail of bright feathers.
  const feathers = [
    [0x1f7a63, -0.55, 0.0, 0.62],
    [0x2b55a8, -0.35, -0.25, 0.56],
    [0x2b55a8, -0.35, 0.25, 0.56],
    [0xe36a2a, -0.15, -0.45, 0.46],
    [0xe36a2a, -0.15, 0.45, 0.46],
    [0x1f7a63, 0.05, -0.62, 0.4],
    [0x1f7a63, 0.05, 0.62, 0.4],
  ];
  for (const [color, tilt, spread, length] of feathers) {
    const pivot = new THREE.Group();
    pivot.position.set(0, 0.45, -0.38);
    pivot.rotation.set(tilt, 0, spread);
    pivot.add(part(roundedBox(0.12, length, 0.16, 0.06), color, [0, length / 2, 0]));
    body.add(pivot);
  }

  const wings = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.37, 0.5, -0.02);
    const wing = part(roundedBox(0.1, 0.4, 0.58, 0.05), cream, [side * 0.03, -0.17, 0]);
    pivot.add(wing);
    body.add(pivot);
    wings.push({ pivot, side });
  }

  // Neck and head.
  const head = new THREE.Group();
  head.position.set(0, 0.6, 0.28);
  body.add(head);
  head.add(part(roundedBox(0.34, 0.32, 0.3, 0.12), 0xf6c75a, [0, 0.12, 0]));
  head.add(part(roundedBox(0.44, 0.42, 0.42, 0.16), white, [0, 0.42, 0.06]));
  for (const [z, height] of [[-0.12, 0.17], [0.0, 0.24], [0.12, 0.2]]) {
    head.add(part(roundedBox(0.1, height, 0.13, 0.05), red, [0, 0.6 + height / 2 - 0.03, z]));
  }
  for (const side of [-1, 1]) {
    const eye = cartoonEye(0.075);
    eye.position.set(side * 0.13, 0.48, 0.25);
    head.add(eye);
  }
  const beak = part(new THREE.ConeGeometry(0.075, 0.18, 4), 0xf59a23, [0, 0.4, 0.34]);
  beak.rotation.x = Math.PI / 2;
  head.add(beak);
  const jaw = new THREE.Group();
  jaw.position.set(0, 0.36, 0.27);
  const lowerBeak = part(new THREE.ConeGeometry(0.055, 0.13, 4), 0xe0861a, [0, 0, 0.07]);
  lowerBeak.rotation.x = Math.PI / 2;
  jaw.add(lowerBeak);
  head.add(jaw);
  head.add(part(roundedBox(0.09, 0.15, 0.08, 0.04), red, [0, 0.27, 0.28]));

  bakeStatic(head, [jaw]);
  bakeStatic(body, [breast, head, ...wings.map((w) => w.pivot)]);
  bakeStatic(group, [body]);

  let nextCrow = 2.5;
  return {
    object: group,
    update(dt, time) {
      if (time > nextCrow + 2) nextCrow = time + 6 + Math.random() * 5;
      const since = time - nextCrow;
      const puff = since > 0 && since < 2 ? Math.sin((since / 2) * Math.PI) : 0;
      const crowing = since > 0.5 && since < 1.6;

      body.scale.setScalar(1 + puff * 0.07);
      body.position.y = 0.34 + puff * 0.08;
      breast.scale.set(1 + puff * 0.25, 1 + puff * 0.2, 1 + puff * 0.8);
      // Head up and beak open while crowing, otherwise a little bob and a look around.
      head.rotation.x = -puff * 0.4 + (1 - puff) * Math.max(0, Math.sin(time * 1.7)) * 0.12;
      head.rotation.y = (1 - puff) * Math.sin(time * 0.6) * 0.35;
      jaw.rotation.x = crowing ? 0.45 + Math.sin(time * 30) * 0.08 : 0;
      for (const { pivot, side } of wings) {
        pivot.rotation.z = side * puff * (0.7 + Math.sin(time * 18) * 0.3);
      }
    },
  };
}

// A scarlet macaw on a wooden perch. Kenney's Cube Pets has a parrot too; until its
// file is added (docs/ASSETS.md), it is built here like the owl and the rooster.
// It bobs its head, and now and then it chatters with its beak and flaps its wings.
function createParrot() {
  const group = new THREE.Group();
  const red = 0xe2362b;
  const darkRed = 0xb8231c;
  const yellow = 0xf7c531;
  const blue = 0x2f7fd8;
  const green = 0x3fae5a;
  const wood = 0x8a5a33;

  // The perch: a post on a little foot and a bar, the parrot's toes round the bar.
  // The foot reaches a bit below 0: the stand's step is lower than where the animal stands.
  const perchY = 0.4;
  const foot = -0.13;
  group.add(part(new THREE.CylinderGeometry(0.2, 0.24, 0.06, 10), wood, [0, foot + 0.03, -0.05]));
  group.add(part(new THREE.CylinderGeometry(0.035, 0.035, perchY - foot, 6), wood, [0, (perchY + foot) / 2, -0.05]));
  const bar = part(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 6), wood, [0, perchY, 0]);
  bar.rotation.z = Math.PI / 2;
  group.add(bar);
  for (const side of [-1, 1]) {
    group.add(part(new THREE.SphereGeometry(0.05, 6, 4), wood, [side * 0.4, perchY, 0]));
    for (const z of [-0.05, 0.05]) {
      group.add(part(roundedBox(0.05, 0.06, 0.08, 0.02), 0x5a5a5a, [side * 0.1, perchY + 0.04, z]));
    }
  }

  // Body: red, a little upright, with the tail hanging down behind the perch.
  const body = new THREE.Group();
  body.position.y = perchY + 0.05;
  group.add(body);
  const torso = part(roundedBox(0.5, 0.62, 0.46, 0.2), red, [0, 0.32, 0]);
  torso.rotation.x = -0.15;
  body.add(torso);
  body.add(part(roundedBox(0.36, 0.4, 0.08, 0.08), darkRed, [0, 0.26, 0.22]));
  for (const [color, x, length, tilt] of [[blue, -0.07, 0.7, 0.25], [red, 0.07, 0.75, 0.25], [yellow, 0, 0.6, 0.18]]) {
    const feather = part(roundedBox(0.1, length, 0.05, 0.025), color, [x, -length / 2 + 0.12, -0.2 - Math.sin(tilt) * length * 0.5]);
    feather.rotation.x = tilt;
    body.add(feather);
  }

  // Wings: red at the shoulder, a yellow band and blue flight feathers.
  const wings = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.26, 0.52, -0.02);
    pivot.add(part(roundedBox(0.08, 0.22, 0.36, 0.04), red, [side * 0.02, -0.1, 0.02]));
    pivot.add(part(roundedBox(0.08, 0.12, 0.34, 0.04), yellow, [side * 0.025, -0.25, 0]));
    pivot.add(part(roundedBox(0.07, 0.24, 0.3, 0.035), blue, [side * 0.02, -0.4, -0.05]));
    pivot.add(part(roundedBox(0.06, 0.1, 0.12, 0.03), green, [side * 0.02, -0.31, 0.16]));
    body.add(pivot);
    wings.push({ pivot, side });
  }

  // Head with white cheeks, big eyes and a curved beak that can open.
  const head = new THREE.Group();
  head.position.set(0, 0.68, 0.04);
  body.add(head);
  head.add(part(roundedBox(0.46, 0.42, 0.42, 0.18), red, [0, 0.16, 0]));
  for (const side of [-1, 1]) {
    head.add(part(roundedBox(0.06, 0.2, 0.22, 0.05), 0xfaf5ec, [side * 0.21, 0.12, 0.08]));
    const eye = cartoonEye(0.075);
    eye.position.set(side * 0.13, 0.22, 0.19);
    eye.rotation.y = side * 0.35;
    head.add(eye);
  }
  const upperBeak = new THREE.Group();
  upperBeak.position.set(0, 0.13, 0.2);
  const hook = part(roundedBox(0.16, 0.16, 0.16, 0.06), 0xf2ead8, [0, 0, 0.04]);
  upperBeak.add(hook);
  const tip = part(new THREE.ConeGeometry(0.06, 0.14, 4), 0x2a2a2a, [0, -0.09, 0.1]);
  tip.rotation.x = Math.PI;
  upperBeak.add(tip);
  head.add(upperBeak);
  const jaw = new THREE.Group();
  jaw.position.set(0, 0.04, 0.18);
  jaw.add(part(roundedBox(0.12, 0.07, 0.12, 0.03), 0x2a2a2a, [0, -0.02, 0.04]));
  head.add(jaw);

  bakeStatic(head, [jaw]);
  bakeStatic(body, [head, ...wings.map((w) => w.pivot)]);
  bakeStatic(group, [body]);

  let nextChatter = 2;
  let nextFlap = 5;
  return {
    object: group,
    update(dt, time) {
      // Chatter now and then: quick beak and head bobs, as if saying "Hallo! Hallo!".
      if (time > nextChatter + 1.4) nextChatter = time + 3 + Math.random() * 4;
      const chattering = time > nextChatter && time < nextChatter + 1.4;
      jaw.rotation.x = chattering ? 0.3 + Math.sin(time * 26) * 0.25 : 0;
      head.position.y = 0.68 + (chattering ? Math.abs(Math.sin(time * 13)) * 0.04 : 0);
      // Otherwise a slow head-bob and a curious tilt.
      head.rotation.z = Math.sin(time * 1.1) * 0.18;
      head.rotation.y = Math.sin(time * 0.5) * 0.4;
      body.rotation.z = Math.sin(time * 1.1 + 1) * 0.04;

      // A short flap with both wings every few seconds.
      if (time > nextFlap + 0.8) nextFlap = time + 6 + Math.random() * 5;
      const flap = time > nextFlap && time < nextFlap + 0.8 ? Math.abs(Math.sin((time - nextFlap) * Math.PI * 2.5)) : 0;
      for (const { pivot, side } of wings) pivot.rotation.z = side * (0.05 + flap * 1.1);
    },
  };
}

// The elephant of the memory stand: big ears that flap, and a trunk of four segments
// that sways and now and then curls up to trumpet.
function createElephant() {
  const group = new THREE.Group();
  const grey = 0x9aa5b4;
  const dark = 0x7f8a9c;
  const pink = 0xf4a6b8;
  const cream = 0xfff4e0;

  for (const [x, z] of [[-0.24, 0.26], [0.24, 0.26], [-0.24, -0.26], [0.24, -0.26]]) {
    group.add(part(new THREE.CylinderGeometry(0.14, 0.15, 0.55, 8), grey, [x, 0.275, z]));
    for (const dx of [-0.06, 0, 0.06]) group.add(part(new THREE.SphereGeometry(0.035, 6, 4), cream, [x + dx, 0.05, z + 0.13]));
  }

  // Everything above the legs: it rises a little when the elephant trumpets.
  const body = new THREE.Group();
  group.add(body);
  body.add(part(roundedBox(0.82, 0.72, 1.0, 0.28), grey, [0, 0.86, -0.02]));
  const tail = part(new THREE.CylinderGeometry(0.025, 0.025, 0.32, 5), dark, [0, 0.78, -0.56]);
  tail.rotation.x = 0.35;
  body.add(tail);
  body.add(part(new THREE.SphereGeometry(0.05, 6, 4), dark, [0, 0.63, -0.62]));

  const head = new THREE.Group();
  head.position.set(0, 1.32, 0.42);
  body.add(head);
  head.add(part(roundedBox(0.68, 0.6, 0.56, 0.24), grey, [0, 0, 0]));
  for (const side of [-1, 1]) {
    const eye = cartoonEye(0.085);
    eye.position.set(side * 0.16, 0.08, 0.27);
    head.add(eye);
    const cheek = part(new THREE.SphereGeometry(0.06, 8, 6), pink, [side * 0.25, -0.08, 0.25]);
    cheek.scale.z = 0.4;
    head.add(cheek);
    const tusk = part(new THREE.ConeGeometry(0.035, 0.18, 6), cream, [side * 0.13, -0.2, 0.32]);
    tusk.rotation.x = Math.PI * 0.35;
    head.add(tusk);
  }

  // Ears on pivots at the sides of the head, so they can flap.
  const ears = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.3, 0.04, -0.04);
    const ear = part(new THREE.SphereGeometry(0.3, 12, 8), grey, [side * 0.26, -0.03, 0]);
    ear.scale.set(1, 1.12, 0.14);
    pivot.add(ear);
    const inner = part(new THREE.SphereGeometry(0.22, 12, 8), pink, [side * 0.27, -0.05, 0.025]);
    inner.scale.set(1, 1.1, 0.1);
    pivot.add(inner);
    head.add(pivot);
    ears.push({ pivot, side });
  }

  // The trunk hangs from the front of the head; each joint carries the next one.
  const trunk = [];
  let parent = new THREE.Group();
  parent.position.set(0, -0.08, 0.3);
  head.add(parent);
  [0.11, 0.095, 0.08, 0.066].forEach((radius, i) => {
    const joint = new THREE.Group();
    if (i > 0) joint.position.y = -0.15;
    joint.add(part(new THREE.CylinderGeometry(radius * 0.88, radius, 0.17, 8), grey, [0, -0.075, 0]));
    parent.add(joint);
    trunk.push(joint);
    parent = joint;
  });
  parent.add(part(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 8), dark, [0, -0.16, 0]));

  bakeStatic(head, [...ears.map((ear) => ear.pivot), trunk[0].parent]);
  bakeStatic(body, [head]);

  let nextTrumpet = 3;
  return {
    object: group,
    update(dt, time) {
      if (time > nextTrumpet + 2.4) nextTrumpet = time + 6 + Math.random() * 5;
      const since = time - nextTrumpet;
      const lift = since > 0 && since < 2.4 ? Math.sin((since / 2.4) * Math.PI) : 0;

      body.position.y = Math.sin(time * 1.8) * 0.012 + lift * 0.05;
      head.rotation.x = -lift * 0.25 + Math.sin(time * 0.9) * 0.04;
      head.rotation.y = (1 - lift) * Math.sin(time * 0.5) * 0.25;
      for (const { pivot, side } of ears) {
        pivot.rotation.y = side * (0.25 + Math.sin(time * 2.2) * 0.18 + lift * 0.35);
      }
      // Hanging, the trunk curls a little forward and sways; trumpeting, it curls up high.
      trunk.forEach((joint, i) => {
        joint.rotation.x = -0.16 - i * 0.05 - lift * 0.7;
        joint.rotation.z = (1 - lift) * Math.sin(time * 1.4 - i * 0.6) * 0.12;
      });
    },
  };
}

// The frog sits on a stump with a lily pad, so it looks over the counter. Now and
// then it croaks: its throat puffs up twice and it gives a little bob.
function createFrog() {
  const group = new THREE.Group();
  const green = 0x4fae45;
  const dark = 0x3a8a3a;
  const belly = 0xdff2b0;
  const pad = 0x5cbf4a;

  // The seat: a stump with a lily pad on top (the notch faces the back).
  group.add(part(new THREE.CylinderGeometry(0.36, 0.42, 0.32, 10), 0x8a5a33, [0, 0.16, 0]));
  const lily = part(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 16, 1, false, Math.PI * 0.12, Math.PI * 1.76), pad, [0, 0.34, 0]);
  group.add(lily);

  // Everything above the seat: it bobs when the frog croaks.
  const body = new THREE.Group();
  body.position.y = 0.36;
  group.add(body);

  // Folded back legs on both sides, with big flat feet pointing forward.
  for (const side of [-1, 1]) {
    const haunch = part(new THREE.SphereGeometry(0.2, 10, 8), dark, [side * 0.3, 0.16, -0.06]);
    haunch.scale.set(0.8, 0.85, 1.25);
    body.add(haunch);
    const foot = part(roundedBox(0.16, 0.05, 0.3, 0.025), dark, [side * 0.36, 0.03, 0.16]);
    foot.rotation.y = side * 0.25;
    body.add(foot);
    // Front arms with little round toes.
    body.add(part(new THREE.CylinderGeometry(0.05, 0.06, 0.3, 6), green, [side * 0.18, 0.15, 0.22]));
    for (const toe of [-1, 0, 1]) body.add(part(new THREE.SphereGeometry(0.035, 6, 4), dark, [side * 0.18 + toe * 0.045, 0.02, 0.3]));
  }
  const torso = part(new THREE.SphereGeometry(0.4, 14, 10), green, [0, 0.38, 0]);
  torso.scale.set(1.05, 0.95, 0.9);
  body.add(torso);
  const tummy = part(new THREE.SphereGeometry(0.3, 12, 8), belly, [0, 0.33, 0.13]);
  tummy.scale.set(0.95, 0.95, 0.8);
  body.add(tummy);

  // The head: wide, with the eyes on bumps on top.
  const head = new THREE.Group();
  head.position.set(0, 0.72, 0.04);
  body.add(head);
  head.add(part(roundedBox(0.8, 0.36, 0.58, 0.17), green, [0, 0.08, 0]));
  const lids = [];
  for (const side of [-1, 1]) {
    head.add(part(new THREE.SphereGeometry(0.15, 12, 8), green, [side * 0.22, 0.28, 0.06]));
    const eye = cartoonEye(0.11);
    eye.position.set(side * 0.22, 0.3, 0.14);
    head.add(eye);
    const lid = part(new THREE.SphereGeometry(0.118, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), green, [side * 0.22, 0.3, 0.14]);
    lid.rotation.x = 0.25;
    lid.scale.y = 0.01;
    head.add(lid);
    lids.push(lid);
    head.add(part(new THREE.SphereGeometry(0.05, 6, 4), 0xff8fa3, [side * 0.3, 0.02, 0.27]));
  }
  // A wide smile.
  const smile = part(new THREE.TorusGeometry(0.2, 0.018, 4, 16, Math.PI * 0.8), 0x2a3a2a, [0, 0.1, 0.29]);
  smile.rotation.z = Math.PI + Math.PI * 0.1;
  head.add(smile);
  // A red bow tie: the frog is the park's musician.
  body.add(part(new THREE.SphereGeometry(0.035, 6, 4), 0xd63a3a, [0, 0.5, 0.36]));
  for (const side of [-1, 1]) {
    const wing = part(new THREE.ConeGeometry(0.07, 0.13, 4), 0xe2362b, [side * 0.075, 0.5, 0.35]);
    wing.rotation.z = (side * Math.PI) / 2;
    body.add(wing);
  }

  // The throat sac, small until the frog croaks.
  const throat = part(new THREE.SphereGeometry(0.13, 12, 8), 0xf1f8cf, [0, 0.62, 0.26]);
  throat.scale.set(1, 0.6, 0.5);
  body.add(throat);

  bakeStatic(head, lids);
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
      throat.scale.set(1 + puff * 0.9, 0.6 + puff * 0.9, 0.5 + puff * 0.9);
      body.position.y = 0.36 + puff * 0.04;
      body.scale.y = 1 + Math.sin(time * 2.2) * 0.012;
      head.rotation.x = -puff * 0.12;
      head.rotation.y = (1 - puff) * Math.sin(time * 0.5) * 0.25;

      if (time > nextBlink) nextBlink = time + 2.5 + Math.random() * 3;
      const sinceBlink = nextBlink - time;
      const closed = sinceBlink > 0 && sinceBlink < 0.15;
      for (const lid of lids) lid.scale.y = closed ? 1 : 0.01;
    },
  };
}

// The bee is Kenney's Cube Pets bee; this chunky bee stands in until it has loaded.
function placeholderBee() {
  const group = new THREE.Group();
  group.add(part(roundedBox(0.8, 0.8, 0.8, 0.12), 0xf6b81c, [0, 0.6, 0]));
  for (const z of [-0.1, 0.18]) group.add(part(roundedBox(0.82, 0.82, 0.1, 0.1), 0x3a2a1a, [0, 0.6, z]));
  for (const side of [-1, 1]) {
    const wing = part(roundedBox(0.05, 0.4, 0.3, 0.05), 0xeaf6ff, [side * 0.25, 1.15, -0.05]);
    wing.name = side < 0 ? 'wing-right' : 'wing-left';
    wing.rotation.z = side * 0.9;
    group.add(wing);
  }
  eyes(group, { y: 0.7, z: 0.41, spread: 0.18, size: 0.07 });
  return group;
}

function createBee() {
  const hover = new THREE.Group();
  let wings = [];
  const findWings = (model) => {
    wings = [];
    model.traverse((object) => {
      if (object.name === 'wing-left') wings.push({ wing: object, side: 1 });
      if (object.name === 'wing-right') wings.push({ wing: object, side: -1 });
    });
  };
  const placeholder = placeholderBee();
  findWings(placeholder);
  const slot = createModelSlot(placeholder, 'pets/animal-bee.glb', { scale: 1, onReady: findWings });
  slot.play('idle');
  hover.add(slot.object);
  const group = new THREE.Group();
  group.add(hover);
  return {
    object: group,
    update(dt, time) {
      slot.update(dt);
      // Hover up and down, drift a little and buzz with the wings.
      hover.position.set(Math.sin(time * 0.7) * 0.12, Math.sin(time * 2.3) * 0.09, 0);
      hover.rotation.z = Math.sin(time * 0.7 + 0.8) * 0.08;
      hover.rotation.x = Math.sin(time * 2.3 + 1) * 0.05;
      for (const { wing, side } of wings) wing.rotation.set(0, 0, side * (0.95 + Math.sin(time * 48) * 0.45));
    },
  };
}

// --- glTF animals and avatars ------------------------------------------------

// The polar bear of Cube Pets becomes a brown bear by moving its texture
// coordinates to other colour fields of the shared colour atlas.
function paintBearBrown(gltf) {
  const atlasColumn = (u) => Math.floor(u * 16);
  gltf.scene.traverse((object) => {
    const uv = object.isMesh && object.geometry.attributes.uv;
    if (!uv) return;
    for (let i = 0; i < uv.count; i++) {
      const column = atlasColumn(uv.getX(i));
      if (column === 3) uv.setX(i, uv.getX(i) + 0.25); // white fur -> brown fur
      else if (column === 1) uv.setX(i, uv.getX(i) + 0.5); // grey snout -> light brown snout
    }
    uv.needsUpdate = true;
  });
}

const PET_MODELS = {
  fox: { path: 'pets/animal-fox.glb', placeholder: placeholderFox },
  cat: { path: 'pets/animal-cat.glb', placeholder: placeholderCat },
  bear: { path: 'pets/animal-polar.glb', placeholder: placeholderBear, prepare: paintBearBrown },
  rabbit: { path: 'pets/animal-bunny.glb', placeholder: placeholderRabbit },
};

// Animal children are smaller than the grown-ups at the stands.
const CHILD_SCALE = 0.62;
const GROWN_UP_SCALE = 1;

function pet(kind, scale) {
  const { path, placeholder, prepare } = PET_MODELS[kind];
  // At the same scale the placeholder is a bit smaller than the glTF pet.
  const slot = createModelSlot(scaled(placeholder(), scale * 1.1), path, { scale, prepare });
  return { object: slot.object, play: slot.play, update: (dt) => slot.update(dt) };
}

function human(path, look) {
  const slot = createModelSlot(placeholderChild(look), path, { scale: 2 });
  return { object: slot.object, play: slot.play, update: (dt) => slot.update(dt) };
}

const AVATAR_BUILDERS = {
  girl: () => human('characters/character-female-b.glb', { shirt: 0xe85d9a, hair: 0x7a4a24, longHair: true }),
  boy: () => human('characters/character-male-f.glb', { shirt: 0x3b82c4, hair: 0x3d2a1a, longHair: false }),
  cat: () => pet('cat', CHILD_SCALE),
  fox: () => pet('fox', CHILD_SCALE),
};

// Where a medal hangs on each avatar (in the avatar's own coordinates).
// The disc lies flat on the chest; `z` is the front of the body at that height, measured
// on the loaded models, so the medal touches the body instead of floating in front of it.
const MEDAL_SPOTS = {
// `ribbon` is how far above the disc the ribbon's ends reach (under the chin).
  girl: { position: [0, 0.53, 0.185], scale: 1.1, ribbon: 0.17 },
  boy: { position: [0, 0.56, 0.185], scale: 1.1, ribbon: 0.14 },
  cat: { position: [0, 0.27, 0.395], scale: 1, ribbon: 0.12 },
  fox: { position: [0, 0.27, 0.385], scale: 1, ribbon: 0.12 },
};

export const MEDAL_COLORS = {
  fox: 0xe8742a,
  owl: 0x8a5a3b,
  octopus: 0xb06ad9,
  bear: 0x4a2e1a,
  chameleon: 0x2fbf71,
  bee: 0xf6b81c,
  rooster: 0xe2362b,
  rabbit: 0xf48fb1,
};

export function createMedal(animal, avatarKind) {
  const medal = new THREE.Group();
  const spot = MEDAL_SPOTS[avatarKind];
  // The ribbon lies on the chest: a U from under the chin down to the disc.
  const ribbon = part(new THREE.TorusGeometry(0.12, 0.026, 6, 16, Math.PI), 0xd64545, [0, spot.ribbon, -0.004]);
  ribbon.rotation.z = Math.PI;
  ribbon.scale.y = (spot.ribbon - 0.08) / 0.12;
  const disc = part(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 16), 0xf5c518);
  disc.rotation.x = Math.PI / 2;
  const centre = part(new THREE.CylinderGeometry(0.055, 0.055, 0.035, 12), MEDAL_COLORS[animal] ?? 0xffffff, [0, 0, 0.003]);
  centre.rotation.x = Math.PI / 2;
  medal.add(ribbon, disc, centre);

  medal.position.set(...spot.position);
  medal.scale.setScalar(spot.scale);
  return medal;
}

// The avatar model: plays its idle or walk clip.
export function createAvatarModel(kind) {
  const build = AVATAR_BUILDERS[kind];
  if (!build) throw new Error(`Unknown avatar: ${kind}`);
  return build();
}

// A stand-in for an animal whose model is not built yet: a round body in its colour.
function placeholderCritter(color) {
  const group = new THREE.Group();
  group.add(part(new THREE.SphereGeometry(0.42, 12, 10), color, [0, 0.5, 0]));
  group.add(part(new THREE.SphereGeometry(0.3, 12, 10), color, [0, 1.05, 0.1]));
  eyes(group, { y: 1.12, z: 0.37, spread: 0.11 });
  return { object: group, update() {} };
}

const GROWN_UP_BUILDERS = {
  frog: createFrog,
  fox: () => pet('fox', GROWN_UP_SCALE),
  bear: () => pet('bear', GROWN_UP_SCALE * 1.15),
  rabbit: () => {
    // Now and then the rabbit does two little hops behind its counter.
    const rabbit = pet('rabbit', GROWN_UP_SCALE * 0.8);
    const holder = new THREE.Group();
    holder.add(rabbit.object);
    return {
      object: holder,
      update(dt, time) {
        rabbit.update(dt);
        const since = time % 5;
        rabbit.object.position.y = since < 1 ? Math.abs(Math.sin(since * Math.PI * 2)) * 0.22 : 0;
      },
    };
  },
  owl: () => {
    const owl = createOwl();
    owl.object.scale.setScalar(1.1);
    return owl;
  },
  octopus: () => {
    const octopus = createOctopus();
    octopus.object.scale.setScalar(1);
    return octopus;
  },
  chameleon: () => {
    const chameleon = createChameleon();
    chameleon.object.scale.setScalar(1.25);
    return chameleon;
  },
  bee: () => {
    const bee = createBee();
    bee.object.scale.setScalar(0.8);
    return bee;
  },
  rooster: () => {
    const rooster = createRooster();
    rooster.object.scale.setScalar(0.95);
    return rooster;
  },
  elephant: () => {
    const elephant = createElephant();
    elephant.object.scale.setScalar(1.05);
    return elephant;
  },
  parrot: () => {
    const parrot = createParrot();
    parrot.object.scale.setScalar(1.05);
    return parrot;
  },
};

export function createGrownUpAnimal(animal) {
  const build = GROWN_UP_BUILDERS[animal];
  if (!build) throw new Error(`Unknown animal: ${animal}`);
  return build();
}
