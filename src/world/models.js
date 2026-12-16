// Avatars and grown-up animals. Most of them are CC0 glTF models (see
// docs/ASSETS.md); the primitive models in this file are their placeholders
// until the glTF model has loaded. The owl and the octopus have no matching
// CC0 model, so they are built here in the same chunky, cute style.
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
const MEDAL_SPOTS = {
  girl: { position: [0, 0.5, 0.3], scale: 1.1 },
  boy: { position: [0, 0.5, 0.26], scale: 1.1 },
  cat: { position: [0, 0.27, 0.47], scale: 1 },
  fox: { position: [0, 0.27, 0.6], scale: 1 },
};

export const MEDAL_COLORS = { fox: 0xe8742a, owl: 0x8a5a3b, octopus: 0xb06ad9, bear: 0x4a2e1a };

export function createMedal(animal, avatarKind) {
  const medal = new THREE.Group();
  const ribbon = part(new THREE.TorusGeometry(0.17, 0.025, 6, 16, Math.PI), 0xd64545, [0, 0.12, -0.04]);
  ribbon.rotation.set(-0.5, 0, Math.PI);
  const disc = part(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 16), 0xf5c518);
  disc.rotation.x = Math.PI / 2;
  const centre = part(new THREE.CylinderGeometry(0.055, 0.055, 0.035, 12), MEDAL_COLORS[animal] ?? 0xffffff, [0, 0, 0.003]);
  centre.rotation.x = Math.PI / 2;
  medal.add(ribbon, disc, centre);

  const spot = MEDAL_SPOTS[avatarKind];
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

const GROWN_UP_BUILDERS = {
  fox: () => pet('fox', GROWN_UP_SCALE),
  bear: () => pet('bear', GROWN_UP_SCALE * 1.15),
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
};

export function createGrownUpAnimal(animal) {
  const build = GROWN_UP_BUILDERS[animal];
  if (!build) throw new Error(`Unknown animal: ${animal}`);
  return build();
}
