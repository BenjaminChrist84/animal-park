// Sets up the renderer, camera and lights, and turns screen taps into world targets.
import * as THREE from 'three';
import { createIsland } from './island.js';
import { createPlayer } from './player.js';
import { applyDaylightToLights, createEnvironment, createLights } from './environment.js';
import { createClock } from './daylight.js';
import { createDayNight } from './daynight.js';
import { nextHeading, screenToGround } from './cameraRig.js';
import { planRoute } from './pathfinding.js';
import { START_HEADING, START_POSITION } from './parkLayout.js';
import { nextOrbitAngle, orbitPose } from './showcase.js';

// The camera stays behind and above the avatar, on the side of its heading.
const CAMERA_DISTANCE = 10;
const CAMERA_HEIGHT = 5.5;
// The camera looks a little ahead of the avatar, so a strip of sky with the
// sun or the moon shows above the sea.
const LOOK_AHEAD = 5;
const LOOK_HEIGHT = 0.5;
// How far the avatar walks for one press of a direction key.
const STEP_LENGTH = 3;

// Finds the stand an object belongs to, also for meshes deep inside a loaded model.
function standIdOf(object) {
  for (let current = object; current; current = current.parent) {
    if (current.userData.standId) return current.userData.standId;
  }
  return null;
}

// One of the two warm evening lights hangs at the stand nearest to the avatar.
// When that changes, it fades out, moves and fades in again.
const STAND_LIGHT_RANGE = 6;
const STAND_LIGHT_FADE = 1.5; // per second
function createStandLight(lamp, stands) {
  let current = null;
  let weight = 0;
  return function update(avatar, dt) {
    let nearest = null;
    for (const stand of stands) {
      const distance = stand.visitPoint.distanceTo(avatar);
      if (distance < STAND_LIGHT_RANGE && (!nearest || distance < nearest.distance)) nearest = { stand, distance };
    }
    const wanted = nearest?.stand ?? null;
    if (wanted === current) {
      weight = current ? Math.min(1, weight + dt * STAND_LIGHT_FADE) : 0;
    } else {
      weight = Math.max(0, weight - dt * STAND_LIGHT_FADE);
      if (weight === 0) {
        current = wanted;
        if (current) lamp.position.copy(current.lights.lamp);
      }
    }
    lamp.userData.weight = weight;
  };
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
  const updateStandLight = createStandLight(lights.lamps[1], island.stands);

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
  player.root.position.set(START_POSITION.x, 0, START_POSITION.z);
  player.root.rotation.y = START_HEADING;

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

  // The camera's heading turns slowly so that it looks outwards from the plaza
  // across the avatar (see cameraRig.js).
  let heading = START_HEADING;
  const cameraGoal = new THREE.Vector3();
  const lookTarget = new THREE.Vector3();
  function followPlayer(dt, snap = false) {
    const avatar = player.root.position;
    if (!snap) heading = nextHeading(heading, avatar, dt);
    const forwardX = Math.sin(heading);
    const forwardZ = Math.cos(heading);
    cameraGoal.set(avatar.x - forwardX * CAMERA_DISTANCE, CAMERA_HEIGHT, avatar.z - forwardZ * CAMERA_DISTANCE);
    // The heading is already smooth; the position only softens the avatar's steps.
    if (snap) camera.position.copy(cameraGoal);
    else camera.position.lerp(cameraGoal, Math.min(1, dt * 6));
    lookTarget.set(camera.position.x + forwardX * (CAMERA_DISTANCE + LOOK_AHEAD), LOOK_HEIGHT, camera.position.z + forwardZ * (CAMERA_DISTANCE + LOOK_AHEAD));
    camera.lookAt(lookTarget);
  }
  followPlayer(0, true);

  // Behind the start screens the camera circles the island instead (showcase.js).
  // It stands still for children who prefer less motion.
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let showcase = false;
  let orbitAngle = 2.4;
  function orbit(dt) {
    if (!reducedMotion?.matches) orbitAngle = nextOrbitAngle(orbitAngle, dt);
    const { position, target } = orbitPose(orbitAngle, camera.aspect);
    camera.position.set(position.x, position.y, position.z);
    camera.lookAt(target.x, target.y, target.z);
  }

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
    updateStandLight(player.root.position, dt);
    applyDaylight(time);
    if (showcase) orbit(dt);
    else followPlayer(dt);
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(frame);

  const clampToIsland = (point) => {
    if (point.length() > island.walkRadius) point.setLength(island.walkRadius);
    return point;
  };

  const api = {
    player,

    // Stops drawing the island while a mini-game covers it, to spare tablet batteries.
    // The time step is capped, so nothing jumps when it resumes.
    setPaused(paused) {
      // After a long game the time of day may have moved on.
      if (!paused) dayNight.snap();
      renderer.setAnimationLoop(paused ? null : frame);
    },

    // The postcard view behind the start screens, without the avatar.
    setShowcase(on) {
      showcase = on;
      player.root.visible = !on;
      if (on) orbit(0);
      else followPlayer(0, true);
    },

    // Evening and night, when the lamps are on (for the softer night music).
    isNight() {
      return dayNight.state.lightsOn > 0.5;
    },

    getStand(id) {
      return island.stands.find((s) => s.id === id);
    },

    // Walks the avatar along the paths to stand `id`, turns it to the counter and calls `onArrive`.
    walkToStand(id, onArrive) {
      const stand = this.getStand(id);
      const route = planRoute(island.graph, player.root.position, island.graph.standNodes[id]);
      player.walkRoute(route, () => {
        player.faceTowards(stand.lookAt);
        onArrive?.();
      });
    },

    // Walks straight to a point on the ground.
    walkToPoint(point) {
      player.walkTo(point);
    },

    // A `direction` command ({ x, z } on the screen): a few steps that way, as seen by the camera.
    walkInDirection(direction) {
      const ground = screenToGround(direction, heading);
      const point = new THREE.Vector3(ground.x, 0, ground.z).setLength(STEP_LENGTH).add(player.root.position);
      player.walkTo(clampToIsland(point.setY(0)));
    },

    // Screen position (-1..1) to a select target, or null if nothing walkable was hit.
    pick(ndc) {
      raycaster.setFromCamera(ndc, camera);
      const standHit = raycaster.intersectObjects(standObjects, true)[0];
      if (standHit) return { kind: 'stand', id: standIdOf(standHit.object) };

      const groundHit = raycaster.intersectObject(island.ground)[0];
      if (!groundHit) return null;
      return { kind: 'ground', point: clampToIsland(groundHit.point.setY(0)) };
    },

    resetPlayer() {
      player.root.position.set(START_POSITION.x, 0, START_POSITION.z);
      player.root.rotation.y = START_HEADING;
      player.stop();
      heading = START_HEADING;
      followPlayer(0, true);
    },
  };
  return api;
}
