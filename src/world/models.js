// Simple low-poly models built from primitives. They are placeholders until
// CC0 models (Kenney, Quaternius) replace them. All models face +z.
import * as THREE from 'three';

function part(geometry, color, [x, y, z] = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, flatShading: true }));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function eyes(group, { y, z, spread, size = 0.06 }) {
  for (const side of [-1, 1]) {
    group.add(part(new THREE.SphereGeometry(size, 8, 6), 0x1d1d1d, [side * spread, y, z]));
  }
}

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

export function createFox() {
  return quadruped({ body: 0xe8742a, belly: 0xf7efe3, tailTip: 0xf7efe3, snout: 0.3, earHeight: 0.28, tailUp: 1.1 });
}

export function createCat() {
  return quadruped({ body: 0x8d8d99, belly: 0xe6e3ea, tailTip: 0x8d8d99, snout: 0.12, earHeight: 0.2, tailUp: 0.3 });
}

export function createOwl() {
  const group = new THREE.Group();
  const brown = 0x8a5a3b;

  const body = part(new THREE.SphereGeometry(0.5, 12, 10), brown, [0, 0.75, 0]);
  body.scale.set(1, 1.3, 0.9);
  group.add(body);
  const belly = part(new THREE.SphereGeometry(0.38, 12, 10), 0xe9d3b0, [0, 0.65, 0.2]);
  belly.scale.set(1, 1.2, 0.8);
  group.add(belly);

  for (const side of [-1, 1]) {
    group.add(part(new THREE.SphereGeometry(0.15, 10, 8), 0xffffff, [side * 0.18, 1.12, 0.36]));
    group.add(part(new THREE.SphereGeometry(0.07, 8, 6), 0x1d1d1d, [side * 0.18, 1.12, 0.5]));
    const tuft = part(new THREE.ConeGeometry(0.08, 0.25, 4), brown, [side * 0.28, 1.45, 0.05]);
    tuft.rotation.z = -side * 0.4;
    group.add(tuft);
    const wing = part(new THREE.SphereGeometry(0.3, 8, 6), 0x6e4630, [side * 0.48, 0.75, -0.05]);
    wing.scale.set(0.35, 1, 0.8);
    group.add(wing);
    group.add(part(new THREE.SphereGeometry(0.08, 6, 4), 0xf0a830, [side * 0.15, 0.1, 0.2]));
  }

  const beak = part(new THREE.ConeGeometry(0.07, 0.18, 4), 0xf0a830, [0, 1.0, 0.5]);
  beak.rotation.x = Math.PI / 1.6;
  group.add(beak);
  return group;
}

function child({ shirt, hair, longHair }) {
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

  const hairCap = part(new THREE.SphereGeometry(0.29, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), hair, [0, 1.2, -0.02]);
  group.add(hairCap);
  if (longHair) {
    for (const side of [-1, 1]) {
      group.add(part(new THREE.SphereGeometry(0.11, 8, 6), hair, [side * 0.3, 1.05, -0.08]));
    }
  }
  return group;
}

const AVATAR_BUILDERS = {
  girl: () => child({ shirt: 0xe85d9a, hair: 0x7a4a24, longHair: true }),
  boy: () => child({ shirt: 0x3b82c4, hair: 0x3d2a1a, longHair: false }),
  // Animal avatars are animal children, so they are smaller than the grown-ups at the stands.
  cat: () => scaled(createCat(), 0.75),
  fox: () => scaled(createFox(), 0.75),
};

function scaled(object, factor) {
  object.scale.setScalar(factor);
  return object;
}

// Where a medal hangs on each avatar (in the avatar's own coordinates).
const MEDAL_SPOTS = {
  girl: { position: [0, 0.78, 0.27], scale: 1.3 },
  boy: { position: [0, 0.78, 0.27], scale: 1.3 },
  cat: { position: [0, 0.42, 0.52], scale: 1.2 },
  fox: { position: [0, 0.42, 0.52], scale: 1.2 },
};

const MEDAL_COLORS = { fox: 0xe8742a, owl: 0x8a5a3b };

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

export function createAvatarModel(kind) {
  const build = AVATAR_BUILDERS[kind];
  if (!build) throw new Error(`Unknown avatar: ${kind}`);
  const wrapper = new THREE.Group();
  wrapper.add(build());
  return wrapper;
}

export function createGrownUpAnimal(animal) {
  if (animal === 'fox') return scaled(createFox(), 1.4);
  if (animal === 'owl') return scaled(createOwl(), 1.1);
  throw new Error(`Unknown animal: ${animal}`);
}
