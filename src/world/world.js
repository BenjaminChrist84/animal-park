// Sets up the renderer, camera and lights, and turns screen taps into world targets.
import * as THREE from 'three';
import { createIsland } from './island.js';
import { createPlayer } from './player.js';
import { applyDaylightToLights, createEnvironment, createLights } from './environment.js';
import { createClock } from './daylight.js';
import { createDayNight } from './daynight.js';
import { nextHeading, screenToGround } from './cameraRig.js';
import { planRoute } from './pathfinding.js';
import { BEACH_RADIUS, START_HEADING, START_POSITION } from './parkLayout.js';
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
// The pictures on the signposts are small from afar: a tap this close to one
// (in CSS pixels) still counts.
const SIGN_TAP_SLACK = [10, 20];

// Finds the stand an object belongs to, also for meshes deep inside a loaded
// model. A picture on a signpost belongs to the stand it shows.
function standTargetOf(object) {
  for (let current = object; current; current = current.parent) {
    const { standId, signpost } = current.userData;
    if (standId) return signpost === undefined ? { kind: 'stand', id: standId } : { kind: 'stand', id: standId, signpost };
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
  // Stands and the pictures on the signposts can be tapped; everything else is ground.
  const tapTargets = [...island.stands.map((s) => s.object), ...island.signTargets];
  const nearby = new THREE.Vector2();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const groundPoint = new THREE.Vector3();
  const obstacles = island.obstacles;

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    island.setPointScale(renderer.getPixelRatio() * height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))));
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

  // A signpost picture close to the tap, or null.
  function pickSignNear(ndc) {
    for (const slack of SIGN_TAP_SLACK) {
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        nearby.set(ndc.x + (Math.cos(angle) * slack * 2) / canvas.clientWidth, ndc.y + (Math.sin(angle) * slack * 2) / canvas.clientHeight);
        raycaster.setFromCamera(nearby, camera);
        const hit = raycaster.intersectObjects(island.signTargets, false)[0];
        if (hit) return standTargetOf(hit.object);
      }
    }
    return null;
  }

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

    // Challenge mode: `open` is the set of open stand ids; the stands in `celebrate`
    // open with sparkles and fireworks, all others change at once.
    setOpenStands(open, { celebrate = [] } = {}) {
      for (const stand of island.stands) {
        island.setStandOpen(stand.id, open.has(stand.id), { celebrate: celebrate.includes(stand.id) });
      }
    },

    // `callback` runs as each firework rocket goes up (for its sound).
    onFirework(callback) {
      island.setOnFirework(callback);
    },

    getStand(id) {
      return island.stands.find((s) => s.id === id);
    },

    // Walks the avatar along the paths to stand `id`, turns it to the counter and calls `onArrive`.
    walkToStand(id, onArrive) {
      const stand = this.getStand(id);
      const from = player.root.position;
      // Along the paths; only the way onto them may have to go round a tree.
      const route = obstacles.avoid(from, planRoute(island.graph, from, island.graph.standNodes[id]));
      player.walkRoute(route, () => {
        player.faceTowards(stand.lookAt);
        onArrive?.();
      });
    },

    // Lets the signpost wiggle whose picture was tapped.
    wiggleSign(index) {
      island.wiggleSign(index);
    },

    // Walks to a point on the ground, round trees, stands and the like. If
    // the point is inside one of them, the avatar stops next to it.
    walkToPoint(point) {
      const route = obstacles.findRoute(player.root.position, point);
      if (route?.length) player.walkRoute(route);
    },

    // A `direction` command ({ x, z } on the screen): a few steps that way, as
    // seen by the camera, sliding along whatever is in the way.
    // `arrival` runs when the steps are done; it does not run when the way is blocked.
    walkInDirection(direction, arrival = null) {
      const ground = screenToGround(direction, heading);
      const from = player.root.position;
      const route = obstacles.slide(from, ground, STEP_LENGTH);
      if (route.length) player.walkRoute(route, arrival);
      else player.faceTowards({ x: from.x + ground.x, z: from.z + ground.z });
    },

    // Screen position (-1..1) to a select target, or null if nothing walkable was hit.
    pick(ndc) {
      raycaster.setFromCamera(ndc, camera);
      const hit = raycaster.intersectObjects(tapTargets, true)[0];
      if (hit) return standTargetOf(hit.object);
      const sign = pickSignNear(ndc);
      if (sign) return sign;
      raycaster.setFromCamera(ndc, camera);

      // The grass, the beach and the jetty: all at about the same height.
      if (!raycaster.ray.intersectPlane(groundPlane, groundPoint)) return null;
      const point = { x: groundPoint.x, z: groundPoint.z };
      if (Math.hypot(point.x, point.z) > BEACH_RADIUS && !obstacles.inArea(point)) return null;
      return { kind: 'ground', point };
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
