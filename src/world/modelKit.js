// Building blocks for the animals built in code (models.js and src/world/animals/):
// shared flat-shaded materials and a few cute shapes. All models face +z.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const materials = new Map();
export function material(color) {
  if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85 }));
  return materials.get(color);
}

export function part(geometry, color, [x, y, z] = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, material(color));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function roundedBox(width, height, depth, radius = 0.08) {
  return new RoundedBoxGeometry(width, height, depth, 2, Math.min(radius, width / 2, height / 2, depth / 2));
}

// A box with one small chamfer, like the blocks of Kenney's Cube Pets: chunky and
// cheap (108 triangles).
export function chunkyBox(width, height, depth, bevel = 0.06) {
  return new RoundedBoxGeometry(width, height, depth, 1, Math.min(bevel, width / 2.5, height / 2.5, depth / 2.5));
}

// A flat disc facing +z, for eyes, cheeks and spots.
export function disc(radius, depth = 0.03, sides = 10) {
  return new THREE.CylinderGeometry(radius, radius, depth, sides).rotateX(Math.PI / 2);
}

// An eye in the Cube Pets style, facing +z: a flat oval with a big dark pupil.
// `look` shifts the pupil (x, y, in eye radii), e.g. towards the nose.
export function petEye(size, { white = 0xf4f1e8, pupil = 0x383c4a, look = [0, -0.1], pupilSize = 0.64 } = {}) {
  const eye = new THREE.Group();
  const ball = part(disc(size, 0.04, 12), white);
  ball.scale.y = 1.12;
  eye.add(ball);
  eye.add(part(disc(size * pupilSize, 0.04, 10), pupil, [look[0] * size, look[1] * size, 0.025]));
  return eye;
}

export function eyes(group, { y, z, spread, size = 0.06 }) {
  for (const side of [-1, 1]) {
    group.add(part(new THREE.SphereGeometry(size, 8, 6), 0x1d1d1d, [side * spread, y, z]));
  }
}

// Big cartoon eye: white, a dark pupil and a small highlight.
export function cartoonEye(size) {
  const eye = new THREE.Group();
  eye.add(part(new THREE.SphereGeometry(size, 12, 10), 0xffffff));
  eye.add(part(new THREE.SphereGeometry(size * 0.6, 10, 8), 0x1d1d1d, [0, -size * 0.05, size * 0.55]));
  eye.add(part(new THREE.SphereGeometry(size * 0.2, 6, 4), 0xffffff, [size * 0.2, size * 0.2, size * 1.05]));
  return eye;
}

export function scaled(object, factor) {
  object.scale.setScalar(factor);
  return object;
}

// A stand-in for an animal whose model is not built yet: a round body in its colour.
export function placeholderCritter(color) {
  const group = new THREE.Group();
  group.add(part(new THREE.SphereGeometry(0.42, 12, 10), color, [0, 0.5, 0]));
  group.add(part(new THREE.SphereGeometry(0.3, 12, 10), color, [0, 1.05, 0.1]));
  eyes(group, { y: 1.12, z: 0.37, spread: 0.11 });
  return { object: group, update() {} };
}

