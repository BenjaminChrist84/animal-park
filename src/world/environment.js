// Lights, clouds and the sea around the island. The sky itself is in sky.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createSky } from './sky.js';

// One material for all clouds, so their glow follows the time of day together.
const cloudMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1, emissive: 0xdde8f0, emissiveIntensity: 0.5 });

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
  return new THREE.Mesh(geometry, cloudMaterial);
}

// The sea: a low-poly plane whose vertices rise and fall in gentle waves.
// Wave crests are lighter, and the water is turquoise near the island.
function createWater(shoreRadius) {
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
        diffuseColor.rgb = mix(shallow, diffuseColor.rgb, smoothstep(${(shoreRadius + 1).toFixed(1)}, ${(shoreRadius + 14).toFixed(1)}, vDistance));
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

// The sky light, one directional light for the sun (or the moon at night),
// and two warm point lights for the evening: one over the fountain on the
// plaza, one that moves to the stand the avatar is near (see world.js). Four
// lights in all, for tablets; only the directional light casts shadows.
export function createLights(scene) {
  const hemisphere = new THREE.HemisphereLight(0xe4f4ff, 0x8fae6a, 1.5);
  const sun = new THREE.DirectionalLight(0xfff0d6, 2.3);
  sun.position.set(12, 22, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 3;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 100 });
  scene.add(hemisphere, sun);

  // The point lights stay in the scene by day with intensity 0, so the
  // shaders never have to be rebuilt when they switch on.
  const lamps = [new THREE.Vector3(0, 3.6, 0), new THREE.Vector3(0, 2.6, 0)].map((position) => {
    const lamp = new THREE.PointLight(0xffb36b, 0, 13, 1.4);
    lamp.position.copy(position);
    // 0..1: how much of the evening light this lamp gives.
    lamp.userData.weight = 1;
    scene.add(lamp);
    return lamp;
  });

  return { hemisphere, sun, lamps };
}

// Lowest angle of the light that casts shadows; a lower sun would stretch the
// shadows across the whole island.
const MIN_SHADOW_ELEVATION = Math.sin(THREE.MathUtils.degToRad(16));
const lightDirection = new THREE.Vector3();

export function applyDaylightToLights({ hemisphere, sun, lamps }, state) {
  hemisphere.color.copy(state.hemisphereSky);
  hemisphere.groundColor.copy(state.hemisphereGround);
  hemisphere.intensity = state.hemisphereIntensity;

  // By day the sun lights the island, at night the moon does.
  const bySun = state.sunIntensity >= state.moonIntensity;
  lightDirection.copy(bySun ? state.sunDirection : state.moonDirection);
  if (lightDirection.y < MIN_SHADOW_ELEVATION) {
    const flat = Math.hypot(lightDirection.x, lightDirection.z) || 1;
    const scale = Math.sqrt(1 - MIN_SHADOW_ELEVATION ** 2) / flat;
    lightDirection.set(lightDirection.x * scale, MIN_SHADOW_ELEVATION, lightDirection.z * scale);
  }
  sun.position.copy(lightDirection).multiplyScalar(30);
  sun.color.copy(bySun ? state.sunColor : state.moonColor);
  sun.intensity = bySun ? state.sunIntensity : state.moonIntensity;

  for (const lamp of lamps) lamp.intensity = state.lightsOn * 9 * lamp.userData.weight;
}

const DAY_FOAM = new THREE.Color(0xffffff);
const NIGHT_FOAM = new THREE.Color(0x7586b8);

export function createEnvironment(scene, { shoreRadius, random }) {
  scene.background = new THREE.Color();
  scene.fog = new THREE.Fog(0xffffff, 50, 125);
  const sky = createSky(scene);

  const { water, uniforms } = createWater(shoreRadius);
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

  let foamOpacity = 0.5;
  return {
    update(dt, time) {
      uniforms.uTime.value = time;
      const swell = Math.sin(time * 0.9);
      foam.scale.setScalar(1 + swell * 0.012);
      foam.material.opacity = (0.35 + swell * 0.2) * foamOpacity;
      for (const entry of clouds) {
        entry.angle += entry.speed * dt;
        entry.cloud.position.x = Math.cos(entry.angle) * entry.distance;
        entry.cloud.position.z = Math.sin(entry.angle) * entry.distance;
      }
    },

    // `state` is the blended daylight state (see daynight.js).
    applyDaylight(state, time, cameraPosition) {
      sky.apply(state, time, cameraPosition);
      scene.background.copy(state.skyHorizon);
      scene.fog.color.copy(state.skyHorizon);
      cloudMaterial.emissive.copy(state.cloudGlow);
      const night = state.stars;
      cloudMaterial.color.setRGB(1 - night * 0.6, 1 - night * 0.55, 1 - night * 0.4);
      foam.material.color.copy(DAY_FOAM).lerp(NIGHT_FOAM, night);
      foamOpacity = 1 - night * 0.4;
    },
  };
}
