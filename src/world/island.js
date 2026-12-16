// The island: beach, grass, trees, flowers, a jetty, the park's paths and the
// animals' stands. Where everything goes is planned in parkLayout.js.
import * as THREE from 'three';
import { createGrownUpAnimal } from './models.js';
import { loadModel } from './assets.js';
import { mergeByMaterial } from './merge.js';
import { decorateStand, setStandGlow } from './standDecor.js';
import { createLamps } from './lamps.js';
import { createPark } from './park.js';
import {
  BEACH_RADIUS,
  ISLAND_RADIUS,
  JETTY_ANGLE,
  LOOP_RADIUS,
  PATH_WIDTH,
  PLAZA_RADIUS,
  compass,
  createPathGraph,
  placeStands,
} from './parkLayout.js';

const materials = new Map();
function material(color) {
  if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9 }));
  return materials.get(color);
}

// The awnings glow warmly in the evening, as if lit by the lanterns.
const AWNING_GLOW = new THREE.Color(0xffb060);
const awningMaterials = new Map();
function awningMaterial(color) {
  if (!awningMaterials.has(color)) {
    // The glow keeps the awning's own colour, warmed a little.
    const emissive = new THREE.Color(color).lerp(AWNING_GLOW, 0.35);
    awningMaterials.set(color, new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9, side: THREE.DoubleSide, emissive, emissiveIntensity: 0 }));
  }
  return awningMaterials.get(color);
}

function shaded(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function box(width, height, depth, color, [x, y, z]) {
  const mesh = shaded(new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material(color)));
  mesh.position.set(x, y, z);
  return mesh;
}

// Small deterministic random generator, so the island looks the same on every visit.
function seededRandom(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- Stands -----------------------------------------------------------------

const WOOD = 0xc08850;
const WOOD_LIGHT = 0xe2b27a;
const WOOD_DARK = 0x8a5a33;

function createStandFrame({ roofColor, stripeColor = 0xfff8ec, pool }) {
  const frame = new THREE.Group();

  // Counter with a coloured stripe on the front.
  frame.add(box(2.6, 0.9, 0.8, WOOD, [0, 0.45, 0.6]));
  frame.add(box(2.8, 0.08, 0.95, WOOD_LIGHT, [0, 0.94, 0.6]));
  frame.add(box(2.62, 0.22, 0.04, roofColor, [0, 0.62, 1.01]));
  for (const x of [-0.85, 0, 0.85]) frame.add(box(0.06, 0.9, 0.04, WOOD_DARK, [x, 0.45, 1.01]));

  for (const [x, z] of [[-1.25, 0.95], [1.25, 0.95], [-1.25, -1], [1.25, -1]]) {
    const height = z > 0 ? 2.55 : 3.0;
    const post = shaded(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, height, 6), material(WOOD_DARK)));
    post.position.set(x, height / 2, z);
    frame.add(post);
  }

  // Striped awning, sloping down to the front, with a scalloped edge.
  const stripes = 7;
  const width = 3;
  const slope = Math.atan2(0.5, 2.3);
  for (let i = 0; i < stripes; i++) {
    const color = i % 2 === 0 ? roofColor : stripeColor;
    const stripe = box(width / stripes, 0.06, 2.45, color, [-width / 2 + (i + 0.5) * (width / stripes), 2.82, -0.02]);
    stripe.material = awningMaterial(color);
    stripe.rotation.x = slope;
    // The awning casts no shadow, so the animal underneath stays bright.
    stripe.castShadow = false;
    frame.add(stripe);
    // Half discs that hang down from the front edge.
    const flap = new THREE.Mesh(new THREE.CircleGeometry(width / stripes / 2, 8, Math.PI, Math.PI), awningMaterial(color));
    flap.position.set(-width / 2 + (i + 0.5) * (width / stripes), 2.56, 1.19);
    frame.add(flap);
  }

  // The sign on the roof comes with the decoration (standDecor.js).

  if (pool) {
    // A wooden tub of sea water for the octopus.
    const tub = shaded(new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.75, 1.05, 12), material(WOOD)));
    tub.position.set(0, 0.525, -0.35);
    frame.add(tub);
    for (const y of [0.25, 0.85]) {
      const hoop = shaded(new THREE.Mesh(new THREE.TorusGeometry(0.8 - y * 0.05, 0.035, 4, 16), material(WOOD_DARK)));
      hoop.rotation.x = Math.PI / 2;
      hoop.position.set(0, y, -0.35);
      frame.add(hoop);
    }
    const water = new THREE.Mesh(new THREE.CircleGeometry(0.75, 12), material(0x52c7e0));
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, 1.06, -0.35);
    frame.add(water);
  } else {
    // A small step, so the animal looks over the counter.
    frame.add(box(1.6, 0.35, 1.1, WOOD_DARK, [0, 0.175, -0.3]));
  }
  return frame;
}

const STAND_HIT_BOX = new THREE.BoxGeometry(2.8, 3.2, 2.2);

function createStand(stand, now) {
  const { id } = stand;
  const position = new THREE.Vector3(stand.position.x, 0, stand.position.z);
  const object = new THREE.Group();
  object.userData.standId = id;
  object.position.copy(position);
  // Every stand faces the plaza, so the camera sees it from the front (cameraRig.js).
  object.rotation.y = stand.rotationY;

  const frame = createStandFrame(stand);
  const decor = decorateStand(id, frame, { now });
  const moving = new Set();
  for (const part of decor.moving) part.traverse((child) => moving.add(child));
  for (const mesh of mergeByMaterial(frame, { filter: (mesh) => !moving.has(mesh) })) object.add(mesh);
  for (const part of decor.moving) object.add(part);

  // An invisible box over the whole stand, so a tap through the gap between
  // counter and awning still counts (raycasts ignore `visible`).
  const hitArea = new THREE.Mesh(STAND_HIT_BOX, material(0xffffff));
  hitArea.position.set(0, 1.6, 0);
  hitArea.visible = false;
  object.add(hitArea);

  const animal = createGrownUpAnimal(id);
  animal.object.position.set(0, stand.animalHeight ?? 0.35, -0.3);
  object.add(animal.object);

  object.updateMatrixWorld(true);
  const toWorld = (point) => point.clone().applyMatrix4(object.matrixWorld);
  const lights = {
    lanterns: decor.lanterns.map(toWorld),
    bulbs: decor.halos.map(({ position: p, color }) => ({ position: toWorld(p), color })),
    pool: toWorld(new THREE.Vector3(0, 0, 1.7)),
    // Where a warm evening light hangs when the avatar is near (see world.js).
    lamp: toWorld(new THREE.Vector3(0, 2.6, 1.8)),
  };
  return {
    id,
    angle: stand.angle,
    object,
    animal,
    decor,
    lights,
    // Where the avatar stops: in front of the counter.
    visitPoint: new THREE.Vector3(stand.visitPoint.x, 0, stand.visitPoint.z),
    lookAt: position.clone(),
  };
}

// --- Decoration -------------------------------------------------------------

// Kenney's Nature Kit is teal and metallic; these colours fit a sunny island.
const NATURE_COLORS = {
  leafsGreen: 0x5cbf4a,
  leafsDark: 0x3f9a3c,
  grass: 0x6cc24f,
  woodBark: 0x9a6338,
  woodInner: 0xf0d4a8,
  stone: 0xc9c4bc,
  colorRed: 0xf0525a,
  colorYellow: 0xffc93c,
  colorPurple: 0xb07cff,
  _defaultMat: 0xfaf3e6,
};

function recolorNature(gltf) {
  gltf.scene.traverse((object) => {
    if (!object.isMesh) return;
    const color = NATURE_COLORS[object.material.name];
    if (color !== undefined) object.material.color.setHex(color);
    object.material.flatShading = true;
  });
}

function nature(name) {
  return `nature/${name}.glb`;
}

const TREES = ['tree_default', 'tree_oak', 'tree_fat', 'tree_detailed'];
const FLOWERS = ['flower_redA', 'flower_yellowB', 'flower_purpleA'];

// Procedural tree, shown until the Nature Kit trees have loaded.
function createPlaceholderTree(random) {
  const tree = new THREE.Group();
  const height = 1 + random() * 0.6;
  const trunk = shaded(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, height, 6), material(0x7a5230)));
  trunk.position.y = height / 2;
  const crown = shaded(new THREE.Mesh(new THREE.IcosahedronGeometry(0.7 + random() * 0.3, 0), material(0x4f9d4a)));
  crown.position.y = height + 0.5;
  tree.add(trunk, crown);
  return tree;
}

function polar(angle, distance, y = 0) {
  return new THREE.Vector3(Math.cos(angle) * distance, y, Math.sin(angle) * distance);
}

function distanceToSegment(point, a, b) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.z - a.z) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(point.x - (a.x + dx * t), point.z - (a.z + dz * t));
}

// Plans where trees, bushes, flowers and stones go. Each item names a Nature Kit model.
function planDecoration(random, { stands, graph, keepClear, jetty, lampPosts }) {
  const items = [];
  const taken = [];
  // Keep the stands, the space in front of them and the paths clear.
  const segments = graph.edges.map(({ a, b }) => [graph.nodes[a], graph.nodes[b]]);
  const nearPath = (point, gap) => segments.some(([a, b]) => distanceToSegment(point, a, b) < PATH_WIDTH / 2 + gap);
  const nearLoop = (point, gap) => Math.abs(Math.hypot(point.x, point.z) - LOOP_RADIUS) < PATH_WIDTH / 2 + gap;
  const free = (point, gap, pathGap = 0.6) =>
    !stands.some((s) => s.lookAt.distanceTo(point) < 3.8 || s.visitPoint.distanceTo(point) < 2.2) &&
    !nearPath(point, pathGap) &&
    !nearLoop(point, pathGap) &&
    !keepClear.some((spot) => Math.hypot(point.x - spot.x, point.z - spot.z) < spot.radius) &&
    jetty.distanceTo(point) > 3 &&
    !lampPosts.some((p) => p.distanceTo(point) < 1.2) &&
    !taken.some((p) => p.distanceTo(point) < gap);
  const add = (name, point, scale, shadow = true) => {
    taken.push(point);
    items.push({ path: nature(name), position: point, rotation: random() * Math.PI * 2, scale, shadow });
  };

  // Trees grow outside the round path: in a ring near the shore and between
  // the stands. Inside the round path the meadow stays open, so the camera
  // always sees across it.
  let tries = 0;
  while (items.length < 24 && tries++ < 800) {
    const point = polar(random() * Math.PI * 2, LOOP_RADIUS + 2.4 + random() * (ISLAND_RADIUS - LOOP_RADIUS - 3.2));
    if (!free(point, 3, 1.4)) continue;
    add(TREES[Math.floor(random() * TREES.length)], point, 2.3 + random() * 0.7);
    // These trees may stand between the camera and the avatar, so they can fade.
    items.at(-1).fades = true;
  }
  const trees = items.length;

  // Palms on the beach. They stand beyond where the avatar can walk, so they
  // never hide it and are merged with the rest.
  for (let i = 0; i < 7; i++) {
    const point = polar((i / 7) * Math.PI * 2 + 0.4 + random() * 0.3, ISLAND_RADIUS + 0.6);
    if (free(point, 2)) add(random() < 0.5 ? 'tree_palmDetailedTall' : 'tree_palmShort', point, 2.6 + random() * 0.4);
  }

  // Bushes, stumps and mushrooms between the trees, a few on the meadow too.
  const extras = ['plant_bushDetailed', 'plant_bushDetailed', 'plant_bushLarge', 'mushroom_redGroup', 'stump_round', 'log'];
  tries = 0;
  while (items.length < trees + 26 && tries++ < 800) {
    const point = polar(random() * Math.PI * 2, PLAZA_RADIUS + 2 + random() * (ISLAND_RADIUS - PLAZA_RADIUS - 2.5));
    if (!free(point, 1.6)) continue;
    add(extras[Math.floor(random() * extras.length)], point, 1.5 + random() * 0.6);
  }

  // Flower patches, also on the open meadow: small and walkable.
  for (let patch = 0; patch < 34; patch++) {
    const centre = polar(random() * Math.PI * 2, PLAZA_RADIUS + 1 + random() * (ISLAND_RADIUS - PLAZA_RADIUS - 2));
    if (!free(centre, 1, 0.9)) continue;
    const kind = FLOWERS[patch % FLOWERS.length];
    for (let i = 0; i < 3 + Math.floor(random() * 3); i++) {
      const point = centre.clone().add(new THREE.Vector3((random() - 0.5) * 1.4, 0, (random() - 0.5) * 1.4));
      items.push({ path: nature(kind), position: point, rotation: random() * Math.PI * 2, scale: 1.2 + random() * 0.4, shadow: false });
    }
  }

  // Stones on the beach and lily pads on the water.
  for (let i = 0; i < 12; i++) {
    const point = polar(random() * Math.PI * 2, ISLAND_RADIUS + 0.5 + random() * 1.2);
    if (!free(point, 1)) continue;
    add(random() < 0.4 ? 'stone_largeA' : random() < 0.5 ? 'stone_smallA' : 'stone_smallC', point, 1.2 + random() * 0.8);
  }
  for (let i = 0; i < 8; i++) {
    const point = polar(random() * Math.PI * 2, BEACH_RADIUS + 2.5 + random() * 4, -0.2);
    items.push({ path: nature('lily_large'), position: point, rotation: random() * Math.PI * 2, scale: 3, shadow: false });
  }
  return items;
}

// A tree that turns see-through while it stands between the camera and the avatar.
function createFadingTree(position) {
  const holder = new THREE.Group();
  holder.position.copy(position);
  let materials = [];
  return {
    holder,
    opacity: 1,
    setModel(model) {
      holder.clear();
      holder.add(model);
      materials = [];
      model.traverse((object) => {
        if (!object.isMesh) return;
        object.material = object.material.clone();
        materials.push(object.material);
      });
    },
    setOpacity(opacity) {
      this.opacity = opacity;
      for (const material of materials) {
        material.opacity = opacity;
        if (material.transparent !== opacity < 1) {
          material.transparent = opacity < 1;
          material.depthWrite = opacity === 1;
          material.needsUpdate = true;
        }
      }
    },
  };
}

// Loads all decoration models. Trees stay single objects so they can fade;
// everything else is merged into a few meshes.
async function placeDecoration(scene, items, trees) {
  const paths = [...new Set(items.map((item) => item.path))];
  const loaded = await Promise.allSettled(paths.map((path) => loadModel(path, recolorNature)));
  const models = new Map(paths.map((path, i) => [path, loaded[i].status === 'fulfilled' ? loaded[i].value : null]));
  if ([...models.values()].some((gltf) => !gltf)) {
    console.warn('Some decoration models did not load; keeping the placeholder trees.');
    return;
  }

  const copyOf = (item) => {
    const copy = models.get(item.path).scene.clone();
    copy.rotation.y = item.rotation;
    copy.scale.setScalar(item.scale);
    return copy;
  };
  items.forEach((item) => {
    if (item.tree) trees[item.tree - 1].setModel(copyOf(item));
  });

  for (const shadow of [true, false]) {
    const root = new THREE.Group();
    for (const item of items.filter((i) => !i.tree && i.shadow === shadow)) {
      const copy = copyOf(item);
      copy.position.copy(item.position);
      root.add(copy);
    }
    for (const mesh of mergeByMaterial(root, { castShadow: shadow })) scene.add(mesh);
  }
}

const segmentPoint = new THREE.Vector3();
const segment = new THREE.Line3();
const segmentStart = new THREE.Vector3();
const segmentEnd = new THREE.Vector3();

// Fades trees that hide the avatar from the camera.
function fadeTrees(trees, camera, avatar, dt) {
  segment.set(segmentStart.copy(camera).setY(0), segmentEnd.copy(avatar).setY(0));
  for (const tree of trees) {
    // Also trees right next to the avatar count: their crowns still cover it.
    const t = segment.closestPointToPointParameter(tree.holder.position, false);
    segment.at(t, segmentPoint);
    const hides = t > 0.05 && t < 1.06 && segmentPoint.distanceTo(tree.holder.position) < 2.2;
    const target = hides ? 0.3 : 1;
    const next = THREE.MathUtils.damp(tree.opacity, target, 8, dt);
    const opacity = Math.abs(next - target) < 0.02 ? target : next;
    if (opacity !== tree.opacity) tree.setOpacity(opacity);
  }
}

// Lighter and darker patches on the grass, so the meadow does not look flat.
function createGrassPatches(random) {
  const root = new THREE.Group();
  for (let i = 0; i < 40; i++) {
    const point = polar(random() * Math.PI * 2, random() * (ISLAND_RADIUS - 1.5), 0.005 + i * 0.0003);
    const patch = new THREE.Mesh(new THREE.CircleGeometry(0.8 + random() * 1.6, 7), material(random() < 0.6 ? 0x8fd472 : 0x86cf6a));
    patch.rotation.set(-Math.PI / 2, 0, random() * Math.PI);
    patch.scale.set(1, 0.6 + random() * 0.4, 1);
    patch.position.copy(point);
    root.add(patch);
  }
  return mergeByMaterial(root, { castShadow: false });
}

// A small wooden jetty that leads from the beach into the sea.
function createJetty(angle) {
  const root = new THREE.Group();
  const length = 6;
  for (let i = 0; i < 14; i++) {
    const plank = box(1.5, 0.08, 0.38, i % 3 === 0 ? WOOD_LIGHT : WOOD, [0, 0.05, -i * 0.43]);
    plank.rotation.y = (i % 2 ? 1 : -1) * 0.02;
    root.add(plank);
  }
  for (let i = 0; i < 4; i++) {
    for (const side of [-1, 1]) {
      const post = shaded(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.2, 6), material(WOOD_DARK)));
      post.position.set(side * 0.72, -0.25, -i * (length / 3));
      root.add(post);
    }
  }
  const jetty = new THREE.Group();
  for (const mesh of mergeByMaterial(root)) jetty.add(mesh);
  const { x, z } = compass(angle, BEACH_RADIUS - 1.2);
  const start = new THREE.Vector3(x, -0.05, z);
  jetty.position.copy(start);
  // Point the jetty away from the island centre.
  jetty.rotation.y = Math.atan2(-start.x, -start.z);
  return { jetty, start };
}

function onGround(angle, distance, sideways = 0) {
  const point = compass(angle, distance);
  const side = compass(angle + 90, sideways);
  return new THREE.Vector3(point.x + side.x, 0, point.z + side.z);
}

// Lamp posts beside each stand's path, around the plaza, along the way to the
// jetty and on the jetty itself.
function planLampPosts(stands, jetty) {
  const posts = stands.map((stand) => onGround(stand.angle, LOOP_RADIUS + 1.15, 1.05));
  // One beside each bench on the plaza.
  for (const angle of [45, 135, 225, 315]) posts.push(onGround(angle + 17, PLAZA_RADIUS + 0.7));
  for (const side of [-1, 1]) posts.push(onGround(JETTY_ANGLE, 13.2, side * 1.1));
  jetty.updateMatrixWorld(true);
  for (const local of [new THREE.Vector3(0.6, 0.09, -0.3), new THREE.Vector3(-0.6, 0.09, -5.3)]) {
    posts.push(local.applyMatrix4(jetty.matrixWorld));
  }
  return posts;
}

// `now()` gives the current date and time (the rooster's clock shows it).
export function createIsland(scene, { now = () => new Date() } = {}) {
  const beach = new THREE.Mesh(new THREE.CylinderGeometry(BEACH_RADIUS, BEACH_RADIUS + 1, 0.6, 64), material(0xf5dca6));
  beach.position.y = -0.35;
  beach.receiveShadow = true;

  const ground = new THREE.Mesh(new THREE.CylinderGeometry(ISLAND_RADIUS, ISLAND_RADIUS + 0.5, 0.6, 64), material(0x7ccb62));
  ground.position.y = -0.3;
  ground.receiveShadow = true;

  scene.add(beach, ground);

  const random = seededRandom(7);
  for (const mesh of createGrassPatches(random)) scene.add(mesh);

  const layout = placeStands();
  const graph = createPathGraph(layout);
  const stands = layout.map((stand) => createStand(stand, now));
  for (const stand of stands) scene.add(stand.object);

  const park = createPark({ graph, stands: layout, random });
  for (const object of park.objects) scene.add(object);

  const { jetty, start: jettyStart } = createJetty(JETTY_ANGLE);
  scene.add(jetty);

  const lampPosts = planLampPosts(stands, jetty);
  const lamps = createLamps();
  for (const position of lampPosts) lamps.addPost(position);
  for (const stand of stands) {
    for (const lantern of stand.lights.lanterns) lamps.addLantern(lantern);
    for (const bulb of stand.lights.bulbs) lamps.addBulb(bulb.position, bulb.color);
    lamps.addPool(stand.lights.pool, 2.2);
  }
  lamps.build(scene);

  const items = planDecoration(random, { stands, graph, keepClear: park.keepClear, jetty: jettyStart, lampPosts });
  const trees = [];
  for (const item of items) {
    if (!item.fades) continue;
    const tree = createFadingTree(item.position);
    tree.setModel(createPlaceholderTree(random));
    scene.add(tree.holder);
    trees.push(tree);
    item.tree = trees.length;
  }
  placeDecoration(scene, items, trees);

  return {
    ground,
    stands,
    // The paths the avatar walks along (see pathfinding.js).
    graph,
    walkRadius: ISLAND_RADIUS - 1,
    shoreRadius: BEACH_RADIUS,
    // `amount` 0..1: lamps, lanterns and fairy lights switch on in the evening.
    setLightsOn(amount, time) {
      lamps.set(amount, time);
      for (const awning of awningMaterials.values()) awning.emissiveIntensity = amount * 0.3;
      setStandGlow(amount);
    },
    update(dt, time, { cameraPosition, avatarPosition }) {
      for (const stand of stands) {
        stand.animal.update(dt, time);
        stand.decor.update(time);
      }
      park.update(time);
      fadeTrees(trees, cameraPosition, avatarPosition, dt);
    },
  };
}
