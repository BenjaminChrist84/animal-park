// Sky, sun, clouds and the sea around the island.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const HORIZON = 0xd4efff;
const ZENITH = 0x5bb8f5;

function createSky() {
  const geometry = new THREE.SphereGeometry(150, 24, 12);
  const colors = [];
  const horizon = new THREE.Color(HORIZON);
  const zenith = new THREE.Color(ZENITH);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const height = Math.max(0, position.getY(i) / 150);
    const color = horizon.clone().lerp(zenith, Math.pow(height, 0.6));
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const sky = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -1;
  return sky;
}

function createCloud(random) {
  const puffs = [];
  const count = 3 + Math.floor(random() * 3);
  for (let i = 0; i < count; i++) {
    const radius = 1.2 + random() * 1.2;
    const puff = new THREE.IcosahedronGeometry(radius, 1);
    puff.translate((i - count / 2) * 1.6, random() * 0.6, (random() - 0.5) * 1.2);
    puffs.push(puff);
  }
  const geometry = mergeGeometries(puffs);
  geometry.scale(1, 0.6, 1);
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1, emissive: 0xdde8f0, emissiveIntensity: 0.5 }));
}

// The sea: a low-poly plane whose vertices rise and fall in gentle waves.
// Wave crests are lighter, and the water is turquoise near the island.
function createWater() {
  const geometry = new THREE.PlaneGeometry(200, 200, 90, 90);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshStandardMaterial({ color: 0x2f9fe0, flatShading: true, roughness: 0.3, metalness: 0 });
  const uniforms = { uTime: { value: 0 } };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float uTime;\nvarying float vWave;\nvarying float vDistance;',
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 worldPoint = modelMatrix * vec4(transformed, 1.0);
        float wave = sin(worldPoint.x * 0.35 + uTime * 1.1) * 0.07
          + sin(worldPoint.z * 0.42 + uTime * 0.8) * 0.06
          + sin((worldPoint.x + worldPoint.z) * 0.9 + uTime * 1.9) * 0.03;
        transformed.y += wave;
        vWave = wave;
        vDistance = length(worldPoint.xz);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying float vWave;\nvarying float vDistance;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 shallow = vec3(0.32, 0.85, 0.85);
        diffuseColor.rgb = mix(shallow, diffuseColor.rgb, smoothstep(19.0, 32.0, vDistance));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.98, 1.0), smoothstep(0.09, 0.15, vWave) * 0.6);`,
      );
  };
  const water = new THREE.Mesh(geometry, material);
  water.position.y = -0.25;
  water.receiveShadow = true;
  return { water, uniforms };
}

// White foam around the beach that swells and fades like small breakers.
function createFoam(radius) {
  const foam = new THREE.Mesh(
    new THREE.RingGeometry(radius - 0.4, radius + 0.9, 64, 1),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }),
  );
  foam.rotation.x = -Math.PI / 2;
  foam.position.y = -0.1;
  return foam;
}

export function createLights(scene) {
  scene.add(new THREE.HemisphereLight(0xe4f4ff, 0x8fae6a, 1.5));
  const sun = new THREE.DirectionalLight(0xfff0d6, 2.3);
  sun.position.set(12, 22, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 3;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 70 });
  scene.add(sun);
}

export function createEnvironment(scene, { shoreRadius, random }) {
  scene.background = new THREE.Color(HORIZON);
  scene.fog = new THREE.Fog(HORIZON, 35, 90);
  scene.add(createSky());

  const { water, uniforms } = createWater();
  const foam = createFoam(shoreRadius);
  scene.add(water, foam);

  const clouds = [];
  for (let i = 0; i < 7; i++) {
    const cloud = createCloud(random);
    const angle = (i / 7) * Math.PI * 2 + random();
    const distance = 30 + random() * 25;
    cloud.position.set(Math.cos(angle) * distance, 16 + random() * 8, Math.sin(angle) * distance);
    scene.add(cloud);
    clouds.push({ cloud, angle, distance, speed: 0.008 + random() * 0.01 });
  }

  return {
    update(dt, time) {
      uniforms.uTime.value = time;
      const swell = Math.sin(time * 0.9);
      foam.scale.setScalar(1 + swell * 0.012);
      foam.material.opacity = 0.35 + swell * 0.2;
      for (const entry of clouds) {
        entry.angle += entry.speed * dt;
        entry.cloud.position.x = Math.cos(entry.angle) * entry.distance;
        entry.cloud.position.z = Math.sin(entry.angle) * entry.distance;
      }
    },
  };
}
