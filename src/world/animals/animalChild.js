// The animal avatars (cat and fox): animal children that walk upright on two legs
// like the girl and the boy. The body is the rigged Kenney child of the girl
// (character-female-b.glb) with its walk and idle clips; its colour atlas is
// repainted so skin and trousers become fur, the shoes become paws and the shirt
// gets the avatar's own colour. The human head is hidden and an animal head built
// in code sits on the head bone; a tail on the torso bone sways gently.
// While the model loads, and offline, an upright code-built child with the same
// head and tail stands in. Faces +z.
// Returns a controller: { object, play(clip), update(dt) }.
import * as THREE from 'three';
import { createModelSlot } from '../assets.js';
import { bakeStatic } from '../merge.js';
import { part, roundedBox, scaled } from '../modelKit.js';

const BODY_PATH = 'characters/character-female-b.glb';

// The girl and the boy are loaded at scale 2; the animal children are a little smaller.
export const ANIMAL_CHILD_SCALE = 1.85;

const INK = 0x2a2a30;

export const ANIMAL_CHILD_LOOKS = {
  cat: { fur: 0x8a8794, light: 0xf2eff5, paws: 0xf2eff5, shirt: 0xe8584f, iris: 0xf2a531, nose: 0xf29bb2, ear: 0xf6b3c4, stripes: 0x6a6773 },
  fox: { fur: 0xe8742a, light: 0xfaf3e8, paws: 0x3b2a22, shirt: 0x2f8fd6, iris: 0x3a2618, nose: 0x241a16, ear: 0xfaf3e8, tips: 0x3b2a22 },
};

// --- Repainting the body -------------------------------------------------------

// The colour fields of the girl's body in the Kenney atlas, by what they show.
// Each class keeps the light and dark shades of the model relative to its reference.
const REFERENCES = { skin: 0xeeb993, shirt: 0xf2ce86, trousers: 0x9065d9, shoes: 0x41414a, soles: 0xeaeaf2 };

// Sorts a colour of the girl's body into skin, shirt, trousers, shoes or soles.
export function classifyBodyColor(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max - min < 24) return max < 128 ? 'shoes' : 'soles';
  if (b > g) return 'trousers';
  if (r >= g && g >= b) return g - b < 55 ? 'skin' : 'shirt';
  return null;
}

function luminance(r, g, b) {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function rgbOf(hex) {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

// The new colour of one atlas colour, or null to keep it.
export function repaintColor(r, g, b, look) {
  const kind = classifyBodyColor(r, g, b);
  if (!kind) return null;
  const target = { skin: look.fur, trousers: look.fur, shirt: look.shirt, shoes: look.paws, soles: look.paws }[kind];
  const shade = Math.min(1.15, Math.max(0.6, luminance(r, g, b) / luminance(...rgbOf(REFERENCES[kind]))));
  // The soles sit under the paws: a bit darker, so the feet keep their shape.
  const factor = kind === 'soles' ? shade * 0.8 : shade;
  return rgbOf(target).map((channel) => Math.min(255, Math.round(channel * factor)));
}

// One repainted body material per avatar kind, made from the loaded atlas.
const bodyMaterials = new Map();
function bodyMaterial(kind, original) {
  if (bodyMaterials.has(kind)) return bodyMaterials.get(kind);
  const look = ANIMAL_CHILD_LOOKS[kind];
  const image = original.map.image;
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext('2d');
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  const data = pixels.data;
  const repainted = new Map();
  for (let i = 0; i < data.length; i += 4) {
    const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
    if (!repainted.has(key)) repainted.set(key, repaintColor(data[i], data[i + 1], data[i + 2], look));
    const color = repainted.get(key);
    if (color) data.set(color, i);
  }
  context.putImageData(pixels, 0, 0);

  // A clone shares the image source with the girl's texture: give it its own.
  const map = original.map.clone();
  map.source = new THREE.Source(canvas);
  map.needsUpdate = true;
  const material = original.clone();
  material.map = map;
  bodyMaterials.set(kind, material);
  return material;
}

// --- Head and tail (in the units of the girl at scale 2, origin at the neck) ----

function petEye(size, iris) {
  const eye = new THREE.Group();
  const white = part(new THREE.SphereGeometry(size, 14, 10), 0xffffff);
  white.scale.z = 0.55;
  eye.add(white);
  const ring = part(new THREE.SphereGeometry(size * 0.72, 12, 10), iris, [0, -size * 0.06, size * 0.22]);
  ring.scale.z = 0.5;
  eye.add(ring);
  const pupil = part(new THREE.SphereGeometry(size * 0.42, 10, 8), 0x111114, [0, -size * 0.06, size * 0.36]);
  pupil.scale.z = 0.4;
  eye.add(pupil);
  eye.add(part(new THREE.SphereGeometry(size * 0.2, 6, 4), 0xffffff, [size * 0.24, size * 0.2, size * 0.48]));
  return eye;
}

// A blocky ear: a four-sided pyramid with a flat side to the front.
function ear(width, height, color) {
  const mesh = part(new THREE.ConeGeometry(width, height, 4), color);
  mesh.rotation.y = Math.PI / 4;
  return mesh;
}

function catFace(head, look) {
  head.add(part(roundedBox(0.38, 0.2, 0.12, 0.07), look.light, [0, 0.21, 0.4]));
  const nose = part(new THREE.ConeGeometry(0.055, 0.06, 3), look.nose, [0, 0.29, 0.47]);
  nose.rotation.set(-Math.PI / 2, 0, Math.PI);
  head.add(nose);
  head.add(part(roundedBox(0.03, 0.06, 0.02, 0.01), INK, [0, 0.24, 0.465]));
  // Three whiskers on each side, fanning out.
  for (const side of [-1, 1]) {
    for (const tilt of [-1, 0, 1]) {
      const whisker = part(new THREE.BoxGeometry(0.28, 0.014, 0.014), INK, [side * 0.3, 0.24 + tilt * 0.04, 0.45]);
      whisker.rotation.z = side * tilt * 0.18;
      head.add(whisker);
    }
  }
  // Tabby stripes on the forehead.
  for (const x of [-0.12, 0, 0.12]) {
    head.add(part(roundedBox(0.05, 0.13, 0.04, 0.02), look.stripes, [x, 0.66, 0.39]));
    head.add(part(roundedBox(0.05, 0.2, 0.04, 0.02), look.stripes, [x, 0.5, -0.39]));
  }
  for (const side of [-1, 1]) {
    const outer = ear(0.17, 0.3, look.fur);
    outer.position.set(side * 0.27, 0.82, -0.04);
    outer.rotation.z = -side * 0.18;
    head.add(outer);
    const inner = ear(0.1, 0.19, look.ear);
    inner.position.set(side * 0.265, 0.79, 0.03);
    inner.rotation.z = -side * 0.18;
    head.add(inner);
  }
}

function foxFace(head, look) {
  // A pointed snout: narrower towards the black nose.
  head.add(part(roundedBox(0.3, 0.2, 0.16, 0.07), look.light, [0, 0.2, 0.42]));
  head.add(part(roundedBox(0.2, 0.15, 0.16, 0.06), look.light, [0, 0.22, 0.54]));
  head.add(part(roundedBox(0.1, 0.07, 0.06, 0.03), look.nose, [0, 0.27, 0.62]));
  for (const side of [-1, 1]) {
    head.add(part(roundedBox(0.2, 0.2, 0.08, 0.06), look.light, [side * 0.34, 0.15, 0.37]));
    const outer = ear(0.2, 0.4, look.fur);
    outer.position.set(side * 0.27, 0.88, -0.05);
    outer.rotation.z = -side * 0.14;
    head.add(outer);
    const inner = ear(0.11, 0.22, look.ear);
    inner.position.set(side * 0.265, 0.83, 0.04);
    inner.rotation.z = -side * 0.14;
    head.add(inner);
    const tip = ear(0.095, 0.15, look.tips);
    tip.position.set(side * 0.295, 1.02, -0.035);
    tip.rotation.z = -side * 0.14;
    head.add(tip);
  }
}

function createHead(kind, look) {
  const head = new THREE.Group();
  head.add(part(roundedBox(0.92, 0.72, 0.8, 0.2), look.fur, [0, 0.37, 0]));
  (kind === 'cat' ? catFace : foxFace)(head, look);
  for (const side of [-1, 1]) {
    const eye = petEye(0.11, look.iris);
    eye.position.set(side * 0.2, 0.44, 0.39);
    head.add(eye);
  }
  bakeStatic(head);
  return head;
}

// The tail: a pivot that sways, with the tail pointing back and up from it.
function createTail(kind, look) {
  const pivot = new THREE.Group();
  if (kind === 'cat') {
    const base = part(new THREE.CapsuleGeometry(0.055, 0.34, 4, 8), look.fur, [0, 0.12, -0.12]);
    base.rotation.x = -1.1;
    pivot.add(base);
    const curl = part(new THREE.CapsuleGeometry(0.055, 0.3, 4, 8), look.fur, [0, 0.38, -0.3]);
    curl.rotation.x = -0.25;
    pivot.add(curl);
    pivot.add(part(new THREE.SphereGeometry(0.065, 8, 6), look.stripes, [0, 0.55, -0.34]));
  } else {
    // A big bushy tail with a white tip, easy to see from the camera behind the avatar.
    const brush = part(new THREE.CapsuleGeometry(0.16, 0.4, 4, 8), look.fur, [0, 0.2, -0.24]);
    brush.rotation.x = -0.85;
    pivot.add(brush);
    const tip = part(new THREE.CapsuleGeometry(0.15, 0.1, 4, 8), look.light, [0, 0.43, -0.5]);
    tip.rotation.x = -0.85;
    pivot.add(tip);
  }
  return pivot;
}

// --- Placeholder ------------------------------------------------------------------

// An upright child in fur, with the animal head and tail (in the units of scale 2).
function placeholderAnimalChild(kind, look) {
  const group = new THREE.Group();
  for (const side of [-1, 1]) {
    group.add(part(new THREE.CylinderGeometry(0.09, 0.09, 0.34, 8), look.fur, [side * 0.12, 0.25, 0]));
    group.add(part(roundedBox(0.2, 0.1, 0.26, 0.04), look.paws, [side * 0.12, 0.05, 0.03]));
    const arm = part(new THREE.CapsuleGeometry(0.07, 0.26, 4, 6), look.fur, [side * 0.3, 0.52, 0]);
    arm.rotation.z = side * 0.25;
    group.add(arm);
  }
  group.add(part(roundedBox(0.46, 0.36, 0.3, 0.1), look.shirt, [0, 0.54, 0]));
  const head = createHead(kind, look);
  head.position.y = 0.7;
  group.add(head);
  const tail = createTail(kind, look);
  tail.position.set(0, 0.4, -0.12);
  group.add(tail);
  return { group, tail };
}

// --- The avatar -------------------------------------------------------------------

export function createAnimalChild(kind) {
  const look = ANIMAL_CHILD_LOOKS[kind];
  if (!look) throw new Error(`Unknown animal child: ${kind}`);
  const placeholder = placeholderAnimalChild(kind, look);
  scaled(placeholder.group, ANIMAL_CHILD_SCALE / 2);
  let tail = placeholder.tail;

  const slot = createModelSlot(placeholder.group, BODY_PATH, {
    scale: ANIMAL_CHILD_SCALE,
    onReady(model) {
      const body = model.getObjectByName('body-mesh');
      body.material = bodyMaterial(kind, body.material);
      model.getObjectByName('head-mesh').visible = false;
      // The bones live in the units of the unscaled model, half of those at scale 2.
      const head = scaled(createHead(kind, look), 0.5);
      model.getObjectByName('head').add(head);
      tail = scaled(createTail(kind, look), 0.5);
      tail.position.set(0, 0.03, -0.09);
      model.getObjectByName('torso').add(tail);
    },
  });

  let walking = false;
  let time = 0;
  return {
    object: slot.object,
    play(clip) {
      walking = clip === 'walk';
      slot.play(clip);
    },
    update(dt) {
      slot.update(dt);
      // The tail sways slowly when standing and livelier when walking.
      time += dt * (walking ? 2.2 : 1);
      tail.rotation.y = Math.sin(time * 2.4) * 0.35;
      tail.rotation.z = Math.sin(time * 2.4 - 0.8) * 0.12;
    },
  };
}
