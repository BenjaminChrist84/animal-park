// Sets up the renderer, camera and lights, and turns screen taps into world targets.
import * as THREE from 'three';
import { createIsland } from './island.js';
import { createPlayer } from './player.js';

const CAMERA_OFFSET = new THREE.Vector3(0, 6.5, 10);
const START_POSITION = new THREE.Vector3(0, 0, 4);

export function createWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbfe6ff);
  scene.fog = new THREE.Fog(0xbfe6ff, 30, 70);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x6a8f5a, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.position.set(10, 20, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22 });
  scene.add(sun);

  const island = createIsland(scene);
  const player = createPlayer(scene);
  player.root.position.copy(START_POSITION);

  const raycaster = new THREE.Raycaster();
  const standObjects = island.stands.map((s) => s.object);

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  const cameraTarget = new THREE.Vector3();
  function followPlayer(smoothing) {
    cameraTarget.copy(player.root.position);
    camera.position.lerp(cameraTarget.clone().add(CAMERA_OFFSET), smoothing);
    camera.lookAt(cameraTarget.x, cameraTarget.y + 0.5, cameraTarget.z);
  }
  followPlayer(1);

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.1);
    player.update(dt);
    followPlayer(Math.min(1, dt * 4));
    renderer.render(scene, camera);
  });

  return {
    player,

    getStand(id) {
      return island.stands.find((s) => s.id === id);
    },

    // Screen position (-1..1) to a select target, or null if nothing walkable was hit.
    pick(ndc) {
      raycaster.setFromCamera(ndc, camera);
      const standHit = raycaster.intersectObjects(standObjects, true)[0];
      if (standHit) return { kind: 'stand', id: standHit.object.userData.standId };

      const groundHit = raycaster.intersectObject(island.ground)[0];
      if (!groundHit) return null;
      const point = groundHit.point.setY(0);
      if (point.length() > island.walkRadius) point.setLength(island.walkRadius);
      return { kind: 'ground', point };
    },

    resetPlayer() {
      player.root.position.copy(START_POSITION);
      player.root.rotation.y = 0;
      player.stop();
      followPlayer(1);
    },
  };
}
