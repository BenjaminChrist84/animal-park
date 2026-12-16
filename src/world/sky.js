// The sky dome with its colour gradient, the sun, the moon with its real phase, and the stars.
import * as THREE from 'three';
import { directionOf } from './daylight.js';

const SKY_RADIUS = 150;
const BODY_DISTANCE = 125;

function createDome() {
  const uniforms = {
    uZenith: { value: new THREE.Color() },
    uHorizon: { value: new THREE.Color() },
    uGlowColor: { value: new THREE.Color(0xff9a5a) },
    uGlow: { value: 0 },
    uSunDirection: { value: new THREE.Vector3(0, 1, 0) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vDirection;
      void main() {
        vDirection = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uGlowColor;
      uniform float uGlow;
      uniform vec3 uSunDirection;
      varying vec3 vDirection;
      void main() {
        vec3 direction = normalize(vDirection);
        float height = max(direction.y, 0.0);
        vec3 color = mix(uHorizon, uZenith, pow(height, 0.6));
        // Warm glow around the sun at sunrise and sunset, strongest at the horizon.
        float towardsSun = max(dot(direction, uSunDirection), 0.0);
        color += uGlowColor * uGlow * (pow(towardsSun, 6.0) * 0.8 + pow(towardsSun, 2.0) * 0.25) * (1.0 - height * 0.7);
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(SKY_RADIUS, 32, 16), material);
  dome.renderOrder = -2;
  return { dome, uniforms };
}

function createStars() {
  const random = (() => {
    let seed = 11;
    return () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
  })();
  const positions = [];
  const colors = [];
  for (let i = 0; i < 420; i++) {
    // Only above the horizon. Many stars sit low, in the strip of sky the camera sees.
    const elevation = i % 2 ? (1.5 + random() * 12) * (Math.PI / 180) : Math.asin(0.05 + random() * 0.95);
    const azimuth = random() * Math.PI * 2;
    positions.push(Math.cos(elevation) * Math.sin(azimuth) * 140, Math.sin(elevation) * 140, Math.cos(elevation) * Math.cos(azimuth) * 140);
    const brightness = 0.55 + random() * 0.45;
    const warm = random() < 0.2;
    colors.push(brightness, brightness * (warm ? 0.92 : 0.97), brightness * (warm ? 0.8 : 1));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size: 2.4,
    sizeAttenuation: false,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  const stars = new THREE.Points(geometry, material);
  stars.renderOrder = -1;
  return stars;
}

function glowTexture(inner, outer) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(0.22, inner);
  gradient.addColorStop(0.3, outer);
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createSun() {
  const material = new THREE.SpriteMaterial({
    map: glowTexture('rgba(255,252,235,1)', 'rgba(255,230,160,0.45)'),
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const sun = new THREE.Sprite(material);
  sun.scale.setScalar(16);
  sun.renderOrder = -1;
  return sun;
}

// Draws the moon with its phase: each pixel of the disc is lit if its surface
// normal faces the sun. Phase 0 is new moon, 0.5 full moon; waxing moons are lit on the right.
function drawMoon(context, size, phase) {
  context.clearRect(0, 0, size, size);
  const centre = size / 2;
  const radius = size * 0.3;

  const glow = context.createRadialGradient(centre, centre, radius * 0.9, centre, centre, size / 2);
  const glowStrength = 0.1 + 0.35 * (1 - Math.cos(2 * Math.PI * phase)) / 2;
  glow.addColorStop(0, `rgba(200,215,255,${glowStrength})`);
  glow.addColorStop(1, 'rgba(200,215,255,0)');
  context.fillStyle = glow;
  context.fillRect(0, 0, size, size);

  const image = context.getImageData(0, 0, size, size);
  const angle = 2 * Math.PI * phase;
  const light = { x: Math.sin(angle), z: -Math.cos(angle) };
  const craters = [[-0.3, -0.25, 0.22], [0.25, 0.1, 0.18], [-0.05, 0.4, 0.14], [0.35, -0.4, 0.1]];
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const x = (px + 0.5 - centre) / radius;
      const y = (py + 0.5 - centre) / radius;
      const r2 = x * x + y * y;
      if (r2 > 1) continue;
      const z = Math.sqrt(1 - r2);
      const lit = Math.min(1, Math.max(0, (x * light.x + z * light.z) * 8 + 0.5));
      const crater = craters.some(([cx, cy, cr]) => (x - cx) ** 2 + (y - cy) ** 2 < cr * cr) ? 0.86 : 1;
      const edge = Math.min(1, (1 - Math.sqrt(r2)) * radius);
      const i = (py * size + px) * 4;
      // Only the lit part; the dark side is a separate sprite that shows at night only.
      // Inside the disc the glow gives way, so the dark side stays see-through.
      const glowAlpha = (image.data[i + 3] / 255) * (1 - edge);
      const alpha = Math.max(lit * edge, glowAlpha);
      const moonShare = alpha > 0 ? (lit * edge) / alpha : 0;
      image.data[i] = Math.round(200 + (255 * crater - 200) * moonShare);
      image.data[i + 1] = Math.round(215 + (248 * crater - 215) * moonShare);
      image.data[i + 2] = Math.round(255 + (230 * crater - 255) * moonShare);
      image.data[i + 3] = Math.round(255 * alpha);
    }
  }
  context.putImageData(image, 0, 0);
}

function createMoon() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, fog: false }));
  moon.scale.setScalar(15);
  moon.renderOrder = -1;

  // The dark side of the moon, faintly visible against the night sky.
  const darkCanvas = document.createElement('canvas');
  darkCanvas.width = darkCanvas.height = size;
  const darkContext = darkCanvas.getContext('2d');
  darkContext.beginPath();
  darkContext.arc(size / 2, size / 2, size * 0.3 - 0.5, 0, Math.PI * 2);
  darkContext.fillStyle = '#28304f';
  darkContext.fill();
  const darkTexture = new THREE.CanvasTexture(darkCanvas);
  darkTexture.colorSpace = THREE.SRGBColorSpace;
  const dark = new THREE.Sprite(new THREE.SpriteMaterial({ map: darkTexture, transparent: true, depthWrite: false, fog: false }));
  dark.scale.setScalar(15);
  dark.renderOrder = -1.5;
  let drawnPhase = -1;
  return {
    moon,
    dark,
    setPhase(phase) {
      if (Math.abs(phase - drawnPhase) < 0.004) return;
      drawnPhase = phase;
      drawMoon(context, size, phase);
      texture.needsUpdate = true;
    },
  };
}

const WHITE = new THREE.Color(0xffffff);
const DEG = Math.PI / 180;
// Highest point of the sun and the moon in the picture (degrees above the horizon).
const SHOWN_MAX_ELEVATION = 3.6;

// The camera always looks north and sees only a low strip of sky, but the sun
// and the moon mostly stand in the south. So that children can see them, the
// sky shows them as seen when facing south, squeezed into the strip in front of
// the camera: rising on the left, highest in the middle, setting on the right.
// The light itself still comes from their real direction.
const AZIMUTH_SQUEEZE = 0.22;

function shownDirection(real, target) {
  const elevation = Math.asin(THREE.MathUtils.clamp(real.y, -1, 1));
  const shownElevation = elevation > 0 ? SHOWN_MAX_ELEVATION * DEG * Math.sin(elevation) : elevation;
  // Azimuth from south, -180..180 (east is negative), then squeezed around north.
  const fromSouth = Math.atan2(real.x, -real.z) - Math.PI;
  const wrapped = Math.atan2(Math.sin(fromSouth), Math.cos(fromSouth));
  const shownAzimuth = wrapped * AZIMUTH_SQUEEZE;
  return target.set(
    Math.cos(shownElevation) * Math.sin(shownAzimuth),
    Math.sin(shownElevation),
    -Math.cos(shownElevation) * Math.cos(shownAzimuth),
  );
}
const shown = new THREE.Vector3();

export function createSky(scene) {
  const { dome, uniforms } = createDome();
  const stars = createStars();
  const sun = createSun();
  const { moon, dark, setPhase } = createMoon();
  // The sky moves with the camera, so it always looks infinitely far away.
  const sky = new THREE.Group();
  sky.add(dome, stars, sun, dark, moon);
  scene.add(sky);

  return {
    // `state` is the blended daylight state (see daynight.js).
    apply(state, time, cameraPosition) {
      if (cameraPosition) sky.position.copy(cameraPosition);
      uniforms.uZenith.value.copy(state.skyZenith);
      uniforms.uHorizon.value.copy(state.skyHorizon);
      uniforms.uGlow.value = state.sunGlow;
      uniforms.uSunDirection.value.copy(shownDirection(state.sunDirection, shown));

      sun.position.copy(shown).multiplyScalar(BODY_DISTANCE);
      sun.material.opacity = state.sunVisible;
      sun.material.color.copy(state.sunColor).lerp(WHITE, 0.5);
      sun.visible = state.sunVisible > 0.01;

      setPhase(state.moonPhase);
      moon.position.copy(shownDirection(state.moonDirection, shown)).multiplyScalar(BODY_DISTANCE);
      // Faint by day, bright at night, gone below the horizon.
      const aboveHorizon = THREE.MathUtils.smoothstep(state.moonDirection.y, -0.03, 0.03);
      moon.material.opacity = aboveHorizon * (0.35 + 0.65 * state.stars);
      moon.visible = moon.material.opacity > 0.01;
      dark.position.copy(moon.position);
      dark.material.opacity = aboveHorizon * state.stars * 0.85;
      dark.visible = dark.material.opacity > 0.01;

      stars.material.opacity = state.stars;
      stars.visible = state.stars > 0.01;
      // The sky turns slowly around the pole star.
      stars.rotation.y = time * 0.004;
    },
  };
}
