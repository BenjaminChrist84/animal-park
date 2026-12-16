// Merges static meshes into one mesh per material to keep draw calls low on tablets.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

function layoutKey(mesh) {
  const { geometry, material } = mesh;
  const attributes = Object.keys(geometry.attributes).sort().join(',');
  return `${material.name || material.uuid}|${attributes}|${geometry.index ? 'indexed' : 'flat'}|${mesh.castShadow}`;
}

// Returns merged meshes for all meshes below `root`, in the coordinates of `root`.
// Without a `castShadow` option each merged mesh keeps the flag of its source meshes.
// `filter` picks which meshes take part.
export function mergeByMaterial(root, { castShadow, receiveShadow = true, filter = () => true } = {}) {
  root.updateMatrixWorld(true);
  const toRoot = root.matrixWorld.clone().invert();
  const buckets = new Map();
  root.traverse((object) => {
    if (!object.isMesh || object.isSkinnedMesh || !filter(object)) return;
    const key = layoutKey(object);
    if (!buckets.has(key)) buckets.set(key, { material: object.material, shadow: object.castShadow, geometries: [] });
    const geometry = object.geometry.clone();
    geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(toRoot, object.matrixWorld));
    buckets.get(key).geometries.push(geometry);
  });

  const merged = [];
  for (const { material, shadow, geometries } of buckets.values()) {
    const geometry = mergeGeometries(geometries);
    for (const part of geometries) part.dispose();
    if (!geometry) continue;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = castShadow ?? shadow;
    mesh.receiveShadow = receiveShadow;
    merged.push(mesh);
  }
  return merged;
}

// Replaces the static meshes below `container` with merged ones, in place.
// The objects in `keep` (with everything below them) stay as they are, so they can move.
export function bakeStatic(container, keep = []) {
  const skip = new Set();
  for (const object of keep) object.traverse((child) => skip.add(child));
  const filter = (mesh) => !skip.has(mesh);
  const merged = mergeByMaterial(container, { filter });
  const replaced = [];
  container.traverse((object) => {
    if (object.isMesh && filter(object)) replaced.push(object);
  });
  for (const mesh of replaced) mesh.removeFromParent();
  if (merged.length > 0) container.add(...merged);
}
