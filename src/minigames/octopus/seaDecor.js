// Procedural textures and small models for the octopus maze's underwater world:
// caustic light, sand, sprites, coral walls, starfish, shells, anemones, fish.
// Everything is built in code, so the maze needs no asset files.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// A deterministic random for the textures, so they look the same every round.
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTexture(width, height, draw, { repeat = false, color = true } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

// --- Textures ---------------------------------------------------------------

// Bright wobbly lines like sunlight through waves (tileable Worley F2 - F1).
export function causticTexture() {
  const random = seeded(7);
  const size = 256;
  const points = Array.from({ length: 14 }, () => [random(), random()]);
  return canvasTexture(size, size, (ctx) => {
    const image = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let f1 = 9;
        let f2 = 9;
        for (const [px, py] of points) {
          let dx = Math.abs(x / size - px);
          let dy = Math.abs(y / size - py);
          dx = Math.min(dx, 1 - dx);
          dy = Math.min(dy, 1 - dy);
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < f1) [f1, f2] = [d, f1];
          else if (d < f2) f2 = d;
        }
        const edge = Math.max(0, 1 - (f2 - f1) / 0.05);
        const v = Math.pow(edge, 2.2) * 255;
        const i = (y * size + x) * 4;
        image.data[i] = v * 0.85;
        image.data[i + 1] = v;
        image.data[i + 2] = v;
        image.data[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
  }, { repeat: true });
}

// Sand with soft ripples and little grains.
export function sandTexture() {
  const random = seeded(11);
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#ead39c';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const wave = Math.sin((y / h) * Math.PI * 8) * 0.5 + 0.5;
      ctx.fillStyle = `rgba(214, 186, 128, ${0.12 * wave})`;
      for (let x = 0; x < w; x += 8) {
        const off = Math.sin((x / w) * Math.PI * 4) * 3;
        ctx.fillRect(x, y + off, 8, 2);
      }
    }
    for (let i = 0; i < 900; i++) {
      const light = random() < 0.5;
      ctx.fillStyle = light ? 'rgba(255, 248, 225, 0.55)' : 'rgba(190, 158, 104, 0.35)';
      ctx.fillRect(random() * w, random() * h, 1 + random() * 1.5, 1 + random() * 1.5);
    }
  }, { repeat: true });
}

// The water behind everything: light at the surface, deep blue further down.
export function waterTexture() {
  return canvasTexture(4, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#8be0f7');
    g.addColorStop(0.45, '#3fa7d6');
    g.addColorStop(1, '#1f6fa8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

// White in the middle, fading to black at the border; used to fade the caustics out.
export function radialFadeTexture() {
  return canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w / 2);
    g.addColorStop(0, '#fff');
    g.addColorStop(1, '#000');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, { color: false });
}

// A soft vertical light shaft.
export function beamTexture() {
  return canvasTexture(64, 256, (ctx, w, h) => {
    const across = ctx.createLinearGradient(0, 0, w, 0);
    across.addColorStop(0, 'rgba(255,255,255,0)');
    across.addColorStop(0.5, 'rgba(255,255,255,1)');
    across.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = across;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'destination-in';
    const down = ctx.createLinearGradient(0, 0, 0, h);
    down.addColorStop(0, 'rgba(0,0,0,1)');
    down.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = down;
    ctx.fillRect(0, 0, w, h);
  });
}

function starPath(ctx, cx, cy, outer, inner, points = 5) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  ctx.closePath();
}

// Sprite pictures for effects: heart, sparkle, bubble and dizzy star.
export function spriteTextures() {
  const heart = canvasTexture(64, 64, (ctx) => {
    ctx.fillStyle = '#ff5c8a';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(32, 56);
    ctx.bezierCurveTo(4, 36, 4, 10, 20, 10);
    ctx.bezierCurveTo(28, 10, 32, 18, 32, 20);
    ctx.bezierCurveTo(32, 18, 36, 10, 44, 10);
    ctx.bezierCurveTo(60, 10, 60, 36, 32, 56);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.ellipse(20, 20, 5, 3, -0.6, 0, Math.PI * 2);
    ctx.fill();
  });
  const sparkle = canvasTexture(64, 64, (ctx) => {
    const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
    glow.addColorStop(0, 'rgba(255,255,255,0.9)');
    glow.addColorStop(0.3, 'rgba(255,250,220,0.35)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#fff';
    starPath(ctx, 32, 32, 30, 4, 4);
    ctx.fill();
  });
  const bubble = canvasTexture(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 18, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,0.08)');
    g.addColorStop(0.85, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(32, 32, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.ellipse(23, 22, 7, 4, -0.7, 0, Math.PI * 2);
    ctx.fill();
  });
  const star = canvasTexture(64, 64, (ctx) => {
    ctx.fillStyle = '#ffd23f';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    starPath(ctx, 32, 33, 27, 12);
    ctx.fill();
    ctx.stroke();
  });
  return { heart, sparkle, bubble, star };
}

// --- Geometry helpers -------------------------------------------------------

// Every part is made non-indexed with position, normal and a vertex colour, so
// parts can be merged into one geometry.
function part(geometry, { position = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1], shade = null } = {}) {
  let g = geometry.index ? geometry.toNonIndexed() : geometry;
  for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
  g.applyMatrix4(
    new THREE.Matrix4().compose(
      new THREE.Vector3(...position),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
      new THREE.Vector3(...scale),
    ),
  );
  const positions = g.attributes.position;
  const colors = new Float32Array(positions.count * 3);
  for (let i = 0; i < positions.count; i++) {
    const v = shade ? shade(positions.getY(i)) : 1;
    colors.set([v, v, v], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

function merge(parts) {
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return merged;
}

// Bakes many small static models into one mesh with vertex colours, so they cost
// a single draw call. The source geometries and materials are disposed.
export function bake(objects, { flatShading = false, roughness = 0.75 } = {}) {
  const parts = [];
  for (const object of objects) {
    object.updateMatrixWorld(true);
    object.traverse((child) => {
      if (!child.isMesh) return;
      let g = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
      for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
      g.clearGroups();
      g.applyMatrix4(child.matrixWorld);
      const color = child.material.color.clone();
      if (child.material.emissive) color.add(child.material.emissive.clone().multiplyScalar(child.material.emissiveIntensity ?? 1));
      const colors = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3) colors.set([color.r, color.g, color.b], i);
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      parts.push(g);
      child.geometry.dispose();
      child.material.dispose();
    });
  }
  const mesh = new THREE.Mesh(
    parts.length ? merge(parts) : new THREE.BufferGeometry(),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness, flatShading }),
  );
  mesh.receiveShadow = true;
  return mesh;
}

// --- Coral walls ------------------------------------------------------------

// Three kinds of coral wall, each lying along x and standing on y = 0: a solid
// rounded body (so a wall always reads as a wall) with bubbly, branching or
// knobbly tops. Darker at the foot, lighter at the top.
export function coralWallGeometries(length, height, thickness) {
  const shade = (y) => 0.62 + 0.45 * Math.min(1, Math.max(0, y / (height * 1.25)));
  const body = () => part(new RoundedBoxGeometry(length, height, thickness, 2, thickness * 0.45), { position: [0, height / 2, 0], shade });

  const bubbly = [body()];
  [-0.4, -0.13, 0.15, 0.4].forEach((x, i) => {
    const r = thickness * (0.62 + (i % 2) * 0.18);
    bubbly.push(part(new THREE.SphereGeometry(r, 10, 8), { position: [x * length, height - r * 0.2, 0], shade }));
  });

  const branching = [body()];
  [[-0.32, 0.5], [-0.05, -0.3], [0.28, 0.35]].forEach(([x, lean]) => {
    const h = height * 0.42;
    branching.push(part(new THREE.CapsuleGeometry(thickness * 0.24, h, 3, 8), { position: [x * length + lean * 0.06, height + h * 0.35, 0], rotation: [0, 0, lean], shade }));
    branching.push(part(new THREE.SphereGeometry(thickness * 0.36, 8, 6), { position: [x * length + lean * 0.2, height + h * 0.85, 0], shade: () => 1.2 }));
  });

  const knobbly = [body()];
  knobbly.push(part(new THREE.CylinderGeometry(thickness * 0.55, thickness * 0.55, length * 0.86, 12, 1), { position: [0, height, 0], rotation: [0, 0, Math.PI / 2], shade }));
  [-0.3, 0, 0.3].forEach((x) => {
    knobbly.push(part(new THREE.SphereGeometry(thickness * 0.3, 8, 6), { position: [x * length, height + thickness * 0.5, thickness * 0.2], shade: () => 1.15 }));
  });

  return [merge(bubbly), merge(branching), merge(knobbly)];
}

// A round coral knob for the corners where walls meet.
export function coralPostGeometry(height, radius) {
  const shade = (y) => 0.62 + 0.5 * Math.min(1, Math.max(0, y / (height * 1.2)));
  return merge([
    part(new THREE.CylinderGeometry(radius, radius * 1.15, height, 12), { position: [0, height / 2, 0], shade }),
    part(new THREE.SphereGeometry(radius * 1.25, 12, 8), { position: [0, height + radius * 0.3, 0], shade }),
  ]);
}

// --- Small decorations ------------------------------------------------------

function standard(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });
}

export function createStarfish(color, size = 0.14) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? size : size * 0.45;
    const a = (i / 10) * Math.PI * 2;
    const x = Math.sin(a) * r;
    const y = Math.cos(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: size * 0.12, bevelEnabled: true, bevelThickness: size * 0.12, bevelSize: size * 0.12, bevelSegments: 2 });
  const star = new THREE.Mesh(geometry, standard(color, { roughness: 0.9 }));
  star.rotation.x = -Math.PI / 2;
  star.position.y = 0.02;
  const group = new THREE.Group();
  group.add(star);
  return group;
}

export function createShell(random) {
  const group = new THREE.Group();
  const colors = [0xffd1dc, 0xfff0d6, 0xffc9a8, 0xe9d5ff];
  const mat = standard(colors[Math.floor(random() * colors.length)], { flatShading: true });
  if (random() < 0.5) {
    // Scallop: a flat fan with ribs.
    const fan = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.05, 9, 1, false, -Math.PI / 2.4, Math.PI / 1.2), mat);
    fan.position.y = 0.025;
    group.add(fan);
  } else {
    // Snail shell: a stack of shrinking rings.
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.SphereGeometry(0.07 - i * 0.018, 10, 8), mat);
      ring.position.set(i * 0.045, 0.05 + i * 0.02, 0);
      group.add(ring);
    }
  }
  return group;
}

export function createRock(random) {
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18 + random() * 0.2, 0), standard(random() < 0.5 ? 0x8a9bb0 : 0x9fb3a6, { flatShading: true }));
  rock.scale.set(1, 0.55 + random() * 0.3, 1);
  rock.rotation.y = random() * Math.PI;
  rock.position.y = 0.06;
  rock.castShadow = true;
  const group = new THREE.Group();
  group.add(rock);
  return group;
}

// A sea anemone: a stem with a crown of soft tentacles that sway.
export function createAnemone(random) {
  const palettes = [[0xff7fb0, 0xffd1e3], [0xffa64d, 0xffe0b3], [0x9b7bff, 0xe3d9ff], [0x4fd1c5, 0xc6fff6]];
  const [base, tip] = palettes[Math.floor(random() * palettes.length)];
  const group = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.14, 10), standard(base));
  stem.position.y = 0.07;
  group.add(stem);
  const crown = new THREE.Group();
  crown.position.y = 0.14;
  const armMat = standard(base);
  const tipMat = standard(tip, { emissive: tip, emissiveIntensity: 0.15 });
  const count = 9;
  for (let i = 0; i < count; i++) {
    const pivot = new THREE.Group();
    const a = (i / count) * Math.PI * 2;
    pivot.position.set(Math.sin(a) * 0.06, 0, Math.cos(a) * 0.06);
    pivot.rotation.set(Math.cos(a) * 0.6, 0, -Math.sin(a) * 0.6);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.11, 2, 6), armMat);
    arm.position.y = 0.07;
    const end = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), tipMat);
    end.position.y = 0.14;
    pivot.add(arm, end);
    crown.add(pivot);
  }
  group.add(crown);
  // One draw call per anemone; it sways and breathes as a whole.
  const baked = bake([group]);
  baked.userData.update = (time, phase) => {
    baked.rotation.x = Math.sin(time * 1.3 + phase) * 0.08;
    baked.rotation.z = Math.cos(time * 1.1 + phase) * 0.08;
    baked.userData.size ??= baked.scale.x;
    const breath = Math.sin(time * 1.8 + phase);
    baked.scale.set(1 + breath * 0.05, 1 - breath * 0.04, 1 + breath * 0.05).multiplyScalar(baked.userData.size);
  };
  return baked;
}

export function createSeaweed(random) {
  const blades = new THREE.Group();
  const mat = standard(random() < 0.5 ? 0x3aa66b : 0x58c27d);
  const count = 2 + Math.floor(random() * 2);
  for (let i = 0; i < count; i++) {
    const height = 0.45 + random() * 0.45;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.05, height, 5), mat.clone());
    blade.position.set((random() - 0.5) * 0.12, height / 2, (random() - 0.5) * 0.12);
    blade.rotation.z = (random() - 0.5) * 0.4;
    blades.add(blade);
  }
  mat.dispose();
  const group = new THREE.Group();
  group.add(bake([blades], { flatShading: true }));
  return group;
}

// A small round fish facing +z, with a tail that wags.
export function createFish(color) {
  const group = new THREE.Group();
  const mat = standard(color, { roughness: 0.5 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), mat);
  body.scale.set(0.6, 0.9, 1.2);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.11, 4), mat);
  tail.rotation.x = Math.PI / 2;
  tail.scale.set(0.3, 1, 1);
  const tailPivot = new THREE.Group();
  tailPivot.position.z = -0.1;
  tail.position.z = -0.04;
  tailPivot.add(tail);
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.08, 4), mat);
  fin.position.set(0, 0.09, -0.01);
  fin.scale.set(0.3, 1, 1);
  const still = new THREE.Group();
  still.add(body, fin);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), standard(0x1d1d1d));
    eye.position.set(side * 0.05, 0.02, 0.07);
    still.add(eye);
  }
  tail.material = mat.clone();
  group.add(bake([still]), tailPivot);
  group.userData.tail = tailPivot;
  return group;
}
