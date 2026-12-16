// Sets up the renderer, camera and lights, and turns screen taps into world targets.
import * as THREE from 'three';
import { createIsland } from './island.js';
import { createPlayer } from './player.js';
import { applyDaylightToLights, createEnvironment, createLights } from './environment.js';
import { createClock } from './daylight.js';
import { createDayNight } from './daynight.js';

const CAMERA_OFFSET = new THREE.Vector3(0, 5.5, 10);
// The camera looks a little ahead of the avatar, so a strip of sky with the
// sun or the moon shows above the sea.
const LOOK_AHEAD = new THREE.Vector3(0, 0.5, -5);
const START_POSITION = new THREE.Vector3(0, 0, 4);

// Finds the stand an object belongs to, also for meshes deep inside a loaded model.
function standIdOf(object) {
  for (let current = object; current; current = current.parent) {
    if (current.userData.standId) return current.userData.standId;
  }
  return null;
}

export function createWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  // Higher pixel ratios cost a lot on tablets and hardly look better.
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 320);

  const lights = createLights(scene);
  const clock = createClock(window.location.search);
  const island = createIsland(scene, { now: clock.now });
  const environment = createEnvironment(scene, { shoreRadius: island.shoreRadius, random: Math.random });

  // The island follows the device's local time: sun, moon, sky and lamps.
  // For testing, the URL can set the time once at start (see createClock):
  //   ?time=21:30   ?date=2026-06-21   ?speed=600 (time lapse)
  const dayNight = createDayNight(clock);
  function applyDaylight(time) {
    applyDaylightToLights(lights, dayNight.state);
    environment.applyDaylight(dayNight.state, time, camera.position);
    island.setLightsOn(dayNight.state.lightsOn, time);
  }
  applyDaylight(0);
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
    camera.lookAt(cameraTarget.add(LOOK_AHEAD));
  }
  followPlayer(1);

  const timer = new THREE.Timer();
  timer.connect(document);
  function frame(timestamp) {
    timer.update(timestamp);
    const dt = Math.min(timer.getDelta(), 0.1);
    const time = timer.getElapsed();
    player.update(dt);
    island.update(dt, time, { cameraPosition: camera.position, avatarPosition: player.root.position });
    environment.update(dt, time);
    dayNight.update(dt);
    applyDaylight(time);
    followPlayer(Math.min(1, dt * 4));
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(frame);

  return {
    player,

    // Stops drawing the island while a mini-game covers it, to spare tablet batteries.
    // The time step is capped, so nothing jumps when it resumes.
    setPaused(paused) {
      // After a long game the time of day may have moved on.
      if (!paused) dayNight.snap();
      renderer.setAnimationLoop(paused ? null : frame);
    },

    // Evening and night, when the lamps are on (for the softer night music).
    isNight() {
      return dayNight.state.lightsOn > 0.5;
    },

    getStand(id) {
      return island.stands.find((s) => s.id === id);
    },

    // Screen position (-1..1) to a select target, or null if nothing walkable was hit.
    pick(ndc) {
      raycaster.setFromCamera(ndc, camera);
      const standHit = raycaster.intersectObjects(standObjects, true)[0];
      if (standHit) return { kind: 'stand', id: standIdOf(standHit.object) };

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
