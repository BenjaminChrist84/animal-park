// The island: water, beach, grass, trees and the animals' stands.
import * as THREE from 'three';
import { createGrownUpAnimal } from './models.js';

export const ISLAND_RADIUS = 16;

export const STANDS = [
  { id: 'fox', position: new THREE.Vector3(-6, 0, -3), roofColor: 0xe8742a },
  { id: 'owl', position: new THREE.Vector3(6, 0, -3), roofColor: 0x6b8e4e },
];

function material(color) {
  return new THREE.MeshStandardMaterial({ color, flatShading: true });
}

function shaded(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Small deterministic random generator, so the island looks the same on every visit.
function seededRandom(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createTree(random) {
  const tree = new THREE.Group();
  const height = 1 + random() * 0.6;
  const trunk = shaded(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, height, 6), material(0x7a5230)));
  trunk.position.y = height / 2;
  const crown = shaded(new THREE.Mesh(new THREE.IcosahedronGeometry(0.7 + random() * 0.3, 0), material(0x4f9d4a)));
  crown.position.y = height + 0.5;
  tree.add(trunk, crown);
  return tree;
}

function createStand({ id, position, roofColor }) {
  const stand = new THREE.Group();
  stand.position.copy(position);
  // Face the centre of the island.
  stand.rotation.y = Math.atan2(-position.x, -position.z);

  const wood = material(0xb07a46);
  const counter = shaded(new THREE.Mesh(new THREE.BoxGeometry(2.6, 1, 0.8), wood));
  counter.position.set(0, 0.5, 0.6);
  stand.add(counter);
  for (const x of [-1.2, 1.2]) {
    const post = shaded(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 6), wood));
    post.position.set(x, 1.4, 0.6);
    stand.add(post);
  }
  const roof = shaded(new THREE.Mesh(new THREE.ConeGeometry(2.2, 1, 4), material(roofColor)));
  roof.position.set(0, 3.2, 0);
  roof.rotation.y = Math.PI / 4;
  stand.add(roof);

  const animal = createGrownUpAnimal(id);
  // Stands on a small step so it looks over the counter.
  animal.position.set(0, 0.35, -0.3);
  stand.add(animal);

  stand.traverse((object) => {
    object.userData.standId = id;
  });

  // Where the avatar stops: in front of the counter.
  const visitPoint = new THREE.Vector3(0, 0, 2.2).applyEuler(stand.rotation).add(position);
  return { id, object: stand, visitPoint, lookAt: position.clone() };
}

export function createIsland(scene) {
  const water = new THREE.Mesh(new THREE.CircleGeometry(120, 48), material(0x4fb3d9));
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.25;
  water.receiveShadow = true;

  const beach = new THREE.Mesh(new THREE.CylinderGeometry(ISLAND_RADIUS + 2, ISLAND_RADIUS + 3, 0.6, 40), material(0xf2d49b));
  beach.position.y = -0.35;
  beach.receiveShadow = true;

  const ground = new THREE.Mesh(new THREE.CylinderGeometry(ISLAND_RADIUS, ISLAND_RADIUS + 0.5, 0.6, 40), material(0x7cc66b));
  ground.position.y = -0.3;
  ground.receiveShadow = true;

  scene.add(water, beach, ground);

  const stands = STANDS.map(createStand);
  for (const stand of stands) scene.add(stand.object);

  const random = seededRandom(7);
  const placed = [];
  // Trees grow in a ring near the shore, so the middle stays open for walking
  // and they do not hide the stands from the camera.
  while (placed.length < 16) {
    const angle = random() * Math.PI * 2;
    const distance = ISLAND_RADIUS - 4 + random() * 2.5;
    const point = new THREE.Vector3(Math.cos(angle) * distance, 0, Math.sin(angle) * distance);
    const nearStand = STANDS.some((s) => s.position.distanceTo(point) < 4.5);
    const nearTree = placed.some((p) => p.distanceTo(point) < 3);
    const inFrontOfCamera = point.z > 4 && Math.abs(point.x) < 8;
    if (nearStand || nearTree || inFrontOfCamera) continue;
    placed.push(point);
    const tree = createTree(random);
    tree.position.copy(point);
    scene.add(tree);
  }

  return { ground, stands, walkRadius: ISLAND_RADIUS - 1 };
}
