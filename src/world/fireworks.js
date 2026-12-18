// A small firework and sparkles for a stand that just opened (closedStand.js).
// One pool of round points for the whole island: a single draw call, cheap on
// phones. Each point has its own colour and opacity, so the stand's colours stay
// bright against a light sky.
import * as THREE from 'three';

const MAX_PARTICLES = 600;
const ROCKET_RISE = 0.6; // seconds; the sound's "plopp" comes after this (sound.js)
const ROCKET_HEIGHT = 1.6;
const BURST_PARTICLES = 70;
const GRAVITY = -2.2;
const GOLD = new THREE.Color(0xffd34d);
const WHITE = new THREE.Color(0xffffff);

// Round, soft-edged points whose size shrinks with distance like the world's.
function pointsMaterial(size) {
  return new THREE.ShaderMaterial({
    uniforms: { size: { value: size }, scale: { value: 400 } },
    vertexShader: `
      attribute vec3 color;
      attribute float alpha;
      uniform float size;
      uniform float scale;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vColor = color;
        vAlpha = alpha;
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = size * scale / -view.z;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        gl_FragColor = vec4(vColor, vAlpha * smoothstep(0.5, 0.3, d));
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
  });
}

export function createFireworks(scene, random = Math.random) {
  const positions = new Float32Array(MAX_PARTICLES * 3);
  const colors = new Float32Array(MAX_PARTICLES * 3);
  const alphas = new Float32Array(MAX_PARTICLES);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('alpha', new THREE.BufferAttribute(alphas, 1));
  const material = pointsMaterial(0.24);
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.visible = false;
  points.renderOrder = 3;
  scene.add(points);

  // Each particle: position, velocity, colour, age and life; dead ones have life 0.
  const particles = Array.from({ length: MAX_PARTICLES }, () => ({
    position: new THREE.Vector3(),
    velocity: new THREE.Vector3(),
    color: new THREE.Color(),
    age: 0,
    life: 0,
    gravity: 0,
    drag: 0,
    twinkle: false,
    onDeath: null,
  }));
  let next = 0;
  let alive = 0;
  // Things to do later: [seconds left, action].
  let timers = [];

  function spawn({ position, velocity, color, life, gravity = GRAVITY, drag = 1.2, twinkle = false, onDeath = null }) {
    const particle = particles[next];
    next = (next + 1) % MAX_PARTICLES;
    if (particle.life === 0) alive++;
    particle.position.copy(position);
    particle.velocity.copy(velocity);
    particle.color.copy(color);
    particle.age = 0;
    particle.life = life;
    particle.gravity = gravity;
    particle.drag = drag;
    particle.twinkle = twinkle;
    particle.onDeath = onDeath;
    points.visible = true;
  }

  const direction = new THREE.Vector3();
  function burst(at, palette) {
    for (let i = 0; i < BURST_PARTICLES; i++) {
      // Evenly over a sphere, a little flattened.
      const y = 1 - (2 * (i + 0.5)) / BURST_PARTICLES;
      const ring = Math.sqrt(1 - y * y);
      const angle = i * 2.39996;
      direction.set(Math.cos(angle) * ring, y * 0.85, Math.sin(angle) * ring);
      const speed = 2.6 + random() * 0.8;
      spawn({
        position: at,
        velocity: direction.multiplyScalar(speed),
        color: palette[i % palette.length],
        life: 1.3 + random() * 0.5,
        twinkle: i % 4 === 0,
      });
    }
  }

  function rocket(from, palette, onLaunch) {
    onLaunch?.();
    spawn({
      position: from,
      velocity: new THREE.Vector3((random() - 0.5) * 0.8, ROCKET_HEIGHT / ROCKET_RISE + 0.5 * -GRAVITY * 0.6 * ROCKET_RISE, (random() - 0.5) * 0.8),
      color: GOLD,
      life: ROCKET_RISE,
      gravity: GRAVITY * 0.6,
      drag: 0,
      onDeath: (particle) => burst(particle.position.clone(), palette),
    });
  }

  return {
    // Three rockets that burst above `position` in the stand's colours (hex numbers).
    // `onLaunch` runs as each rocket goes up (for its sound).
    launch(position, hexColors, { delay = 0, onLaunch } = {}) {
      const palette = [...hexColors.map((hex) => new THREE.Color(hex)), GOLD, WHITE];
      [0, 0.55, 1.1].forEach((offset, i) => {
        const from = position.clone().add(new THREE.Vector3((i - 1) * 0.9, 0, 0));
        timers.push([delay + offset, () => rocket(from, palette, onLaunch)]);
      });
    },

    // Gold and white sparkles that rise around `position`.
    sparkle(position, count = 50) {
      for (let i = 0; i < count; i++) {
        const angle = random() * Math.PI * 2;
        const radius = 0.4 + random() * 1.3;
        spawn({
          position: position.clone().add(new THREE.Vector3(Math.cos(angle) * radius, (random() - 0.5) * 1.4, Math.sin(angle) * radius * 0.6)),
          velocity: new THREE.Vector3((random() - 0.5) * 0.4, 0.6 + random() * 0.8, (random() - 0.5) * 0.4),
          color: i % 3 === 0 ? WHITE : GOLD,
          life: 0.8 + random() * 0.9,
          gravity: 0,
          drag: 0.5,
          twinkle: true,
        });
      }
    },

    // Pixels per world unit at distance 1, so points shrink with distance.
    setPointScale(pixels) {
      material.uniforms.scale.value = pixels;
    },

    update(dt, time) {
      if (timers.length) {
        const due = [];
        timers = timers.filter((timer) => {
          timer[0] -= dt;
          if (timer[0] <= 0) due.push(timer[1]);
          return timer[0] > 0;
        });
        for (const action of due) action();
      }
      if (alive === 0) {
        points.visible = false;
        return;
      }
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const particle = particles[i];
        if (particle.life === 0) {
          alphas[i] = 0;
          continue;
        }
        particle.age += dt;
        if (particle.age >= particle.life) {
          particle.life = 0;
          alive--;
          alphas[i] = 0;
          particle.onDeath?.(particle);
          continue;
        }
        particle.velocity.y += particle.gravity * dt;
        particle.velocity.multiplyScalar(Math.max(0, 1 - particle.drag * dt));
        particle.position.addScaledVector(particle.velocity, dt);
        const fade = 1 - particle.age / particle.life;
        const shine = particle.twinkle ? 0.55 + 0.45 * Math.sin(time * 30 + i) : 1;
        positions.set([particle.position.x, particle.position.y, particle.position.z], i * 3);
        colors.set([particle.color.r, particle.color.g, particle.color.b], i * 3);
        alphas[i] = Math.min(1, fade * 1.6) * shine;
      }
      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.color.needsUpdate = true;
      geometry.attributes.alpha.needsUpdate = true;
    },
  };
}
