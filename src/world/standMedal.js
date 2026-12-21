// The golden medal at a stand (GLOSSARY.md: "Medal"): when the current avatar has
// earned an animal's medal, it hangs on a short ribbon from a nail on that stand's
// roof sign, so the child sees from the island where it was won. It looks like the
// medal the avatar wears (createMedal in models.js), only bigger.
// Coordinates are in the stand's own space (front = +z), as in island.js.
import * as THREE from 'three';
import { MEDAL_COLORS, MEDAL_GOLD, MEDAL_RIBBON } from './models.js';

// The animals in `animals` whose medal the current avatar has, as a Set of ids.
// `hasMedal(animal)` is store.hasMedal for the active profile.
export function medalStands(animals, hasMedal) {
  return new Set(animals.filter((animal) => hasMedal(animal)));
}

// The nail the ribbon hangs from. Most stands have the roof sign of signOnRoof
// (standDecor.js: 1.72 x 0.86, centre at y 3.5, front at z -0.58): the nail sits
// near its right edge and the disc hangs over the lower right corner, clear of
// the awning below. The rooster has a round clock instead of a sign (centre y 3.62,
// radius 0.68): its medal hangs from the clock's right rim.
const SIGN_NAIL = [0.6, 3.73, -0.53];
const NAILS = {
  rooster: [0.66, 3.76, -0.54],
};
export function medalNail(id) {
  return NAILS[id] ?? SIGN_NAIL;
}

// The medal is built at the avatar's size (disc radius 0.1) and scaled up, so it
// reads from the island camera. `hang` is from the nail down to the disc's centre.
export const MEDAL_SIZE = { scale: 2.5, radius: 0.1, hang: 0.21 };
const { scale: SCALE, radius: RADIUS, hang: HANG } = MEDAL_SIZE;

const geometries = {
  nail: new THREE.SphereGeometry(0.022, 8, 6),
  strip: new THREE.BoxGeometry(0.05, 0.15, 0.008),
  disc: new THREE.CylinderGeometry(RADIUS, RADIUS, 0.03, 16).rotateX(Math.PI / 2),
  centre: new THREE.CylinderGeometry(0.055, 0.055, 0.035, 12).rotateX(Math.PI / 2),
};
const materials = new Map();
function material(color, shiny = false) {
  const key = `${color}-${shiny}`;
  if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: shiny ? 0.45 : 0.8 }));
  return materials.get(key);
}

const ease = (t) => 1 - (1 - t) ** 3;
// A small overshoot when a new medal pops onto its nail.
const pop = (t) => (t >= 1 ? 1 : ease(t) + Math.sin(t * Math.PI) * 0.25);
const CELEBRATE_DELAY = 0.8; // seconds: the child is back on the island first
const CELEBRATE_SECONDS = 0.6;

// `object` is the stand's group; `sparkle(position)` makes sparkles in world space.
export function createStandMedal({ id, object, sparkle }) {
  const animalColor = MEDAL_COLORS[id] ?? 0xffffff;
  // The pivot is the nail; the medal swings around it.
  const pivot = new THREE.Group();
  pivot.position.set(...medalNail(id));
  pivot.scale.setScalar(SCALE);
  const swing = new THREE.Group();
  pivot.add(swing);

  const nail = new THREE.Mesh(geometries.nail, material(0x9aa3ad, true));
  pivot.add(nail);
  // The ribbon: an upside-down V from the nail to the top of the disc.
  for (const side of [-1, 1]) {
    const strip = new THREE.Mesh(geometries.strip, material(MEDAL_RIBBON));
    strip.position.set(side * 0.03, -0.065, 0.006);
    strip.rotation.z = side * 0.42;
    swing.add(strip);
  }
  const disc = new THREE.Mesh(geometries.disc, material(MEDAL_GOLD, true));
  disc.position.set(0, -HANG, 0.02);
  disc.castShadow = true;
  const centre = new THREE.Mesh(geometries.centre, material(animalColor));
  centre.position.set(0, -HANG, 0.024);
  swing.add(disc, centre);

  pivot.visible = false;
  object.add(pivot);

  let shown = false;
  let celebrating = -1; // seconds into the celebration, or -1
  const phase = id.length * 1.7; // so the medals do not all swing in step

  return {
    get shown() {
      return shown;
    },

    // Hangs the medal or takes it down. With `celebrate`, a new medal pops onto its
    // nail with sparkles a moment later.
    setShown(next, { celebrate = false } = {}) {
      if (next && celebrate && !shown) celebrating = 0;
      else if (!next) celebrating = -1;
      shown = next;
    },

    // `covered`: the stand is closed or still opening. Then the padlock has the sign
    // and the medal waits (in practice a closed stand has no medal).
    update(dt, time, covered) {
      let scale = 1;
      if (celebrating >= 0) {
        const before = celebrating;
        celebrating += dt;
        if (before < CELEBRATE_DELAY && celebrating >= CELEBRATE_DELAY) {
          object.updateMatrixWorld();
          sparkle(swing.localToWorld(new THREE.Vector3(0, -HANG, 0.05)));
        }
        const t = (celebrating - CELEBRATE_DELAY) / CELEBRATE_SECONDS;
        scale = t <= 0 ? 0 : pop(t);
        if (t >= 1) celebrating = -1;
      }
      pivot.visible = shown && !covered && scale > 0;
      if (!pivot.visible) return;
      pivot.scale.setScalar(SCALE * Math.max(0.001, scale));
      // A gentle sway in the wind and a little twist.
      swing.rotation.z = Math.sin(time * 1.3 + phase) * 0.09 + Math.sin(time * 2.1 + phase * 2) * 0.03;
      swing.rotation.y = Math.sin(time * 0.9 + phase) * 0.15;
    },
  };
}
