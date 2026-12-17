// The theme-park parts of the island: sandy paths, the paved plaza with its
// fountain, signposts with animal pictures at the forks, benches, flower beds
// and the welcome arch by the jetty. Everything static is merged into a few
// meshes (see merge.js).
import * as THREE from 'three';
import { mergeByMaterial } from './merge.js';
import { bunting, picture } from './standDecor.js';
import { FOUNTAIN_RADIUS, LOOP_RADIUS, OUTER_LOOP_RADIUS, PATH_WIDTH, PLAZA_RADIUS, compass } from './parkLayout.js';

const PATH_COLOR = 0xecd9ae;
const PATH_EDGE = 0xcdb488;
const PLAZA_COLOR = 0xf0e6d2;
const STONE = 0xd9d2c5;
const WOOD = 0xc08850;
const WOOD_DARK = 0x8a5a33;

const materials = new Map();
function material(color) {
  if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9 }));
  return materials.get(color);
}

function mesh(geometry, color, [x, y, z] = [0, 0, 0], shadow = true) {
  const result = new THREE.Mesh(geometry, material(color));
  result.position.set(x, y, z);
  result.castShadow = shadow;
  result.receiveShadow = true;
  return result;
}

const box = (w, h, d, color, at, shadow) => mesh(new THREE.BoxGeometry(w, h, d), color, at, shadow);
const rod = (radius, length, color, at) => mesh(new THREE.CylinderGeometry(radius, radius, length, 6), color, at);

// A flat piece of ground lying at height `y`.
function flat(geometry, color, x, y, z) {
  geometry.rotateX(-Math.PI / 2);
  return mesh(geometry, color, [x, y, z], false);
}

// --- Paths --------------------------------------------------------------------

// A straight strip of path from `a` to `b`, with round ends.
function pathStrip(root, a, b, width, color, y) {
  const length = Math.hypot(b.x - a.x, b.z - a.z);
  const strip = flat(new THREE.PlaneGeometry(width, length), color, (a.x + b.x) / 2, y, (a.z + b.z) / 2);
  strip.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
  root.add(strip);
  for (const end of [a, b]) root.add(flat(new THREE.CircleGeometry(width / 2, 14), color, end.x, y, end.z));
}

function addPaths(root, graph) {
  // The sand sits just above the grass patches; its edge a little lower.
  const top = 0.028;
  const edge = 0.02;
  for (const radius of [LOOP_RADIUS, OUTER_LOOP_RADIUS]) {
    root.add(flat(new THREE.RingGeometry(radius - PATH_WIDTH / 2, radius + PATH_WIDTH / 2, 160), PATH_COLOR, 0, top, 0));
    root.add(flat(new THREE.RingGeometry(radius - PATH_WIDTH / 2 - 0.15, radius + PATH_WIDTH / 2 + 0.15, 160), PATH_EDGE, 0, edge, 0));
  }
  for (const { a, b, kind } of graph.edges) {
    if (kind === 'ring' || kind === 'loop' || kind === 'outerLoop') continue;
    const from = graph.nodes[a];
    const to = graph.nodes[b];
    pathStrip(root, from, to, PATH_WIDTH, PATH_COLOR, top);
    pathStrip(root, from, to, PATH_WIDTH + 0.3, PATH_EDGE, edge);
  }

  // The paved plaza, with a ring of coloured tiles.
  const plazaTop = 0.034;
  root.add(flat(new THREE.CircleGeometry(PLAZA_RADIUS, 48), PLAZA_COLOR, 0, plazaTop, 0));
  root.add(flat(new THREE.RingGeometry(PLAZA_RADIUS, PLAZA_RADIUS + 0.22, 48), PATH_EDGE, 0, plazaTop, 0));
  const tileColors = [0xf28c28, 0x3b82c4, 0x5cb85c, 0xe85d9a];
  for (let i = 0; i < 24; i++) {
    const angle = i * 15 + 7.5;
    const { x, z } = compass(angle, 2.95);
    const tile = flat(new THREE.PlaneGeometry(0.32, 0.32), tileColors[i % tileColors.length], x, plazaTop + 0.004, z);
    tile.rotation.y = (angle * Math.PI) / 180;
    root.add(tile);
  }
}

// --- Fountain -------------------------------------------------------------------

const waterMaterial = new THREE.MeshStandardMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.45, roughness: 0.2, depthWrite: false, side: THREE.DoubleSide });

function addFountain(root) {
  const r = FOUNTAIN_RADIUS;
  root.add(mesh(new THREE.CylinderGeometry(r, r + 0.1, 0.5, 24), STONE, [0, 0.25, 0]));
  root.add(mesh(new THREE.TorusGeometry(r - 0.06, 0.09, 5, 24), 0xe8e2d6, [0, 0.5, 0]).rotateX(Math.PI / 2));
  root.add(flat(new THREE.CircleGeometry(r - 0.12, 24), 0x5fc8e6, 0, 0.44, 0));
  root.add(mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.0, 10), STONE, [0, 0.9, 0]));
  root.add(mesh(new THREE.CylinderGeometry(0.62, 0.26, 0.24, 16), STONE, [0, 1.42, 0]));
  root.add(flat(new THREE.CircleGeometry(0.55, 16), 0x5fc8e6, 0, 1.545, 0));
  root.add(mesh(new THREE.CylinderGeometry(0.07, 0.12, 0.3, 8), STONE, [0, 1.65, 0]));
  root.add(mesh(new THREE.IcosahedronGeometry(0.13, 1), 0xffc93c, [0, 1.86, 0]));

  // Water that runs over the edge of the top bowl and a little jet on top.
  const water = new THREE.Group();
  const curtain = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.95, 1.0, 20, 1, true), waterMaterial);
  curtain.position.y = 1.0;
  water.add(curtain);
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 0.5, 8, 1, true), waterMaterial);
  jet.position.y = 2.1;
  water.add(jet);
  const [merged] = mergeByMaterial(water, { castShadow: false, receiveShadow: false });
  return merged;
}

// --- Signposts, benches, flower beds ----------------------------------------------

// An arrow-shaped board, pointing to +x (side 1) or -x (side -1) from the post.
function arrowBoard(side, length, height) {
  const tip = 0.24;
  const shape = new THREE.Shape();
  shape.moveTo(0, -height / 2);
  shape.lineTo(length - tip, -height / 2);
  shape.lineTo(length, 0);
  shape.lineTo(length - tip, height / 2);
  shape.lineTo(0, height / 2);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false });
  geometry.translate(0, 0, -0.03);
  if (side < 0) geometry.scale(-1, 1, 1);
  return geometry;
}

// Invisible boxes over the pictures on the signposts: tapping one walks the
// avatar to that stand. They are generous, for small fingers, and never drawn.
const SIGN_HIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const hitMaterial = new THREE.MeshBasicMaterial();
const SIGN_HIT_HEIGHT = 0.9;
const SIGN_HIT_DEPTH = 0.6;
const SIGN_HIT_LENGTH = 1.45;
const SIGN_HIT_SPLIT = 0.5;

// A signpost at the fork of a spoke and the round path (see placeFurniture).
// Returns the post, which never moves, the arrow boards with their pictures,
// which wiggle when tapped, and the tap targets over the pictures.
function signpost({ boards }, index) {
  const post = new THREE.Group();
  post.add(rod(0.07, 2.2, WOOD_DARK, [0, 1.1, 0]));
  post.add(mesh(new THREE.ConeGeometry(0.12, 0.16, 6), 0xe2362b, [0, 2.28, 0]));

  const arrows = new THREE.Group();
  const targets = [];
  for (const { side, y, standIds } of boards) {
    arrows.add(mesh(arrowBoard(side, 1.25, 0.4), WOOD, [side * 0.06, y, 0]));
    standIds.forEach((id, i) => {
      // The pictures are on both sides.
      const x = side * (0.3 + i * 0.4);
      arrows.add(picture(`icon-${id}`, 0.32, 0.32, [x, y, 0.035]));
      arrows.add(picture(`icon-${id}`, 0.32, 0.32, [x, y, -0.035], Math.PI));

      // The first picture's box reaches from the post, the last one's to the arrow's tip.
      const from = i === 0 ? 0 : SIGN_HIT_SPLIT;
      const to = i === standIds.length - 1 ? SIGN_HIT_LENGTH : SIGN_HIT_SPLIT;
      const target = new THREE.Mesh(SIGN_HIT_BOX, hitMaterial);
      target.scale.set(to - from, SIGN_HIT_HEIGHT, SIGN_HIT_DEPTH);
      target.position.set((side * (from + to)) / 2, y, 0);
      target.visible = false;
      target.userData.standId = id;
      target.userData.signpost = index;
      targets.push(target);
    });
  }
  return { post, arrows, targets };
}

// Places `object` at a spot from placeFurniture.
function place(object, { x, z, rotationY }) {
  object.position.set(x, 0, z);
  object.rotation.y = rotationY;
  return object;
}

// How a tapped signpost wiggles: a short, fading turn to and fro.
const WIGGLE_TIME = 0.7;
const WIGGLE_ANGLE = 0.12;
const WIGGLE_SPEED = 26;

function bench() {
  const seat = new THREE.Group();
  seat.add(box(1.3, 0.08, 0.42, WOOD, [0, 0.44, 0]));
  seat.add(box(1.3, 0.3, 0.06, WOOD, [0, 0.74, -0.2]));
  for (const x of [-0.55, 0.55]) {
    seat.add(box(0.07, 0.44, 0.38, 0x3d4a5c, [x, 0.22, 0]));
    seat.add(box(0.07, 0.4, 0.06, 0x3d4a5c, [x, 0.66, -0.2]));
  }
  return seat;
}

const BED_FLOWERS = [0xf0525a, 0xffc93c, 0xb07cff, 0xffffff, 0xff8fb8, 0xf28c28];

function flowerBed(random) {
  const bed = new THREE.Group();
  bed.add(mesh(new THREE.CylinderGeometry(1.15, 1.2, 0.26, 16), STONE, [0, 0.13, 0]));
  bed.add(mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.28, 16), 0x6b4a2e, [0, 0.14, 0], false));
  for (let i = 0; i < 14; i++) {
    const angle = random() * Math.PI * 2;
    const distance = 0.2 + random() * 0.7;
    const x = Math.cos(angle) * distance;
    const z = Math.sin(angle) * distance;
    bed.add(mesh(new THREE.IcosahedronGeometry(0.16, 0), 0x4fae45, [x, 0.34, z], false));
    bed.add(mesh(new THREE.IcosahedronGeometry(0.09, 0), BED_FLOWERS[i % BED_FLOWERS.length], [x, 0.5 + random() * 0.08, z], false));
  }
  return bed;
}

// --- Welcome arch -------------------------------------------------------------------

function welcomeArch() {
  const arch = new THREE.Group();
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      arch.add(mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.55, 10), i % 2 ? 0xffffff : 0xe2362b, [side * 1.45, 0.275 + i * 0.55, 0]));
    }
    arch.add(mesh(new THREE.ConeGeometry(0.22, 0.4, 10), 0x3b82c4, [side * 1.45, 3.5, 0]));
    arch.add(rod(0.02, 0.5, 0x3d4a5c, [side * 1.45, 3.9, 0]));
    const flag = box(0.04, 0.22, 0.36, 0xffc93c, [side * 1.45, 4.02, 0.18], true);
    arch.add(flag);
  }
  arch.add(box(3.2, 0.18, 0.2, WOOD_DARK, [0, 3.2, 0]));
  arch.add(box(2.9, 0.58, 0.1, WOOD_DARK, [0, 3.62, 0]));
  arch.add(picture('sign-welcome', 2.8, 0.46, [0, 3.62, 0.056]));
  arch.add(picture('sign-welcome', 2.8, 0.46, [0, 3.62, -0.056], Math.PI));
  return arch;
}

// Builds the park parts. `stands` come from placeStands, `graph` from
// createPathGraph and `furniture` from placeFurniture. Returns the objects for
// the scene, the tap targets on the signposts and an update for everything
// that moves.
export function createPark({ graph, furniture, random }) {
  const root = new THREE.Group();
  const objects = [];

  addPaths(root, graph);
  const water = addFountain(root);

  // The boards of each signpost are their own small meshes, so they can
  // wiggle; the posts are merged with the rest.
  const signTargets = [];
  const swings = furniture.signposts.map((spot, index) => {
    const { post, arrows, targets } = signpost(spot, index);
    root.add(place(post, spot));
    const swing = place(new THREE.Group(), spot);
    for (const part of mergeByMaterial(arrows)) swing.add(part);
    const holder = place(new THREE.Group(), spot);
    holder.add(...targets);
    signTargets.push(...targets);
    objects.push(swing, holder);
    return { swing, rotationY: spot.rotationY, since: -Infinity };
  });

  for (const spot of furniture.benches) root.add(place(bench(), spot));
  for (const spot of furniture.flowerBeds) root.add(place(flowerBed(random), spot));

  // The arch stays apart from the merged meshes: it turns see-through like the
  // trees when it stands between the camera and the avatar on the jetty.
  const arch = place(welcomeArch(), furniture.arch);
  const archModel = new THREE.Group();
  for (const part of mergeByMaterial(arch)) archModel.add(part);

  objects.unshift(...mergeByMaterial(root));
  objects.push(water);

  // A string of pennants under the arch's beam; it sways in the wind.
  const pennants = bunting(new THREE.Vector3(-1.35, 3.05, 0), new THREE.Vector3(1.35, 3.05, 0), [0xe2362b, 0xffd23f, 0x3b82c4, 0x5cb85c, 0xf28c28], 0.7);
  const holder = new THREE.Group();
  holder.position.copy(arch.position);
  holder.rotation.copy(arch.rotation);
  holder.add(pennants.object);
  objects.push(holder);

  let now = 0;
  return {
    objects,
    signTargets,
    arch: { model: archModel, position: arch.position.clone(), rotationY: arch.rotation.y },
    // Lets signpost `index` wiggle, as an answer to a tap.
    wiggleSign(index) {
      if (swings[index]) swings[index].since = now;
    },
    update(time) {
      now = time;
      pennants.update(time);
      for (const sign of swings) {
        const age = time - sign.since;
        if (age > WIGGLE_TIME + 0.1) continue;
        const fade = Math.max(0, 1 - age / WIGGLE_TIME);
        sign.swing.rotation.y = sign.rotationY + Math.sin(age * WIGGLE_SPEED) * WIGGLE_ANGLE * fade;
      }
    },
  };
}
