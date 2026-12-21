// The island: beach, grass, trees, flowers, a jetty, the park's paths and the
// animals' stands. Where everything goes is planned in parkLayout.js.
import * as THREE from 'three';
import { createGrownUpAnimal } from './models.js';
import { loadModel } from './assets.js';
import { mergeByMaterial } from './merge.js';
import { decorateStand, setStandGlow } from './standDecor.js';
import { createLamps } from './lamps.js';
import { FIREWORKS_DELAY, createStandLock } from './closedStand.js';
import { createFireworks } from './fireworks.js';
import { createStandMedal } from './standMedal.js';
import { createPark } from './park.js';
import {
  BEACH_RADIUS,
  ISLAND_RADIUS,
  JETTY_ANGLE,
  JETTY_HEIGHT,
  JETTY_PLANKS,
  JETTY_PLANK_GAP,
  JETTY_START,
  JETTY_WIDTH,
  WALK_RADIUS,
  compass,
  createPathGraph,
  placeFurniture,
  placeStands,
} from './parkLayout.js';
import { ISLAND_SEED, RANDOM_BEFORE_DECORATION, decorationInputs, planDecoration, seededRandom } from './decorationPlan.js';
import { createObstacleMap, decorationFootprints, jettyWalkway, parkFootprints } from './obstacles.js';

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

// --- Stands -----------------------------------------------------------------

const WOOD = 0xc08850;
const WOOD_LIGHT = 0xe2b27a;
const WOOD_DARK = 0x8a5a33;

function createStandFrame({ roofColor, stripeColor = 0xfff8ec }) {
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

  // A small step, so the animal looks over the counter.
  frame.add(box(1.6, 0.35, 1.1, WOOD_DARK, [0, 0.175, -0.3]));
  return frame;
}

// Only the front of a stand opens it: the opening over the counter with the animal
// in it, and the sign on the roof. Two invisible panels facing the plaza (front =
// +z); a tap on the roof, a post, the back or beside the stand goes through to the
// ground and the avatar walks there. Raycasts hit only their front side, so seen
// from behind a stand is ground too.
const STAND_FRONT_PANEL = new THREE.PlaneGeometry(2.4, 2.5).translate(0, 1.25, 1.06);
// The roof sign (signOnRoof in standDecor.js, centre y 3.5) or the rooster's clock.
const STAND_SIGN_PANEL = new THREE.PlaneGeometry(1.8, 1.0).translate(0, 3.5, -0.5);
const STAND_TAP_MATERIAL = new THREE.MeshBasicMaterial();

// `effects` makes the sparkles and fireworks when a closed stand opens.
function createStand(stand, now, effects) {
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

  // What a tap may hit (raycasts ignore `visible`); see STAND_FRONT_PANEL.
  const tapTargets = [STAND_FRONT_PANEL, STAND_SIGN_PANEL].map((geometry) => {
    const panel = new THREE.Mesh(geometry, STAND_TAP_MATERIAL);
    panel.visible = false;
    object.add(panel);
    return panel;
  });

  // The animal sits in a holder that nods and breathes while it sleeps (closedStand.js).
  const animal = createGrownUpAnimal(id);
  const sleeper = new THREE.Group();
  sleeper.position.set(0, stand.animalHeight ?? 0.35, -0.3);
  sleeper.add(animal.object);
  object.add(sleeper);

  object.updateMatrixWorld(true);
  const colors = [stand.roofColor, stand.stripeColor ?? 0xfff8ec];
  const lock = createStandLock({
    object,
    sleeper,
    animal,
    animalHeight: stand.animalHeight ?? 0.35,
    effects: {
      sparkle: (position) => effects.sparkle(position),
      fireworks: (position) => effects.fireworks(position, colors),
    },
  });

  // The medal hangs at the sign when the current avatar has earned it here (standMedal.js).
  const medal = createStandMedal({ id, object, sparkle: (position) => effects.sparkle(position) });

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
    tapTargets,
    fader: createStandFader(object),
    animal,
    lock,
    medal,
    decor,
    lights,
    // Where the avatar stops: in front of the counter.
    visitPoint: new THREE.Vector3(stand.visitPoint.x, 0, stand.visitPoint.z),
    lookAt: position.clone(),
  };
}

// A stand turns see-through while it hides the avatar, like the trees. Its
// materials are shared with other stands and changed by the evening light, so
// while it is faded its meshes get copies that follow the shared ones each frame.
function createStandFader(object) {
  let swapped = []; // [mesh, original, copy]
  const fader = {
    opacity: 1,
    setOpacity(opacity) {
      fader.opacity = opacity;
      if (opacity === 1) {
        for (const [mesh, original] of swapped) mesh.material = original;
        swapped = [];
        return;
      }
      if (!swapped.length) {
        object.traverse((mesh) => {
          if (!mesh.isMesh || Array.isArray(mesh.material) || !mesh.visible) return;
          swapped.push([mesh, mesh.material, mesh.material.clone()]);
          mesh.material = swapped.at(-1)[2];
        });
      }
      fader.sync();
    },
    // Copies what the evening light changed on the shared materials.
    sync() {
      for (const [, original, copy] of swapped) {
        const wasTransparent = copy.transparent;
        copy.copy(original);
        copy.opacity = original.opacity * fader.opacity;
        copy.transparent = true;
        copy.depthWrite = false;
        if (!wasTransparent) copy.needsUpdate = true;
      }
    },
  };
  return fader;
}

// Fades the stands that hide the avatar from the camera, except `keep` (the
// stand the camera looks at on a look-over). Only stands clearly in front of the
// avatar count: the one it visits stands behind it.
function fadeStands(stands, camera, avatar, keep, dt) {
  segment.set(segmentStart.copy(camera).setY(0), segmentEnd.copy(avatar).setY(0));
  for (const stand of stands) {
    const centre = stand.object.position;
    const t = segment.closestPointToPointParameter(centre, false);
    segment.at(t, segmentPoint);
    const hides = stand !== keep && t > 0.05 && t < 0.97 && segmentPoint.distanceTo(centre) < 1.9;
    const target = hides ? 0.35 : 1;
    const { fader } = stand;
    const next = THREE.MathUtils.damp(fader.opacity, target, 8, dt);
    const opacity = Math.abs(next - target) < 0.02 ? target : next;
    if (opacity !== fader.opacity) fader.setOpacity(opacity);
    else if (opacity < 1) fader.sync();
  }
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

// A tree (or the welcome arch) that turns see-through while it stands between the
// camera and the avatar.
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
  for (let i = 0; i < JETTY_PLANKS; i++) {
    const plank = box(JETTY_WIDTH, 0.08, 0.38, i % 3 === 0 ? WOOD_LIGHT : WOOD, [0, 0.05, -i * JETTY_PLANK_GAP]);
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
  const { x, z } = compass(angle, JETTY_START);
  jetty.position.set(x, JETTY_HEIGHT, z);
  // Point the jetty away from the island centre (see onJetty in parkLayout.js).
  jetty.rotation.y = Math.atan2(-x, -z);
  return jetty;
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

  // The grass patches and the flower beds take their random numbers from
  // here, the decoration from its own sequence (see decorationPlan.js).
  const random = seededRandom(ISLAND_SEED);
  for (const mesh of createGrassPatches(random)) scene.add(mesh);

  const layout = placeStands();
  const graph = createPathGraph(layout);
  const furniture = placeFurniture(layout);
  // Sparkles and fireworks for a stand that opens; `onFirework` plays the sound.
  const fireworks = createFireworks(scene);
  let onFirework = null;
  const effects = {
    sparkle: (position) => fireworks.sparkle(position),
    fireworks: (position, colors) => fireworks.launch(position, colors, { delay: FIREWORKS_DELAY, onLaunch: () => onFirework?.() }),
  };
  const stands = layout.map((stand) => createStand(stand, now, effects));
  for (const stand of stands) scene.add(stand.object);

  const park = createPark({ graph, furniture, random });
  for (const object of park.objects) scene.add(object);

  scene.add(createJetty(JETTY_ANGLE));

  const lamps = createLamps();
  for (const { x, y, z } of furniture.lampPosts) lamps.addPost(new THREE.Vector3(x, y, z));
  for (const stand of stands) {
    for (const lantern of stand.lights.lanterns) lamps.addLantern(lantern);
    for (const bulb of stand.lights.bulbs) lamps.addBulb(bulb.position, bulb.color);
    lamps.addPool(stand.lights.pool, 2.2);
  }
  lamps.build(scene);

  const decorationRandom = seededRandom(ISLAND_SEED, RANDOM_BEFORE_DECORATION);
  const items = planDecoration(decorationRandom, decorationInputs(layout));
  const trees = [];
  for (const item of items) {
    if (!item.fades) continue;
    const tree = createFadingTree(item.position);
    tree.setModel(createPlaceholderTree(decorationRandom));
    scene.add(tree.holder);
    trees.push(tree);
    item.tree = trees.length;
  }
  placeDecoration(scene, items, trees);

  const arch = createFadingTree(park.arch.position);
  arch.holder.rotation.y = park.arch.rotationY;
  arch.setModel(park.arch.model);
  scene.add(arch.holder);
  trees.push(arch);

  // What the avatar walks around (see obstacles.js).
  const obstacles = createObstacleMap([...parkFootprints(layout, furniture), ...decorationFootprints(items)], {
    walkRadius: WALK_RADIUS,
    walkways: [jettyWalkway()],
  });

  return {
    stands,
    // The paths the avatar walks along (see pathfinding.js).
    graph,
    obstacles,
    // The invisible tap targets over the pictures on the signposts.
    signTargets: park.signTargets,
    wiggleSign: park.wiggleSign,
    shoreRadius: BEACH_RADIUS,
    // `amount` 0..1: lamps, lanterns and fairy lights switch on in the evening.
    setLightsOn(amount, time) {
      lamps.set(amount, time);
      for (const awning of awningMaterials.values()) awning.emissiveIntensity = amount * 0.3;
      setStandGlow(amount);
    },
    // Closes or opens stand `id` (challenge mode). With `celebrate`, a closed stand
    // opens with sparkles, a waking animal and fireworks; otherwise it changes at once.
    setStandOpen(id, open, { celebrate = false } = {}) {
      const stand = stands.find((s) => s.id === id);
      if (!stand || stand.lock.closed === !open) return;
      if (open && celebrate) stand.lock.celebrateOpening();
      else stand.lock.setClosed(!open);
    },
    // Hangs the medal at stand `id` or takes it down. With `celebrate`, a new medal
    // pops onto its sign with sparkles. A closed stand shows no medal: the padlock has its sign.
    setStandMedal(id, shown, { celebrate = false } = {}) {
      stands.find((s) => s.id === id)?.medal.setShown(shown, { celebrate });
    },
    isStandClosed(id) {
      return Boolean(stands.find((s) => s.id === id)?.lock.closed);
    },
    // Called as each firework rocket goes up.
    setOnFirework(callback) {
      onFirework = callback;
    },
    // How many pixels one world unit at distance 1 takes up (for the firework's points).
    setPointScale(pixels) {
      fireworks.setPointScale(pixels);
    },
    // `lookedAt` is the stand of a look-over, which never fades.
    update(dt, time, { cameraPosition, avatarPosition, lookedAt = null }) {
      for (const stand of stands) {
        // The lock runs the animal: asleep while closed, awake when open.
        stand.lock.update(dt, time);
        stand.decor.update(time);
        stand.medal.update(dt, time, stand.lock.covered);
      }
      fireworks.update(dt, time);
      park.update(time);
      fadeTrees(trees, cameraPosition, avatarPosition, dt);
      fadeStands(stands, cameraPosition, avatarPosition, lookedAt, dt);
    },
  };
}
