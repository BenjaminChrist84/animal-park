// Merges static meshes into one mesh per material to keep draw calls low on tablets.
// Meshes with a plain colour share one vertex-coloured material.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Plain coloured materials are all drawn with this one material: their colour
// moves into the vertices. That turns dozens of draw calls into one.
const coloredMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.88 });

function isPlainColor(material) {
  return (
    material.isMeshStandardMaterial &&
    // A material whose colour changes at run time (the chameleon) keeps its own draw call.
    !material.userData.animatedColor &&
    !material.map &&
    !material.vertexColors &&
    !material.transparent &&
    material.side === THREE.FrontSide &&
    material.emissive.getHex() === 0
  );
}

// A copy of the geometry with the material colour in its vertices, in one common layout.
function coloredGeometry(geometry, color) {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  for (const name of Object.keys(flat.attributes)) {
    if (name !== 'position' && name !== 'normal') flat.deleteAttribute(name);
  }
  if (!flat.attributes.normal) flat.computeVertexNormals();
  const colors = new Float32Array(flat.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) colors.set([color.r, color.g, color.b], i);
  flat.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  flat.morphAttributes = {};
  return flat;
}

function layoutKey(mesh) {
  const { geometry, material } = mesh;
  if (isPlainColor(material)) return `colored|${mesh.castShadow}`;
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
    const colored = isPlainColor(object.material);
    if (!buckets.has(key)) buckets.set(key, { material: colored ? coloredMaterial : object.material, shadow: object.castShadow, geometries: [] });
    const geometry = colored ? coloredGeometry(object.geometry, object.material.color) : object.geometry.clone();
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
