// The meadow around the bear's Connect Four: a soft sky, a forest clearing, the bear's
// picnic with a honey pot, butterflies and a bee. Pure decoration: static parts are
// merged into a few meshes, and the board stays the focus.
import * as THREE from 'three';
import { loadModel } from '../../world/assets.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mergeByMaterial } from '../../world/merge.js';

const SKY_TOP = '#8fd3f7';
const SKY_MIDDLE = '#cfeefb';
const HORIZON = '#fbf0d4';
const GRASS = 0x93cf6b;

// A small seeded random generator, so the meadow looks the same every game.
function seeded(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Placed around the board; x is relative to the board's centre, z to its face.
const NATURE_ITEMS = [
  { name: 'tree_oak', x: -10, z: -9, scale: 3.6 },
  { name: 'tree_default', x: -6.8, z: -11, scale: 3.4 },
  { name: 'tree_fat', x: -3, z: -12, scale: 3.6 },
  { name: 'tree_oak', x: 2.5, z: -12.5, scale: 3.8 },
  { name: 'tree_default', x: 7, z: -11, scale: 3.4 },
  { name: 'tree_fat', x: 11, z: -9, scale: 3.6 },
  { name: 'tree_oak', x: 14, z: -5, scale: 3.4 },
  { name: 'tree_default', x: -13, z: -4, scale: 3.4 },
  { name: 'plant_bushLarge', x: -7.5, z: -5, scale: 2.2 },
  { name: 'plant_bushDetailed', x: -4.5, z: -6.5, scale: 2 },
  { name: 'plant_bushLarge', x: 4.5, z: -6.5, scale: 2 },
  { name: 'plant_bushDetailed', x: 9, z: -5, scale: 2.2 },
  { name: 'stump_round', x: -6.4, z: -1.6, scale: 2 },
  { name: 'mushroom_redGroup', x: -5.6, z: -0.6, scale: 1.8 },
  { name: 'mushroom_redGroup', x: 9.4, z: -1.8, scale: 1.6 },
  { name: 'log', x: 6, z: -4, scale: 2.2 },
];

const FLOWER_MODELS = ['flower_redA', 'flower_yellowB', 'flower_purpleA'];

// Kenney's Nature Kit is teal; the meadow uses its own warm colours on copies of
// the shared materials, so the island's materials stay untouched.
const NATURE_COLORS = {
  leafsGreen: 0x5fbf4c,
  leafsDark: 0x449d3e,
  grass: 0x6cc24f,
  woodBark: 0x9a6338,
  woodInner: 0xf0d4a8,
  stone: 0xc9c4bc,
  colorRed: 0xf0525a,
  colorYellow: 0xffc93c,
  colorPurple: 0xb07cff,
  _defaultMat: 0xfaf3e6,
};

export function createMeadow(scene, { boardWidth, bearX }) {
  const owned = new Set();
  const own = (thing) => {
    owned.add(thing);
    return thing;
  };
  const material = (color, extra = {}) => own(new THREE.MeshStandardMaterial({ color, flatShading: true, ...extra }));
  const random = seeded(7);
  const half = boardWidth / 2;

  // Sky: a soft gradient that turns warm towards the horizon, and matching fog.
  scene.background = own(canvasTexture(2, 256, (ctx, w, h) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, SKY_TOP);
    gradient.addColorStop(0.55, SKY_MIDDLE);
    gradient.addColorStop(1, HORIZON);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
  }));
  scene.fog = new THREE.Fog(HORIZON, 16, 42);

  const ground = new THREE.Mesh(own(new THREE.CircleGeometry(60, 40)), material(GRASS, { flatShading: false }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // A sunny, lighter patch of grass where the game stands.
  const clearing = new THREE.Mesh(
    own(new THREE.PlaneGeometry(22, 12)),
    own(new THREE.MeshLambertMaterial({
      transparent: true,
      depthWrite: false,
      map: own(canvasTexture(128, 128, (ctx, w, h) => {
        const gradient = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        gradient.addColorStop(0, 'rgba(214, 240, 150, 0.85)');
        gradient.addColorStop(0.6, 'rgba(200, 235, 140, 0.45)');
        gradient.addColorStop(1, 'rgba(200, 235, 140, 0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, w, h);
      })),
    })),
  );
  clearing.rotation.x = -Math.PI / 2;
  clearing.position.set(bearX / 2, 0.004, 0.5);
  clearing.receiveShadow = true;
  scene.add(clearing);

  // Everything that never moves goes in here and is merged at the end.
  const statics = new THREE.Group();
  const shadowed = new THREE.Group();
  const add = (group, geometry, mat, position, rotation = [0, 0, 0], scale = 1) => {
    const mesh = new THREE.Mesh(own(geometry), mat);
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    mesh.scale.setScalar(scale);
    mesh.castShadow = group === shadowed;
    group.add(mesh);
    return mesh;
  };

  // Tufts of grass, away from the board and the picnic.
  const tuftMaterial = material(0x76bd52);
  const tuft = new THREE.ConeGeometry(0.07, 0.38, 4);
  for (let i = 0; i < 46; i++) {
    const x = (random() - 0.5) * 26 + bearX / 2;
    const z = -5 + random() * 9;
    if (Math.abs(x) < half + 1.2 && z > -1.2 && z < 1.4) continue;
    if (Math.abs(x - bearX) < 2.2 && z > -1 && z < 2.6) continue;
    for (let j = 0; j < 3; j++) {
      add(statics, tuft.clone(), tuftMaterial, [x + (j - 1) * 0.09, 0.17, z + (j % 2) * 0.08], [(j - 1) * 0.3, 0, (j - 1) * 0.35]);
    }
  }
  own(tuft);

  // The picnic blanket under the bear, red and cream checks.
  const blanketTexture = own(canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#fff4e0';
    ctx.fillRect(0, 0, w, h);
    const n = 8;
    const s = w / n;
    ctx.fillStyle = 'rgba(232, 92, 92, 0.55)';
    for (let i = 0; i < n; i += 2) {
      ctx.fillRect(i * s, 0, s, h);
      ctx.fillRect(0, i * s, w, s);
    }
    ctx.strokeStyle = '#d24d4d';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
  }));
  const blanket = add(statics, new THREE.PlaneGeometry(3.4, 2.8), own(new THREE.MeshLambertMaterial({ map: blanketTexture })), [bearX + 0.5, 0.012, 0.9], [-Math.PI / 2, 0, 0.12]);
  blanket.receiveShadow = true;

  // The honey pot: a glazed pot with a cloth lid, a ribbon and a golden drip.
  const pot = new THREE.Group();
  const potProfile = [[0, 0], [0.26, 0], [0.38, 0.12], [0.44, 0.32], [0.4, 0.5], [0.3, 0.6], [0.27, 0.64], [0.3, 0.7], [0, 0.7]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const potMaterial = material(0xd9862e, { flatShading: false, roughness: 0.45 });
  const honeyMaterial = material(0xffb31a, { flatShading: false, roughness: 0.2, emissive: 0x7a4300, emissiveIntensity: 0.35 });
  const clothMaterial = material(0xfff1d0);
  const ribbonMaterial = material(0xe25555);
  add(pot, new THREE.LatheGeometry(potProfile, 18), potMaterial, [0, 0, 0]);
  add(pot, new THREE.CylinderGeometry(0.4, 0.42, 0.08, 14), clothMaterial, [0, 0.72, 0]);
  add(pot, new THREE.CylinderGeometry(0.3, 0.42, 0.14, 14, 1, true), clothMaterial, [0, 0.62, 0]);
  add(pot, new THREE.TorusGeometry(0.3, 0.03, 6, 18), ribbonMaterial, [0, 0.62, 0], [Math.PI / 2, 0, 0]);
  add(pot, new THREE.SphereGeometry(0.06, 8, 6), ribbonMaterial, [0.05, 0.6, 0.3]);
  add(pot, new THREE.CylinderGeometry(0.32, 0.32, 0.1, 18, 1, true), honeyMaterial, [0, 0.46, 0]);
  add(pot, new THREE.SphereGeometry(1, 10, 8), honeyMaterial, [0.12, 0.38, 0.36], [0, 0, 0], 0.07).scale.set(0.06, 0.13, 0.06);
  add(pot, new THREE.SphereGeometry(1, 10, 8), honeyMaterial, [-0.14, 0.4, 0.35], [0, 0, 0], 0.05).scale.set(0.05, 0.09, 0.05);
  // A honey dipper sticks out of the lid.
  const dipper = new THREE.Group();
  add(dipper, new THREE.CylinderGeometry(0.03, 0.03, 0.6, 6), material(0xb57a45), [0, 0.3, 0]);
  add(dipper, new THREE.CylinderGeometry(0.09, 0.09, 0.16, 8), honeyMaterial, [0, 0.62, 0]);
  dipper.position.set(0.12, 0.62, -0.05);
  dipper.rotation.z = -0.35;
  pot.add(dipper);
  pot.position.set(bearX + 1.55, 0.01, 1.5);
  pot.rotation.y = -0.4;
  pot.scale.setScalar(0.95);
  shadowed.add(pot);

  // Two apples on the blanket and a picnic basket on the other side of the board.
  const appleMaterial = material(0xe94b4b, { flatShading: false, roughness: 0.4 });
  const stemMaterial = material(0x6b4423);
  const leafMaterial = material(0x5cbf4a);
  for (const [x, z] of [[bearX - 0.55, 2], [bearX - 0.15, 2.2]]) {
    add(shadowed, new THREE.SphereGeometry(0.16, 12, 10), appleMaterial, [x, 0.15, z]);
    add(statics, new THREE.CylinderGeometry(0.015, 0.015, 0.1, 4), stemMaterial, [x, 0.33, z]);
    add(statics, new THREE.SphereGeometry(0.05, 6, 4), leafMaterial, [x + 0.05, 0.34, z], [0, 0, 0.6]).scale.set(0.07, 0.03, 0.04);
  }

  const basket = new THREE.Group();
  const wicker = material(0xd3a064);
  add(basket, new THREE.CylinderGeometry(0.5, 0.42, 0.5, 10), wicker, [0, 0.25, 0]);
  add(basket, new THREE.TorusGeometry(0.5, 0.04, 6, 12), material(0xb9844b), [0, 0.5, 0], [Math.PI / 2, 0, 0]);
  add(basket, new THREE.TorusGeometry(0.42, 0.035, 6, 14, Math.PI), material(0xb9844b), [0, 0.5, 0]);
  add(basket, new THREE.BoxGeometry(0.5, 0.06, 0.5), material(0xe25555), [0.05, 0.52, 0.05], [0.1, 0.4, -0.15]);
  add(basket, new THREE.SphereGeometry(0.13, 10, 8), appleMaterial, [-0.18, 0.55, 0.1]);
  add(basket, new THREE.SphereGeometry(0.12, 10, 8), material(0x9bd34a, { flatShading: false }), [0.12, 0.56, -0.12]);
  basket.position.set(-half - 2.1, 0, 1.2);
  basket.rotation.y = 0.5;
  shadowed.add(basket);

  // A garland of pennants hangs from tree to tree behind the board.
  const pennantColors = [0xe25555, 0xffc93c, 0x5bb3e8, 0x7bcf6a, 0xf28ad1];
  const pennantGeometry = own(new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-0.22, 0, 0), new THREE.Vector3(0.22, 0, 0), new THREE.Vector3(0, -0.45, 0),
  ]));
  pennantGeometry.computeVertexNormals();
  const pennantMaterials = pennantColors.map((c) => material(c, { side: THREE.DoubleSide }));
  const garland = (from, to, sag, count) => {
    const points = [];
    for (let i = 0; i <= 24; i++) {
      const p = i / 24;
      points.push(new THREE.Vector3().lerpVectors(from, to, p).add(new THREE.Vector3(0, -Math.sin(p * Math.PI) * sag, 0)));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    add(statics, new THREE.TubeGeometry(curve, 24, 0.025, 4), material(0xfff4e0), [0, 0, 0]);
    for (let i = 1; i < count; i++) {
      const point = curve.getPoint(i / count);
      const flag = new THREE.Mesh(pennantGeometry, pennantMaterials[i % pennantMaterials.length]);
      flag.position.copy(point);
      statics.add(flag);
    }
  };
  garland(new THREE.Vector3(-half - 5, 7.9, -7), new THREE.Vector3(bearX + 4, 7.9, -7), 0.9, 16);

  // Kenney trees, bushes and flowers: loaded (usually already cached by the
  // island), then merged. Their materials are shared with the island and stay.
  const natureGroup = new THREE.Group();
  let disposed = false;
  const natureMeshes = [];
  const flowerSpots = [];
  for (let i = 0; i < 30; i++) {
    const x = (random() - 0.5) * 24 + bearX / 2;
    const z = -4.5 + random() * 8.5;
    if (Math.abs(x) < half + 1.2 && z > -1.2 && z < 1.6) continue;
    if (Math.abs(x - bearX) < 2.4 && z > -1 && z < 2.8) continue;
    flowerSpots.push({ name: FLOWER_MODELS[i % FLOWER_MODELS.length], x, z, scale: 1.3 + random() * 0.4, rotation: random() * 6 });
  }
  // A band of flowers in front, so tall (portrait) screens show a blooming meadow.
  for (let i = 0; i < 26; i++) {
    const x = (random() - 0.5) * 18 + bearX / 2;
    const z = 2.6 + random() * 4.5;
    if (Math.abs(x - bearX - 0.5) < 2 && z < 3) continue;
    flowerSpots.push({ name: FLOWER_MODELS[i % FLOWER_MODELS.length], x, z, scale: 1.2 + random() * 0.4, rotation: random() * 6 });
  }
  const items = [...NATURE_ITEMS.map((item) => ({ ...item, x: item.x + bearX / 2 - 1, rotation: random() * 6 })), ...flowerSpots];
  const paths = [...new Set(items.map((item) => `nature/${item.name}.glb`))];
  Promise.all(paths.map((path) => loadModel(path).then((gltf) => [path, gltf])))
    .then((loaded) => {
      if (disposed) return;
      const models = new Map(loaded);
      for (const item of items) {
        const copy = models.get(`nature/${item.name}.glb`).scene.clone();
        copy.position.set(item.x, 0, item.z);
        copy.rotation.y = item.rotation;
        copy.scale.setScalar(item.scale);
        natureGroup.add(copy);
      }
      for (const mesh of mergeByMaterial(natureGroup, { castShadow: false })) {
        const name = mesh.material.name;
        mesh.material = own(mesh.material.clone());
        if (NATURE_COLORS[name] !== undefined) mesh.material.color.setHex(NATURE_COLORS[name]);
        mesh.material.flatShading = true;
        natureMeshes.push(mesh);
        scene.add(mesh);
      }
    })
    .catch((error) => console.warn('Meadow models not loaded.', error));

  for (const group of [statics, shadowed]) {
    for (const mesh of mergeByMaterial(group, { castShadow: group === shadowed })) {
      own(mesh.geometry);
      scene.add(mesh);
    }
  }

  // A few fluffy clouds drift slowly across the sky.
  const cloudMaterial = own(new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.55, fog: false }));
  const clouds = [[-14, 11.5, -26, 1.4], [-3, 13.5, -30, 1.8], [10, 11, -24, 1.2], [20, 13, -28, 1.6]].map(([x, y, z, size]) => {
    const parts = [[0, 0, 1], [-1.1, -0.25, 0.75], [1.15, -0.2, 0.8], [0.45, 0.45, 0.7], [-0.5, 0.35, 0.6]].map(([px, py, ps]) => {
      const puff = new THREE.SphereGeometry(ps, 10, 8);
      puff.scale(1, 0.8, 0.6);
      puff.translate(px, py, 0);
      return puff;
    });
    const cloud = new THREE.Mesh(own(mergeGeometries(parts)), cloudMaterial);
    for (const part of parts) part.dispose();
    cloud.position.set(x + bearX / 2, y, z);
    cloud.scale.setScalar(size);
    scene.add(cloud);
    return { cloud, x: x + bearX / 2 };
  });

  // Butterflies flutter along slow loops beside the board; a bee circles the honey pot.
  const flutterers = [];
  const wingGeometry = own(new THREE.CircleGeometry(0.16, 10));
  wingGeometry.rotateX(-Math.PI / 2);
  wingGeometry.translate(0.15, 0, 0);
  const bodyMaterial = material(0x3a2a20);
  const bodyGeometry = own(new THREE.CapsuleGeometry(0.03, 0.16, 3, 6));
  bodyGeometry.rotateX(Math.PI / 2);
  function flutterer(wingColor, size, path) {
    const group = new THREE.Group();
    group.add(new THREE.Mesh(bodyGeometry, bodyMaterial));
    const wingMaterial = material(wingColor, { side: THREE.DoubleSide, flatShading: false, emissive: wingColor, emissiveIntensity: 0.15 });
    const wings = [1, -1].map((side) => {
      const wing = new THREE.Mesh(wingGeometry, wingMaterial);
      wing.scale.set(side, 1, 1.25);
      group.add(wing);
      return wing;
    });
    group.scale.setScalar(size);
    scene.add(group);
    flutterers.push({ group, wings, ...path });
  }
  flutterer(0xff8fc8, 1.3, { centre: [-half - 2.4, 1.8, 1.6], radius: [1.3, 0.5, 0.9], speed: 0.55, flap: 14, phase: 0 });
  flutterer(0xffc93c, 1.2, { centre: [bearX + 2.4, 2.1, 1.2], radius: [1.1, 0.6, 0.8], speed: 0.7, flap: 16, phase: 2 });
  flutterer(0x8fd3ff, 1.1, { centre: [-half - 1, 4.2, -1.8], radius: [2.2, 0.6, 1.2], speed: 0.4, flap: 13, phase: 4 });

  const bee = new THREE.Group();
  const beeBody = new THREE.Mesh(own(new THREE.SphereGeometry(0.1, 10, 8)), material(0xffcf33, { flatShading: false }));
  beeBody.scale.set(1, 0.9, 1.3);
  bee.add(beeBody);
  for (const z of [-0.03, 0.05]) {
    const stripe = new THREE.Mesh(own(new THREE.TorusGeometry(0.093, 0.022, 4, 12)), bodyMaterial);
    stripe.position.z = z;
    bee.add(stripe);
  }
  const beeWingMaterial = own(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, side: THREE.DoubleSide }));
  const beeWings = [1, -1].map((side) => {
    const wing = new THREE.Mesh(wingGeometry, beeWingMaterial);
    wing.scale.set(side * 0.55, 1, 0.6);
    wing.position.y = 0.07;
    bee.add(wing);
    return wing;
  });
  scene.add(bee);
  const potCentre = pot.position.clone();

  return {
    update(dt, time) {
      for (const { cloud, x } of clouds) cloud.position.x = x + Math.sin(time * 0.05 + x) * 2;
      for (const f of flutterers) {
        const t = time * f.speed + f.phase;
        const [cx, cy, cz] = f.centre;
        const [rx, ry, rz] = f.radius;
        f.group.position.set(cx + Math.sin(t) * rx, cy + Math.sin(t * 2.3) * ry, cz + Math.cos(t) * rz);
        f.group.rotation.y = Math.atan2(Math.cos(t) * rx, -Math.sin(t) * rz);
        const flap = Math.sin(time * f.flap) * 0.9;
        f.wings[0].rotation.z = flap;
        f.wings[1].rotation.z = -flap;
      }
      const b = time * 1.6;
      bee.position.set(potCentre.x + Math.cos(b) * 0.75, potCentre.y + 1.05 + Math.sin(time * 5) * 0.06, potCentre.z + Math.sin(b) * 0.55);
      bee.rotation.y = -b;
      const buzz = Math.sin(time * 60) * 0.6;
      beeWings[0].rotation.z = buzz;
      beeWings[1].rotation.z = -buzz;
    },

    dispose() {
      disposed = true;
      for (const mesh of natureMeshes) mesh.geometry.dispose();
      for (const thing of owned) thing.dispose?.();
    },
  };
}
