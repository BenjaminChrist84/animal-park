// The 3D underwater scene of the octopus maze. It has its own renderer and canvas,
// so it does not depend on the island in src/world/. It only draws and animates;
// the rules are in run.js and the flow in mazeGame.js.
import * as THREE from 'three';
import { DIRECTIONS } from './maze.js';
import { createOctopus } from './octopusModel.js';
import {
  bake,
  beamTexture,
  causticTexture,
  coralPostGeometry,
  coralWallGeometries,
  createAnemone,
  createFish,
  createRock,
  createSeaweed,
  createShell,
  createStarfish,
  radialFadeTexture,
  sandTexture,
  spriteTextures,
  waterTexture,
} from './seaDecor.js';

const CELL = 1;
const WALL_HEIGHT = 0.5;
const WALL_THICKNESS = 0.2;
const MOVE_SECONDS = 0.28;
const BUMP_SECONDS = 0.3;
const PEARL_FLIGHT_SECONDS = 0.6;
const CORAL_COLORS = [0xff7f7f, 0xff9e6d, 0xf26ca7, 0xb57edc, 0xffb347];
const POST_COLOR = 0xe8607e;
const FISH_COLORS = [0xffd23f, 0x4fc3f7, 0xff8a65, 0x81e6a5, 0xf48fb1];
const FISH_COUNT = 5;
const BUBBLE_COUNT = 30;
const MAMA_CALL_SECONDS = 4.5;
const WATER = 0x4aaedb;
const TOP_RESERVE_PX = 150;
const BOTTOM_RESERVE_PORTRAIT_PX = 40;

const ease = (p) => 1 - Math.pow(1 - p, 3);

// The shortest turn from angle `a` towards `b`, `amount` of the way.
function turnTowards(a, b, amount) {
  const diff = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + diff * amount;
}

// A pearl lying in a shell whose lid slowly opens and closes.
function createPearl(sparkleTexture) {
  const group = new THREE.Group();
  const shellMat = new THREE.MeshStandardMaterial({ color: 0xf7b8cf, roughness: 0.6, side: THREE.DoubleSide });
  const half = (flip) => {
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 6, 0, Math.PI * 2, flip ? 0 : Math.PI / 2, Math.PI / 2), shellMat);
    shell.scale.set(1, 0.42, 1);
    return shell;
  };
  const bottom = half(false);
  bottom.position.y = 0.1;
  const lid = new THREE.Group();
  lid.position.set(0, 0.1, -0.2);
  const lidShell = half(true);
  lidShell.position.z = 0.2;
  lid.add(lidShell);
  const pearl = new THREE.Mesh(
    new THREE.SphereGeometry(0.125, 20, 14),
    new THREE.MeshStandardMaterial({ color: 0xfdfbff, metalness: 0.3, roughness: 0.12, emissive: 0x6a6280 }),
  );
  pearl.position.y = 0.17;
  pearl.castShadow = true;
  const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkleTexture, depthWrite: false, blending: THREE.AdditiveBlending }));
  glint.position.set(0.05, 0.08, 0.05);
  pearl.add(glint);
  group.add(bottom, lid, pearl);
  group.userData = { pearl, lid, glint, phase: Math.random() * 6 };
  return group;
}

export function createMazeScene(canvas, { maze, start, goal, pearls }, random = Math.random) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const textures = {
    water: waterTexture(),
    sand: sandTexture(),
    caustic: causticTexture(),
    fade: radialFadeTexture(),
    beam: beamTexture(),
    ...spriteTextures(),
  };

  const scene = new THREE.Scene();
  scene.background = textures.water;
  scene.fog = new THREE.Fog(WATER, 12, 30);

  scene.add(new THREE.HemisphereLight(0xc4f0ff, 0xd9c79a, 1.5));
  const sun = new THREE.DirectionalLight(0xfff1d0, 1.9);
  sun.position.set(4, 10, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0005;
  const span = Math.max(maze.width, maze.height) * CELL;
  Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span });
  scene.add(sun);

  const toWorld = ({ x, z }) =>
    new THREE.Vector3((x - (maze.width - 1) / 2) * CELL, 0, (z - (maze.height - 1) / 2) * CELL);

  // Sand floor reaching into the distance, where it fades into the water.
  const FLOOR_SIZE = 44;
  textures.sand.repeat.set(FLOOR_SIZE / 2.5, FLOOR_SIZE / 2.5);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(FLOOR_SIZE, FLOOR_SIZE), new THREE.MeshStandardMaterial({ map: textures.sand, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Dancing sunlight on the sand: two caustic layers drifting against each other.
  const causticSize = Math.max(maze.width, maze.height) * CELL + 7;
  const caustics = [0.2, 0.15].map((opacity, i) => {
    const map = textures.caustic.clone();
    map.repeat.set(causticSize / (1.7 + i * 0.6), causticSize / (1.7 + i * 0.6));
    const layer = new THREE.Mesh(
      new THREE.PlaneGeometry(causticSize, causticSize),
      new THREE.MeshBasicMaterial({ map, alphaMap: textures.fade, color: 0xfff6d8, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
    );
    layer.rotation.x = -Math.PI / 2;
    layer.position.y = 0.01 + i * 0.002;
    scene.add(layer);
    return layer;
  });

  // Soft light shafts from the surface, mostly around the edges of the maze.
  const beams = [-1.1, -0.35, 0.55, 1.2].map((at, i) => {
    const beam = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4 + (i % 2) * 0.8, 9),
      new THREE.MeshBasicMaterial({ map: textures.beam, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }),
    );
    beam.position.set(at * (maze.width / 2 + 1), 4, -maze.height / 2 - 0.5 + (i % 2) * 1.5);
    beam.rotation.z = 0.35;
    beam.userData.phase = i * 1.7;
    scene.add(beam);
    return beam;
  });

  // Coral walls: the south and east side of each cell, plus the outer north and
  // west border. Three coral shapes, each one instanced mesh.
  const edges = [];
  for (let z = 0; z < maze.height; z++) {
    for (let x = 0; x < maze.width; x++) {
      if (!maze.canMove({ x, z }, 'south')) edges.push({ x, z, side: 'south' });
      if (!maze.canMove({ x, z }, 'east')) edges.push({ x, z, side: 'east' });
      if (z === 0) edges.push({ x, z, side: 'north' });
      if (x === 0) edges.push({ x, z, side: 'west' });
    }
  }
  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.75 });
  const shapes = coralWallGeometries(CELL, WALL_HEIGHT, WALL_THICKNESS);
  const shapeOf = edges.map(() => Math.floor(random() * shapes.length));
  const wallMeshes = shapes.map((geometry, s) => {
    const m = new THREE.InstancedMesh(geometry, wallMaterial, Math.max(1, shapeOf.filter((k) => k === s).length));
    m.count = 0;
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  });
  const wallIndex = new Map();
  const walls = [];
  const corners = new Map();
  const quarterTurn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
  const halfTurn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
  edges.forEach((edge, i) => {
    const d = DIRECTIONS[edge.side];
    const position = toWorld(edge).add(new THREE.Vector3(d.x * CELL * 0.5, 0, d.z * CELL * 0.5));
    const rotation = (d.x !== 0 ? quarterTurn.clone() : new THREE.Quaternion());
    if (random() < 0.5) rotation.multiply(halfTurn);
    const scale = new THREE.Vector3(1, 0.9 + random() * 0.25, 1);
    const mesh = wallMeshes[shapeOf[i]];
    const index = mesh.count++;
    const color = new THREE.Color(CORAL_COLORS[Math.floor(random() * CORAL_COLORS.length)]);
    const wall = { mesh, index, position, rotation, scale, color };
    placeWall(wall, 0);
    mesh.setColorAt(index, color);
    walls.push(wall);
    wallIndex.set(`${edge.x},${edge.z},${edge.side}`, wall);
    // The same wall seen from the neighbouring cell.
    const opposite = { south: 'north', north: 'south', east: 'west', west: 'east' }[edge.side];
    wallIndex.set(`${edge.x + d.x},${edge.z + d.z},${opposite}`, wall);
    // Its two ends, where round coral knobs hide the joins.
    const along = d.x !== 0 ? new THREE.Vector3(0, 0, CELL / 2) : new THREE.Vector3(CELL / 2, 0, 0);
    for (const end of [position.clone().add(along), position.clone().sub(along)]) corners.set(`${end.x.toFixed(2)},${end.z.toFixed(2)}`, end);
  });
  function placeWall(wall, shake) {
    const matrix = new THREE.Matrix4().compose(wall.position.clone().add(new THREE.Vector3(shake, 0, shake)), wall.rotation, wall.scale);
    wall.mesh.setMatrixAt(wall.index, matrix);
    wall.mesh.instanceMatrix.needsUpdate = true;
  }

  const posts = new THREE.InstancedMesh(coralPostGeometry(WALL_HEIGHT * 1.02, WALL_THICKNESS * 0.56), wallMaterial, corners.size);
  posts.castShadow = true;
  [...corners.values()].forEach((at, i) => {
    posts.setMatrixAt(i, new THREE.Matrix4().compose(at, new THREE.Quaternion(), new THREE.Vector3(1, 0.95 + random() * 0.2, 1)));
    posts.setColorAt(i, new THREE.Color(POST_COLOR).offsetHSL((random() - 0.5) * 0.06, 0, (random() - 0.5) * 0.08));
  });
  scene.add(posts);

  // Seaweed at some wall corners.
  const swaying = [];
  for (const at of corners.values()) {
    if (random() > 0.12) continue;
    const weed = createSeaweed(random);
    weed.position.copy(at);
    weed.userData.phase = random() * Math.PI * 2;
    swaying.push(weed);
    scene.add(weed);
  }

  // Small starfish and shells in the corners of some cells, never where something
  // important lies.
  const statics = []; // baked into one mesh below
  const busyCells = new Set([start, goal, ...pearls].map(({ x, z }) => `${x},${z}`));
  const STARFISH_COLORS = [0xff7043, 0xffb74d, 0xf06292, 0xffd54f];
  for (let z = 0; z < maze.height; z++) {
    for (let x = 0; x < maze.width; x++) {
      if (busyCells.has(`${x},${z}`) || random() > 0.28) continue;
      const item = random() < 0.55 ? createStarfish(STARFISH_COLORS[Math.floor(random() * STARFISH_COLORS.length)], 0.09) : createShell(random);
      item.position.copy(toWorld({ x, z })).add(new THREE.Vector3((random() < 0.5 ? -1 : 1) * 0.27, 0, (random() < 0.5 ? -1 : 1) * 0.27));
      item.rotation.y = random() * Math.PI * 2;
      statics.push(item);
    }
  }

  // A garden around the maze: anemones, rocks, seaweed, starfish and shells.
  const anemones = [];
  const halfW = (maze.width * CELL) / 2;
  const halfH = (maze.height * CELL) / 2;
  const gardenCount = Math.round((maze.width + maze.height) * 2.2);
  for (let i = 0; i < gardenCount; i++) {
    const side = Math.floor(random() * 4);
    const along = random() * 2 - 1;
    const out = 0.55 + random() * 1.8;
    const position = [
      new THREE.Vector3(along * (halfW + 1.5), 0, -halfH - out),
      new THREE.Vector3(along * (halfW + 1.5), 0, halfH + out),
      new THREE.Vector3(-halfW - out, 0, along * (halfH + 1.5)),
      new THREE.Vector3(halfW + out, 0, along * (halfH + 1.5)),
    ][side];
    const kind = random();
    let item;
    if (kind < 0.3) {
      item = createAnemone(random);
      item.userData.phase = random() * 6;
      anemones.push(item);
    } else if (kind < 0.5) item = createRock(random);
    else if (kind < 0.7) {
      item = createSeaweed(random);
      item.userData.phase = random() * 6;
      swaying.push(item);
    } else if (kind < 0.85) item = createStarfish(STARFISH_COLORS[Math.floor(random() * STARFISH_COLORS.length)], 0.12 + random() * 0.06);
    else item = createShell(random);
    item.position.copy(position);
    item.rotation.y = random() * Math.PI * 2;
    item.scale.multiplyScalar(0.9 + random() * 0.5);
    if (anemones.includes(item) || swaying.includes(item)) scene.add(item);
    else statics.push(item);
  }
  scene.add(bake(statics, { flatShading: true }));

  // Little fish swimming laps around the maze.
  const fish = Array.from({ length: FISH_COUNT }, (_, i) => {
    const f = createFish(FISH_COLORS[i % FISH_COLORS.length]);
    f.userData.lap = {
      rx: halfW + 0.7 + random() * 1.2,
      rz: halfH + 0.5 + random() * 1.2,
      height: 0.8 + random() * 0.8,
      speed: (0.18 + random() * 0.15) * (random() < 0.5 ? -1 : 1),
      phase: random() * Math.PI * 2,
    };
    f.scale.setScalar(0.9 + random() * 0.5);
    scene.add(f);
    return f;
  });

  // Characters and pearls.
  const baby = createOctopus({ color: 0xff8a5c, size: 0.9, accessory: 'spots', starTexture: textures.star });
  baby.group.position.copy(toWorld(start));
  scene.add(baby.group);

  const mama = createOctopus({ color: 0xb57edc, size: 1.15, accessory: 'flower', starTexture: textures.star });
  mama.group.position.copy(toWorld(goal));
  scene.add(mama.group);

  const pearlObjects = new Map();
  for (const cell of pearls) {
    const pearl = createPearl(textures.sparkle);
    pearl.position.copy(toWorld(cell));
    pearl.rotation.y = (random() - 0.5) * 1.2;
    scene.add(pearl);
    pearlObjects.set(`${cell.x},${cell.z}`, pearl);
  }

  // Soft rings on the four neighbouring cells show where a tap moves the octopus.
  const ringMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false });
  const rings = Object.values(DIRECTIONS).map(() => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.36, 28), ringMaterial);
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
    x: (random() - 0.5) * (maze.width + 4),
    z: (random() - 0.5) * (maze.height + 4),
    y: random() * 6,
    speed: 0.4 + random() * 0.6,
    size: 0.5 + random(),
  }));
  scene.add(bubbles);

  // Short-lived sprites for hearts, sparkles and bubbles.
  const particles = new Set();
  function spawn(texture, at, { count = 6, speed = 1, up = 1, life = 1, size = 0.2, gravity = 0, additive = false } = {}) {
    for (let i = 0; i < count; i++) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
      sprite.position.copy(at);
      const a = (i / count) * Math.PI * 2 + random() * 0.6;
      const velocity = new THREE.Vector3(Math.cos(a) * speed, up * (0.6 + random() * 0.8), Math.sin(a) * speed);
      sprite.scale.setScalar(size);
      scene.add(sprite);
      particles.add({ sprite, velocity, life: life * (0.75 + random() * 0.5), age: 0, size, gravity });
    }
  }
  function updateParticles(dt) {
    for (const p of particles) {
      p.age += dt;
      const k = p.age / p.life;
      if (k >= 1) {
        scene.remove(p.sprite);
        p.sprite.material.dispose();
        particles.delete(p);
        continue;
      }
      p.velocity.y -= p.gravity * dt;
      p.velocity.x *= 1 - dt * 1.5;
      p.velocity.z *= 1 - dt * 1.5;
      p.sprite.position.addScaledVector(p.velocity, dt);
      p.sprite.scale.setScalar(p.size * (k < 0.15 ? k / 0.15 : 1));
      p.sprite.material.opacity = k > 0.6 ? (1 - k) / 0.4 : 1;
    }
  }

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  let cameraDistance = 10;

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
    cameraDistance = distance;
    const tilt = THREE.MathUtils.degToRad(58);
    camera.position.set(0, Math.sin(tilt) * distance, Math.cos(tilt) * distance);
    camera.lookAt(0, 0, 0.3);
    // Draw the free area's view across the whole canvas, shifted below the header.
    camera.setViewOffset(width, freeHeight, 0, -top, width, height);
    camera.updateProjectionMatrix();
    // A light blue veil over everything, getting thicker into the distance.
    scene.fog.near = distance * 0.6;
    scene.fog.far = distance + span + 10;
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
  let idle = 0; // seconds since the little octopus last moved
  let nextCall = 2;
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

    baby.update(time, dt);
    mama.update(time, dt);

    if (!celebrating) {
      // The little one turns its face back to its mother while waiting; the mother
      // keeps an eye on her child but stays turned towards the viewer.
      idle += dt;
      const toMama = Math.atan2(mama.group.position.x - baby.group.position.x, mama.group.position.z - baby.group.position.z);
      const lookMama = THREE.MathUtils.clamp(Math.atan2(Math.sin(toMama), Math.cos(toMama)), -0.6, 0.6);
      if (idle > 0.5) baby.group.rotation.y = turnTowards(baby.group.rotation.y, lookMama, Math.min(1, dt * 3));
      const toBaby = Math.atan2(baby.group.position.x - mama.group.position.x, baby.group.position.z - mama.group.position.z);
      mama.group.rotation.y = turnTowards(mama.group.rotation.y, THREE.MathUtils.clamp(toBaby, -0.5, 0.5), Math.min(1, dt * 2));

      // Every few seconds the mother waves and calls with a few bubbles.
      nextCall -= dt;
      if (nextCall <= 0) {
        nextCall = MAMA_CALL_SECONDS;
        tween(1.8, (p) => (mama.state.wave = Math.min(1, Math.sin(p * Math.PI) / 0.3)));
        spawn(textures.bubble, mama.group.position.clone().add(new THREE.Vector3(0, 0.9, 0.2)), { count: 4, speed: 0.15, up: 0.9, life: 1.6, size: 0.14 });
      }
    } else {
      const sway = Math.sin(time * 4) * 0.09;
      mama.group.rotation.z = sway;
      baby.group.rotation.z = sway;
      mama.group.position.y = Math.abs(Math.sin(time * 4)) * 0.08;
      baby.group.position.y = 0.08 + Math.abs(Math.sin(time * 4)) * 0.08;
    }

    for (const weed of swaying) weed.rotation.z = Math.sin(time * 1.2 + weed.userData.phase) * 0.15;
    for (const anemone of anemones) anemone.userData.update(time, anemone.userData.phase);
    for (const pearl of pearlObjects.values()) {
      const { pearl: ball, lid, glint, phase } = pearl.userData;
      ball.position.y = 0.17 + Math.sin(time * 2 + phase) * 0.025;
      lid.rotation.x = -1.05 - Math.sin(time * 1.3 + phase) * 0.15;
      glint.scale.setScalar(0.05 + Math.pow(Math.max(0, Math.sin(time * 2.2 + phase)), 12) * 0.4);
    }
    ringMaterial.opacity = 0.25 + Math.sin(time * 3) * 0.12;

    for (const [i, layer] of caustics.entries()) {
      const dir = i === 0 ? 1 : -1;
      layer.material.map.offset.set(time * 0.018 * dir, time * 0.011 + Math.sin(time * 0.4 + i) * 0.03);
    }
    for (const beam of beams) beam.material.opacity = 0.07 + Math.sin(time * 0.6 + beam.userData.phase) * 0.04;

    for (const f of fish) {
      const lap = f.userData.lap;
      const a = lap.phase + time * lap.speed;
      const x = Math.cos(a) * lap.rx;
      const z = Math.sin(a) * lap.rz;
      f.position.set(x, lap.height + Math.sin(time * 1.5 + lap.phase) * 0.08, z);
      // Heading along the lap.
      const dx = -Math.sin(a) * lap.rx * Math.sign(lap.speed);
      const dz = Math.cos(a) * lap.rz * Math.sign(lap.speed);
      f.rotation.y = Math.atan2(dx, dz);
      f.userData.tail.rotation.y = Math.sin(time * 12 + lap.phase) * 0.5;
    }

    bubbleState.forEach((b, i) => {
      b.y += b.speed * dt;
      if (b.y > 6) b.y = 0;
      dummy.position.set(b.x + Math.sin(time + i) * 0.1, b.y, b.z);
      dummy.scale.setScalar(b.size);
      dummy.updateMatrix();
      bubbles.setMatrixAt(i, dummy.matrix);
    });
    bubbles.instanceMatrix.needsUpdate = true;
    updateParticles(dt);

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
      const octopus = baby.group;
      const from = octopus.position.clone();
      const to = toWorld(cell);
      octopus.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
      rings.forEach((r) => (r.visible = false));
      baby.state.swimming = true;
      idle = 0;
      return tween(MOVE_SECONDS, (p) => {
        octopus.position.lerpVectors(from, to, p);
        octopus.position.y = Math.sin(p * Math.PI) * 0.15;
      }).then(() => {
        baby.state.swimming = false;
        idle = 0;
        placeRings(cell);
      });
    },

    // Bumps into the wall in `direction`: the octopus squashes and sees stars,
    // the wall wobbles and flashes red for a moment.
    bump(cell, direction) {
      const d = DIRECTIONS[direction];
      const octopus = baby.group;
      const from = octopus.position.clone();
      octopus.rotation.y = Math.atan2(d.x, d.z);
      idle = 0;
      const wall = wallIndex.get(`${cell.x},${cell.z},${direction}`);
      const flash = new THREE.Color(0xff3b3b);
      let bumped = false;
      return tween(BUMP_SECONDS + 0.15, (p) => {
        const q = Math.min(1, p * 1.5);
        const push = Math.sin(q * Math.PI) * 0.28;
        octopus.position.set(from.x + d.x * push, from.y, from.z + d.z * push);
        if (!bumped && q >= 0.5) {
          bumped = true;
          baby.bump();
          const contact = from.clone().add(new THREE.Vector3(d.x * 0.45, 0.4, d.z * 0.45));
          spawn(textures.bubble, contact, { count: 5, speed: 0.6, up: 0.6, life: 0.7, size: 0.12 });
        }
        if (wall) {
          wall.mesh.setColorAt(wall.index, p < 1 ? flash.clone().lerp(wall.color, p * 0.6) : wall.color);
          wall.mesh.instanceColor.needsUpdate = true;
          placeWall(wall, p < 1 ? Math.sin(p * Math.PI * 6) * 0.03 * (1 - p) : 0);
        }
      });
    },

    // The pearl sparkles and flies up to `target`, a screen point (-1..1) such as
    // the pearl counter; the shell closes behind it.
    collectPearl(cell, target) {
      const pearl = pearlObjects.get(`${cell.x},${cell.z}`);
      if (!pearl) return Promise.resolve();
      pearlObjects.delete(`${cell.x},${cell.z}`);
      const { pearl: ball, lid, glint } = pearl.userData;
      const startLid = lid.rotation.x;
      const from = new THREE.Vector3();
      ball.getWorldPosition(from);
      scene.attach(ball);
      glint.scale.setScalar(0.3);
      spawn(textures.sparkle, from, { count: 8, speed: 0.9, up: 0.5, life: 0.6, size: 0.25, additive: true });

      let to;
      if (target) {
        const ray = new THREE.Vector3(target.x, target.y, 0.5).unproject(camera).sub(camera.position).normalize();
        to = camera.position.clone().addScaledVector(ray, cameraDistance * 0.3);
      } else {
        to = from.clone().add(new THREE.Vector3(0, 1.5, 0));
      }
      const middle = from.clone().lerp(to, 0.3).add(new THREE.Vector3(0, 1.2, 0));
      const curve = new THREE.QuadraticBezierCurve3(from, middle, to);
      const endScale = target ? 0.6 : 0.1;
      ball.material.emissive.set(0xb8b0d0); // glows while it flies
      let trail = 0;
      return tween(PEARL_FLIGHT_SECONDS, (p) => {
        const e = ease(p);
        curve.getPoint(e, ball.position);
        // Grows a little on the way up, then shrinks into the counter.
        ball.scale.setScalar(THREE.MathUtils.lerp(1.3, endScale, e) + Math.sin(p * Math.PI) * 0.8);
        lid.rotation.x = THREE.MathUtils.lerp(startLid, 0, Math.min(1, p * 2));
        if (p > trail) {
          trail += 0.12;
          spawn(textures.sparkle, ball.position, { count: 1, speed: 0.05, up: 0.05, life: 0.35, size: 0.16 * ball.scale.x, additive: true });
        }
      }).then(() => {
        scene.remove(ball);
        if (target) spawn(textures.sparkle, to, { count: 5, speed: 0.25, up: 0.2, life: 0.4, size: 0.12, additive: true });
      });
    },

    // The little one swims into its mother's arms; hearts and bubbles burst out.
    celebrate() {
      celebrating = true;
      rings.forEach((r) => (r.visible = false));
      const from = baby.group.position.clone();
      const to = mama.group.position.clone().add(new THREE.Vector3(0, 0.08, 0.26));
      baby.state.happy = true;
      mama.state.happy = true;
      mama.state.wave = 0;
      tween(0.35, (p) => {
        baby.group.position.lerpVectors(from, to, ease(p));
        baby.group.rotation.y = turnTowards(baby.group.rotation.y, 0, p);
        mama.group.rotation.y = turnTowards(mama.group.rotation.y, 0, p);
        mama.state.hug = ease(p);
      });
      const heartAt = mama.group.position.clone().add(new THREE.Vector3(0, 0.9, 0.3));
      spawn(textures.heart, heartAt, { count: 10, speed: 1.1, up: 1.2, life: 1.4, size: 0.3, gravity: 0.6 });
      spawn(textures.bubble, heartAt, { count: 8, speed: 0.7, up: 1.4, life: 1.6, size: 0.16 });
      let n = 0;
      const more = () => {
        if (!celebrating || n++ > 6) return;
        spawn(textures.heart, heartAt.clone().add(new THREE.Vector3((random() - 0.5) * 0.6, 0.2, 0)), { count: 1, speed: 0.1, up: 0.8, life: 1.2, size: 0.24 });
        tween(0.25, () => {}).then(more);
      };
      tween(0.4, () => {}).then(more);
    },

    dispose() {
      celebrating = false;
      renderer.setAnimationLoop(null);
      timer.dispose();
      observer.disconnect();
      for (const t of tweens) t.resolve();
      tweens.clear();
      scene.traverse((object) => {
        object.geometry?.dispose();
        if (object.material) [].concat(object.material).forEach((m) => m.dispose());
      });
      caustics.forEach((layer) => layer.material.map.dispose());
      Object.values(textures).forEach((texture) => texture.dispose());
      renderer.dispose();
    },
  };
}
