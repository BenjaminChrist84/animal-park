// The 3D underwater scene of the octopus maze. It has its own renderer and canvas,
// so it does not depend on the island in src/world/. It only draws and animates;
// the rules are in run.js and the flow in mazeGame.js.
import * as THREE from 'three';
import { DIRECTIONS } from './maze.js';

const CELL = 1;
const WALL_HEIGHT = 0.55;
const WALL_THICKNESS = 0.16;
const MOVE_SECONDS = 0.28;
const BUMP_SECONDS = 0.3;
const CORAL_COLORS = [0xff7f7f, 0xff9e6d, 0xf26ca7, 0xb57edc, 0xffb347];
const BUBBLE_COUNT = 30;
const TOP_RESERVE_PX = 150;
const BOTTOM_RESERVE_PORTRAIT_PX = 40;

function material(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, flatShading: true, ...extra });
}

function mesh(geometry, mat, [x, y, z] = [0, 0, 0]) {
  const m = new THREE.Mesh(geometry, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

// A cute octopus: round head, big eyes, eight curled tentacles. Faces +z.
function createOctopus(color, size) {
  const group = new THREE.Group();
  const body = material(color);
  // Head and face lean forward a little, so the face shows from the slanted camera.
  const top = new THREE.Group();
  top.position.y = 0.3;
  top.rotation.x = 0.45;
  group.add(top);
  const head = mesh(new THREE.SphereGeometry(0.3, 16, 12), body, [0, 0.12, 0]);
  head.scale.set(1, 1.1, 0.95);
  top.add(head);

  const tentacles = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const arm = mesh(new THREE.CapsuleGeometry(0.06, 0.22, 4, 8), body);
    arm.position.set(Math.sin(angle) * 0.2, 0.14, Math.cos(angle) * 0.2);
    arm.rotation.set(Math.cos(angle) * 0.9, 0, -Math.sin(angle) * 0.9);
    tentacles.add(arm);
  }
  group.add(tentacles);

  const white = material(0xffffff);
  const black = material(0x1d1d1d);
  const cheek = material(0xff9fb0);
  for (const side of [-1, 1]) {
    top.add(mesh(new THREE.SphereGeometry(0.085, 12, 8), white, [side * 0.12, 0.18, 0.24]));
    top.add(mesh(new THREE.SphereGeometry(0.045, 10, 8), black, [side * 0.12, 0.18, 0.32]));
    top.add(mesh(new THREE.SphereGeometry(0.04, 8, 6), cheek, [side * 0.2, 0.08, 0.25]));
  }
  group.scale.setScalar(size);
  group.userData.tentacles = tentacles;
  group.userData.top = top;
  return group;
}

// A pearl lying in an open shell.
function createPearl() {
  const group = new THREE.Group();
  const shell = mesh(new THREE.SphereGeometry(0.2, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), material(0xf4c6d7, { side: THREE.DoubleSide }), [0, 0.12, 0]);
  shell.scale.set(1, 0.45, 1);
  const pearl = mesh(new THREE.SphereGeometry(0.11, 16, 12), new THREE.MeshStandardMaterial({ color: 0xfdfbff, metalness: 0.35, roughness: 0.15, emissive: 0x332f3a }), [0, 0.18, 0]);
  group.add(shell, pearl);
  group.userData.pearl = pearl;
  return group;
}

function createSeaweed(random) {
  const group = new THREE.Group();
  const mat = material(random() < 0.5 ? 0x3aa66b : 0x58c27d);
  const blades = 2 + Math.floor(random() * 2);
  for (let i = 0; i < blades; i++) {
    const height = 0.5 + random() * 0.5;
    const blade = mesh(new THREE.ConeGeometry(0.05, height, 5), mat, [(random() - 0.5) * 0.12, height / 2, (random() - 0.5) * 0.12]);
    blade.rotation.z = (random() - 0.5) * 0.4;
    group.add(blade);
  }
  return group;
}

export function createMazeScene(canvas, { maze, start, goal, pearls }, random = Math.random) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const water = 0x2f8fc7;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(water);
  scene.fog = new THREE.Fog(water, 12, 30);

  scene.add(new THREE.HemisphereLight(0xbfeaff, 0xe9d8a6, 1.8));
  const sun = new THREE.DirectionalLight(0xfff4d6, 1.8);
  sun.position.set(4, 10, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const span = Math.max(maze.width, maze.height) * CELL;
  Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span });
  scene.add(sun);

  const toWorld = ({ x, z }) =>
    new THREE.Vector3((x - (maze.width - 1) / 2) * CELL, 0, (z - (maze.height - 1) / 2) * CELL);

  // Sand floor, a bit larger than the maze.
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(maze.width * CELL + 6, maze.height * CELL + 6),
    material(0xedd9a3, { flatShading: false }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Walls as one instanced mesh of coral blocks: the south and east side of each cell,
  // plus the outer north and west border.
  const edges = [];
  for (let z = 0; z < maze.height; z++) {
    for (let x = 0; x < maze.width; x++) {
      if (!maze.canMove({ x, z }, 'south')) edges.push({ x, z, side: 'south' });
      if (!maze.canMove({ x, z }, 'east')) edges.push({ x, z, side: 'east' });
      if (z === 0) edges.push({ x, z, side: 'north' });
      if (x === 0) edges.push({ x, z, side: 'west' });
    }
  }
  const walls = new THREE.InstancedMesh(
    new THREE.BoxGeometry(CELL + WALL_THICKNESS, WALL_HEIGHT, WALL_THICKNESS),
    material(0xffffff),
    edges.length,
  );
  walls.castShadow = true;
  walls.receiveShadow = true;
  const wallIndex = new Map();
  const wallColors = [];
  const matrix = new THREE.Matrix4();
  const quarterTurn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
  edges.forEach((edge, i) => {
    const d = DIRECTIONS[edge.side];
    const position = toWorld(edge).add(new THREE.Vector3(d.x * CELL * 0.5, WALL_HEIGHT / 2, d.z * CELL * 0.5));
    const rotation = d.x !== 0 ? quarterTurn : new THREE.Quaternion();
    const height = 0.85 + random() * 0.3;
    matrix.compose(position.setY((WALL_HEIGHT * height) / 2), rotation, new THREE.Vector3(1, height, 1));
    walls.setMatrixAt(i, matrix);
    const color = new THREE.Color(CORAL_COLORS[Math.floor(random() * CORAL_COLORS.length)]);
    wallColors.push(color);
    walls.setColorAt(i, color);
    wallIndex.set(`${edge.x},${edge.z},${edge.side}`, i);
    // The same wall seen from the neighbouring cell.
    const opposite = { south: 'north', north: 'south', east: 'west', west: 'east' }[edge.side];
    wallIndex.set(`${edge.x + d.x},${edge.z + d.z},${opposite}`, i);
  });
  scene.add(walls);

  // Seaweed at some wall corners, and a few around the outside.
  const seaweeds = [];
  for (let z = 0; z <= maze.height; z += 1) {
    for (let x = 0; x <= maze.width; x += 1) {
      if (random() > 0.18) continue;
      const weed = createSeaweed(random);
      weed.position.copy(toWorld({ x: x - 0.5, z: z - 0.5 }));
      weed.userData.phase = random() * Math.PI * 2;
      seaweeds.push(weed);
      scene.add(weed);
    }
  }

  // Characters and pearls.
  const baby = createOctopus(0xff8a5c, 0.9);
  baby.position.copy(toWorld(start));
  scene.add(baby);

  const mama = createOctopus(0xb57edc, 1.15);
  mama.position.copy(toWorld(goal));
  scene.add(mama);

  const pearlObjects = new Map();
  for (const cell of pearls) {
    const pearl = createPearl();
    pearl.position.copy(toWorld(cell));
    pearl.rotation.y = random() * Math.PI;
    scene.add(pearl);
    pearlObjects.set(`${cell.x},${cell.z}`, pearl);
  }

  // Soft rings on the four neighbouring cells show where a tap moves the octopus.
  const ringMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false });
  const rings = Object.values(DIRECTIONS).map(() => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.38, 24), ringMaterial);
    ring.rotation.x = -Math.PI / 2;
    scene.add(ring);
    return ring;
  });

  // Rising bubbles.
  const bubbles = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.05, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, roughness: 0.1 }),
    BUBBLE_COUNT,
  );
  const bubbleState = Array.from({ length: BUBBLE_COUNT }, () => ({
    x: (random() - 0.5) * (maze.width + 2),
    z: (random() - 0.5) * (maze.height + 2),
    y: random() * 6,
    speed: 0.4 + random() * 0.6,
    size: 0.5 + random(),
  }));
  scene.add(bubbles);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);

  // Fits the whole maze into the screen area left free by the header and prompt
  // on top, with a small margin below; looking down at a slant.
  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    const top = TOP_RESERVE_PX;
    const bottom = width < height ? BOTTOM_RESERVE_PORTRAIT_PX : 16;
    const freeHeight = Math.max(100, height - top - bottom);
    camera.aspect = width / freeHeight;
    const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
    const needWidth = ((maze.width + 1.2) * CELL) / camera.aspect;
    const needDepth = (maze.height + 1.6) * CELL;
    const distance = Math.max(needWidth, needDepth) / 2 / Math.tan(halfFov) + 1;
    const tilt = THREE.MathUtils.degToRad(58);
    camera.position.set(0, Math.sin(tilt) * distance, Math.cos(tilt) * distance);
    camera.lookAt(0, 0, 0.3);
    // Draw the free area's view across the whole canvas, shifted below the header.
    camera.setViewOffset(width, freeHeight, 0, -top, width, height);
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  // Running tweens: each gets the progress 0..1 and resolves when done.
  const tweens = new Set();
  function tween(seconds, step) {
    return new Promise((resolve) => tweens.add({ seconds, elapsed: 0, step, resolve }));
  }

  function placeRings(cell) {
    Object.values(DIRECTIONS).forEach((d, i) => {
      const next = { x: cell.x + d.x, z: cell.z + d.z };
      rings[i].visible = maze.inside(next);
      rings[i].position.copy(toWorld(next)).setY(0.02);
    });
  }
  placeRings(start);

  let celebrating = false;
  const timer = new THREE.Timer();
  timer.connect(document);
  const dummy = new THREE.Object3D();
  renderer.setAnimationLoop((timestamp) => {
    timer.update(timestamp);
    const dt = Math.min(timer.getDelta(), 0.1);
    const time = timer.getElapsed();

    for (const t of [...tweens]) {
      t.elapsed += dt;
      const p = Math.min(1, t.elapsed / t.seconds);
      t.step(p);
      if (p === 1) {
        tweens.delete(t);
        t.resolve();
      }
    }

    // Idle life: bobbing octopuses, waving tentacles, swaying seaweed, glinting pearls.
    for (const [octopus, speed] of [[baby, 3], [mama, 2]]) {
      octopus.userData.tentacles.rotation.y = Math.sin(time * speed) * 0.25;
      octopus.userData.top.position.y = 0.3 + Math.sin(time * speed) * 0.03;
    }
    if (celebrating) {
      mama.position.y = Math.abs(Math.sin(time * 6)) * 0.3;
      baby.position.y = Math.abs(Math.sin(time * 6 + 1)) * 0.3;
    }
    for (const weed of seaweeds) weed.rotation.z = Math.sin(time * 1.2 + weed.userData.phase) * 0.15;
    for (const pearl of pearlObjects.values()) pearl.userData.pearl.position.y = 0.18 + Math.sin(time * 2 + pearl.rotation.y) * 0.03;
    ringMaterial.opacity = 0.25 + Math.sin(time * 3) * 0.12;

    bubbleState.forEach((b, i) => {
      b.y += b.speed * dt;
      if (b.y > 6) b.y = 0;
      dummy.position.set(b.x + Math.sin(time + i) * 0.1, b.y, b.z);
      dummy.scale.setScalar(b.size);
      dummy.updateMatrix();
      bubbles.setMatrixAt(i, dummy.matrix);
    });
    bubbles.instanceMatrix.needsUpdate = true;

    renderer.render(scene, camera);
  });

  const raycaster = new THREE.Raycaster();

  return {
    // Screen position (-1..1) to the cell under it, or null outside the maze.
    pick(ndc) {
      raycaster.setFromCamera(ndc, camera);
      const hit = raycaster.intersectObject(floor)[0];
      if (!hit) return null;
      const cell = {
        x: Math.round(hit.point.x / CELL + (maze.width - 1) / 2),
        z: Math.round(hit.point.z / CELL + (maze.height - 1) / 2),
      };
      return maze.inside(cell) ? cell : null;
    },

    // Swims one cell with a small hop; resolves when it has arrived.
    swimTo(cell) {
      const from = baby.position.clone();
      const to = toWorld(cell);
      baby.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
      rings.forEach((r) => (r.visible = false));
      return tween(MOVE_SECONDS, (p) => {
        baby.position.lerpVectors(from, to, p);
        baby.position.y = Math.sin(p * Math.PI) * 0.15;
      }).then(() => placeRings(cell));
    },

    // Bounces off the wall in `direction`, which flashes red for a moment.
    bump(cell, direction) {
      const d = DIRECTIONS[direction];
      const from = baby.position.clone();
      baby.rotation.y = Math.atan2(d.x, d.z);
      const index = wallIndex.get(`${cell.x},${cell.z},${direction}`);
      const flash = new THREE.Color(0xff3b3b);
      return tween(BUMP_SECONDS, (p) => {
        const push = Math.sin(p * Math.PI) * 0.25;
        baby.position.set(from.x + d.x * push, from.y, from.z + d.z * push);
        if (index !== undefined) {
          walls.setColorAt(index, p < 1 ? flash : wallColors[index]);
          walls.instanceColor.needsUpdate = true;
        }
      });
    },

    collectPearl(cell) {
      const pearl = pearlObjects.get(`${cell.x},${cell.z}`);
      if (!pearl) return Promise.resolve();
      pearlObjects.delete(`${cell.x},${cell.z}`);
      return tween(0.4, (p) => {
        pearl.position.y = p * 0.8;
        pearl.scale.setScalar(1 - p);
      }).then(() => scene.remove(pearl));
    },

    // Mother and child jump for joy, the child in front of its mother.
    celebrate() {
      celebrating = true;
      baby.position.z += 0.35;
      baby.position.x += 0.15;
      mama.position.z -= 0.15;
      baby.rotation.y = 0;
      mama.rotation.y = 0;
      rings.forEach((r) => (r.visible = false));
    },

    dispose() {
      renderer.setAnimationLoop(null);
      timer.dispose();
      observer.disconnect();
      for (const t of tweens) t.resolve();
      tweens.clear();
      scene.traverse((object) => {
        object.geometry?.dispose();
        if (object.material) [].concat(object.material).forEach((m) => m.dispose());
      });
      renderer.dispose();
    },
  };
}
