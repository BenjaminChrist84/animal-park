// Evening lights on the island: lamp posts, the glow around lamps and fairy
// lights, and warm pools of light on the ground. None of them is a real light
// (that would be too slow on tablets): the glass glows, and soft additive
// sprites fake the light. They fade in with the `lightsOn` amount (0..1).
import * as THREE from 'three';
import { bulbMaterial, lampGlass } from './standDecor.js';
import { mergeByMaterial } from './merge.js';

const POST_COLOR = 0x3d4a5c;
const WARM = 0xffc070;

function radialTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const postMaterial = new THREE.MeshStandardMaterial({ color: POST_COLOR, flatShading: true, roughness: 0.7 });
const woodMaterial = new THREE.MeshStandardMaterial({ color: 0x8a5a33, flatShading: true, roughness: 0.9 });

const LIGHT_HEIGHT = 1.62;
const LAMP_SCALE = 0.85;

// A small wooden lamp post with a lantern on top. Returns the post and where its light is.
function lampPost(position) {
  const post = new THREE.Group();
  const part = (geometry, y, material = postMaterial) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.y = y;
    mesh.castShadow = material !== lampGlass;
    post.add(mesh);
    return mesh;
  };
  part(new THREE.CylinderGeometry(0.16, 0.2, 0.14, 6), 0.07, woodMaterial);
  part(new THREE.CylinderGeometry(0.07, 0.08, 1.35, 6), 0.72, woodMaterial);
  part(new THREE.CylinderGeometry(0.15, 0.13, 0.05, 6), 1.42);
  part(new THREE.CylinderGeometry(0.14, 0.12, 0.3, 6), LIGHT_HEIGHT, lampGlass);
  part(new THREE.ConeGeometry(0.22, 0.2, 6), 1.86);
  part(new THREE.SphereGeometry(0.05, 6, 4), 1.98);
  post.position.copy(position);
  post.scale.setScalar(LAMP_SCALE);
  return { post, light: position.clone().setY(position.y + LIGHT_HEIGHT * LAMP_SCALE) };
}

export function createLamps() {
  const posts = new THREE.Group();
  const bigHalos = [];
  const smallHalos = [];
  const pools = [];

  return {
    addPost(position) {
      const { post, light } = lampPost(position);
      posts.add(post);
      bigHalos.push({ position: light, color: WARM });
      pools.push({ position: position.clone(), radius: 1.6 });
    },
    addLantern(position) {
      bigHalos.push({ position, color: WARM });
    },
    addBulb(position, color) {
      smallHalos.push({ position, color });
    },
    addPool(position, radius) {
      pools.push({ position, radius });
    },

    // Builds the merged meshes; call once after everything was added.
    build(scene) {
      for (const mesh of mergeByMaterial(posts)) scene.add(mesh);

      const texture = radialTexture();
      const halo = (items, size) => {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(items.flatMap((h) => h.position.toArray()), 3));
        const colors = items.flatMap((h) => new THREE.Color(h.color).toArray());
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        const points = new THREE.Points(
          geometry,
          new THREE.PointsMaterial({ size, map: texture, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }),
        );
        scene.add(points);
        return points;
      };
      this.bigHalo = halo(bigHalos, 2.4);
      this.smallHalo = halo(smallHalos, 0.55);

      const discs = pools.map(({ position, radius }) => {
        const geometry = new THREE.CircleGeometry(radius, 20);
        geometry.rotateX(-Math.PI / 2);
        geometry.translate(position.x, 0.05, position.z);
        return geometry;
      });
      const root = new THREE.Group();
      for (const geometry of discs) root.add(new THREE.Mesh(geometry));
      const poolMaterial = new THREE.MeshBasicMaterial({ color: 0xffa94d, map: texture, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
      root.traverse((object) => {
        if (object.isMesh) object.material = poolMaterial;
      });
      [this.pools] = mergeByMaterial(root, { castShadow: false, receiveShadow: false });
      this.pools.renderOrder = 1;
      scene.add(this.pools);
    },

    // `amount` 0..1: how much the lights are on.
    set(amount, time) {
      lampGlass.emissiveIntensity = 0.1 + amount * 2.2;
      bulbMaterial.color.setScalar(0.72 + amount * 0.28);
      const on = amount > 0.01;
      this.bigHalo.visible = this.smallHalo.visible = this.pools.visible = on;
      if (!on) return;
      this.bigHalo.material.opacity = amount * (0.85 + Math.sin(time * 3.1) * 0.05);
      this.smallHalo.material.opacity = amount * (0.8 + Math.sin(time * 4.3) * 0.12);
      this.pools.material.opacity = amount * 0.42;
    },
  };
}
