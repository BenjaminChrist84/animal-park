// Loads the CC0 glTF models from public/models/ (see docs/ASSETS.md).
// Every model starts as a primitive placeholder and is swapped for the real
// model once it has loaded; if loading fails, the placeholder simply stays.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

const loader = new GLTFLoader();
const cache = new Map();

// BASE_URL keeps the paths working under the GitHub Pages sub-path.
export function modelUrl(path) {
  return `${import.meta.env.BASE_URL}models/${path}`;
}

// Loads a model once; later calls share the same promise and materials.
export function loadModel(path, prepare) {
  if (!cache.has(path)) {
    const promise = loader.loadAsync(modelUrl(path)).then((gltf) => {
      gltf.scene.traverse((object) => {
        if (!object.isMesh) return;
        object.castShadow = true;
        object.receiveShadow = true;
        // Without an environment map metallic surfaces turn dark; these models are matte.
        for (const material of [object.material].flat()) {
          material.metalness = 0;
          material.roughness = Math.max(material.roughness, 0.7);
        }
      });
      prepare?.(gltf);
      return gltf;
    });
    cache.set(path, promise);
  }
  return cache.get(path);
}

// A model slot holds the placeholder until the glTF model is ready, then plays
// its animation clips (idle, walk, ...) if it has any.
export function createModelSlot(placeholder, path, { scale = 1, prepare, onReady } = {}) {
  const object = new THREE.Group();
  object.add(placeholder);

  let mixer = null;
  let current = null;
  let wanted = 'idle';
  const actions = {};

  function play(name) {
    wanted = name;
    const next = actions[name];
    if (!next || next === current) return;
    next.reset().fadeIn(0.2).play();
    current?.fadeOut(0.2);
    current = next;
  }

  loadModel(path, prepare)
    .then((gltf) => {
      const model = cloneSkinned(gltf.scene);
      model.scale.setScalar(scale);
      object.remove(placeholder);
      object.add(model);
      if (gltf.animations.length > 0) {
        mixer = new THREE.AnimationMixer(model);
        for (const clip of gltf.animations) actions[clip.name] = mixer.clipAction(clip);
        play(wanted);
      }
      onReady?.(model);
    })
    .catch((error) => console.warn(`Model ${path} not loaded, keeping the placeholder.`, error));

  return {
    object,
    play,
    // True once the glTF model has replaced the placeholder.
    get loaded() {
      return !object.children.includes(placeholder);
    },
    update(dt) {
      mixer?.update(dt);
    },
  };
}
