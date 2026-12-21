// A closed stand in challenge mode (GLOSSARY.md: "Closed stand"): a canvas cover
// over the awning, a cord across the front, a padlock on top of the sign, and the
// animal asleep with floating Z letters. The parts live in their own group, apart
// from the merged stand, so a stand can close and open at run time. Opening is
// celebrated: the cover rolls back with sparkles, the lock springs off, the animal
// wakes up with a hop and fireworks go up (fireworks.js).
// All coordinates are in the stand's own space (front = +z), as in island.js.
import * as THREE from 'three';
import { mergeByMaterial } from './merge.js';

const CANVAS = 0xd9d0bb;
const CANVAS_DARK = 0xb8ab90;
const STRAP = 0x7a5230;
const CORD = 0xc0392b;
const LOCK_GOLD = 0xf2b632;
const LOCK_STEEL = 0x9aa3ad;

// The awning's slope and its back edge (see createStandFrame in island.js).
const SLOPE = Math.atan2(0.5, 2.3);
const AWNING_BACK = new THREE.Vector3(0, 3.08, -1.24);
const AWNING_DEPTH = 2.6;

const materials = new Map();
function material(color) {
  if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9 }));
  return materials.get(color);
}

function box(width, height, depth, color, [x, y, z]) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material(color));
  mesh.position.set(x, y, z);
  return mesh;
}

// Merges a group of plain parts into one mesh (one draw call) inside a new holder.
function merged(parts, castShadow = false) {
  const holder = new THREE.Group();
  for (const mesh of mergeByMaterial(parts, { castShadow })) holder.add(mesh);
  return holder;
}

// The cover, built in the awning's sloped space from its back edge, so it can
// roll back towards the back by shrinking along z.
function createCover() {
  const parts = new THREE.Group();
  const width = 3.18;
  // The canvas, with darker seams, lying just above the awning's stripes.
  parts.add(box(width, 0.05, AWNING_DEPTH, CANVAS, [0, 0.07, AWNING_DEPTH / 2]));
  for (const x of [-1.06, 0, 1.06]) parts.add(box(0.05, 0.06, AWNING_DEPTH - 0.04, CANVAS_DARK, [x, 0.1, AWNING_DEPTH / 2]));
  // Two straps that tie it down.
  for (const x of [-0.75, 0.75]) parts.add(box(0.12, 0.08, AWNING_DEPTH + 0.06, STRAP, [x, 0.11, AWNING_DEPTH / 2]));
  // The front hangs down over the scalloped edge, the sides a little too.
  const front = box(width, 0.5, 0.05, CANVAS, [0, -0.2, AWNING_DEPTH]);
  front.rotation.x = -SLOPE;
  parts.add(front);
  for (const side of [-1, 1]) parts.add(box(0.05, 0.3, AWNING_DEPTH, CANVAS_DARK, [side * (width / 2), -0.08, AWNING_DEPTH / 2]));

  const pivot = new THREE.Group();
  pivot.position.copy(AWNING_BACK);
  pivot.rotation.x = SLOPE;
  pivot.add(merged(parts));
  return pivot;
}

// A red cord between the front posts, sagging in the middle, with a little
// "stop" tag of wood.
function createCord() {
  const parts = new THREE.Group();
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-1.25, 1.5, 1.08),
    new THREE.Vector3(0, 0.98, 1.22),
    new THREE.Vector3(1.25, 1.5, 1.08),
  );
  parts.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.035, 5, false), material(CORD)));
  for (const x of [-1.25, 1.25]) {
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), material(CORD));
    knot.position.set(x, 1.5, 1.08);
    parts.add(knot);
  }
  return merged(parts);
}

// A padlock that sits on top of the roof sign, big enough to see from the plaza.
function createLock() {
  const parts = new THREE.Group();
  parts.add(box(0.5, 0.42, 0.18, LOCK_GOLD, [0, 0, 0]));
  parts.add(box(0.56, 0.06, 0.2, 0xd99a1e, [0, 0.2, 0]));
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 6, 14, Math.PI), material(LOCK_STEEL));
  shackle.position.set(0, 0.22, 0);
  parts.add(shackle);
  for (const x of [-0.16, 0.16]) parts.add(box(0.1, 0.1, 0.1, LOCK_STEEL, [x, 0.25, 0]));
  const keyhole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 10), material(0x3a2a1a));
  keyhole.rotation.x = Math.PI / 2;
  keyhole.position.set(0, 0.03, 0.09);
  parts.add(keyhole);
  parts.add(box(0.04, 0.1, 0.04, 0x3a2a1a, [0, -0.05, 0.095]));
  const holder = new THREE.Group();
  holder.add(merged(parts));
  // On the roof sign (its top edge is at 3.93, see signOnRoof in standDecor.js).
  holder.position.set(0, 4.18, -0.6);
  return holder;
}

// One "Z" drawn once and shared by all sleeping animals.
let zTexture = null;
function getZTexture() {
  if (zTexture) return zTexture;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d');
  context.font = 'bold 56px "Arial Rounded MT Bold", "Trebuchet MS", Verdana, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.lineJoin = 'round';
  context.lineWidth = 8;
  context.strokeStyle = '#3d5a9e';
  context.strokeText('Z', 32, 34);
  context.fillStyle = '#ffffff';
  context.fillText('Z', 32, 34);
  zTexture = new THREE.CanvasTexture(canvas);
  zTexture.colorSpace = THREE.SRGBColorSpace;
  return zTexture;
}

const Z_COUNT = 3;
const Z_CYCLE = 3.6; // seconds for one Z to float up
// In front of the counter, below the cover's front, so the camera sees them.
const Z_FROM = new THREE.Vector3(0.25, 1.45, 0.7);
const Z_TO = new THREE.Vector3(0.95, 2.15, 1.7);

function createZzz(height) {
  const group = new THREE.Group();
  // Taller animals (the chameleon on its branch) dream a little higher.
  group.position.y = Math.max(0, height - 0.5) * 0.3;
  const letters = [];
  for (let i = 0; i < Z_COUNT; i++) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: getZTexture(), transparent: true, depthWrite: false }));
    sprite.renderOrder = 2;
    group.add(sprite);
    letters.push(sprite);
  }
  return {
    group,
    update(time, fade) {
      for (let i = 0; i < Z_COUNT; i++) {
        const t = (((time / Z_CYCLE + i / Z_COUNT) % 1) + 1) % 1;
        const sprite = letters[i];
        sprite.position.lerpVectors(Z_FROM, Z_TO, t);
        sprite.position.x += Math.sin(t * Math.PI * 2) * 0.12;
        sprite.scale.setScalar(0.3 + t * 0.3);
        sprite.material.opacity = Math.sin(t * Math.PI) * fade;
      }
    },
  };
}

const ease = (t) => 1 - (1 - t) ** 3;
const clamp01 = (t) => Math.min(1, Math.max(0, t));

// How a stand opens, in seconds from the start of the celebration. It waits a
// moment, so the child is back on the island before it begins.
const START = 0.5;
const OPEN_LOCK = [START, START + 0.8];
const OPEN_CORD = [START + 0.3, START + 0.9];
const OPEN_COVER = [START + 0.2, START + 1.6];
const WAKE = [START + 0.6, START + 1.4];
const HOP = [START + 1.4, START + 1.9];
const OPENING_SECONDS = START + 2;
// The fireworks start when the cover is open.
export const FIREWORKS_DELAY = START + 1.2;

// `sleeper` is the group that holds the animal; `animal` its controller (with an
// optional `setSleep(amount)`, 0 awake .. 1 asleep).
// `effects.sparkle(position)` and `effects.fireworks(position)` are called in
// world space while a stand opens with a celebration.
export function createStandLock({ object, sleeper, animal, animalHeight, effects }) {
  const closed = new THREE.Group();
  const cover = createCover();
  const cord = createCord();
  const lock = createLock();
  const zzz = createZzz(animalHeight);
  closed.add(cover, cord, lock, zzz.group);
  closed.visible = false;
  object.add(closed);

  const baseY = sleeper.position.y;
  let isClosed = false;
  let opening = -1; // seconds into the celebration, or -1
  let sleep = 0; // 0 awake .. 1 asleep
  let sleepTime = 0;

  function showClosed(amount) {
    // amount 1 = fully closed, 0 = gone.
    closed.visible = amount > 0;
  }

  function resetParts() {
    cover.scale.set(1, 1, 1);
    cord.scale.set(1, 1, 1);
    cord.position.set(0, 0, 0);
    lock.scale.setScalar(1);
    lock.rotation.set(0, 0, 0);
    lock.position.y = 4.18;
  }

  const worldPoint = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(object.matrixWorld);

  return {
    get closed() {
      return isClosed;
    },

    // Closed, or still opening: the padlock is on the sign (standMedal.js waits for it).
    get covered() {
      return isClosed || opening >= 0;
    },

    // Shuts or opens the stand at once, without any celebration.
    setClosed(next) {
      isClosed = next;
      opening = -1;
      sleep = next ? 1 : 0;
      resetParts();
      showClosed(next ? 1 : 0);
      sleeper.position.y = baseY;
      sleeper.rotation.x = 0;
      sleeper.scale.set(1, 1, 1);
    },

    // Opens a closed stand with sparkles, a waking animal and fireworks.
    celebrateOpening() {
      if (!isClosed) return;
      isClosed = false;
      opening = 0;
      effects.fireworks(worldPoint(0, 3.9, -0.2));
    },

    update(dt, time) {
      if (opening >= 0) {
        if (opening < START && opening + dt >= START) effects.sparkle(worldPoint(0, 2.4, 0.6));
        opening += dt;
        const phase = ([from, to]) => clamp01((opening - from) / (to - from));
        const coverT = ease(phase(OPEN_COVER));
        cover.scale.set(1 - coverT * 0.15, 1, Math.max(0.001, 1 - coverT));
        // The lock jumps up, spins and shrinks away.
        const lockT = phase(OPEN_LOCK);
        lock.position.y = 4.18 + Math.sin(lockT * Math.PI) * 0.5;
        lock.rotation.z = lockT * Math.PI * 2;
        lock.scale.setScalar(Math.max(0.001, lockT < 0.5 ? 1 + lockT * 0.6 : (1 - lockT) * 2.6));
        // The cord drops to the ground.
        const cordT = phase(OPEN_CORD);
        cord.position.y = -cordT * 1.1;
        cord.scale.setScalar(Math.max(0.001, 1 - cordT));
        sleep = 1 - ease(phase(WAKE));
        const hop = phase(HOP);
        sleeper.position.y = baseY + Math.sin(hop * Math.PI) * 0.35;
        if (opening >= OPENING_SECONDS) {
          opening = -1;
          sleep = 0;
          resetParts();
          showClosed(0);
          sleeper.position.y = baseY;
        }
      }

      // An animal that can close its eyes does so while it sleeps.
      animal.setSleep?.(sleep);
      if (sleep > 0) {
        // A sleepy idle: everything in slow motion, a nod and slow breathing.
        sleepTime += dt * (0.15 + (1 - sleep) * 0.85);
        animal.update(dt * 0.2, sleepTime);
        sleeper.rotation.x = 0.22 * sleep;
        const breath = Math.sin(time * 1.4) * 0.03 * sleep;
        sleeper.scale.set(1 - breath * 0.4, 1 + breath, 1 - breath * 0.4);
        zzz.update(time, sleep);
      } else {
        sleepTime = time;
        animal.update(dt, time);
        if (sleeper.rotation.x !== 0) {
          sleeper.rotation.x = 0;
          sleeper.scale.set(1, 1, 1);
        }
      }
    },
  };
}
