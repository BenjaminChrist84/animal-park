// A cute octopus with a bit of personality: it blinks, its eight tentacles wiggle
// (faster while swimming), it squashes and sees stars after a bump, it can wave
// one arm and hug with its front arms. Faces +z; stands on y = 0.
import * as THREE from 'three';
import { bake } from './seaDecor.js';

const ARM_COUNT = 8;
const DROOP = 0.95; // arms go out and down to the sand
const CURL = -1.0; // the tips curl up again
const WAVE_ARM = 1; // the arm on the right front side
const HUG_ARMS = [0, 1, 6, 7]; // the front arms

function smooth(color) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
}

export function createOctopus({ color, size, accessory = null, starTexture }) {
  const root = new THREE.Group();
  const body = new THREE.Group(); // squashes from the floor up
  root.add(body);
  const skin = smooth(color);
  const lighter = smooth(new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.35));

  // Head and face lean back a little, so the face looks up at the slanted camera.
  const top = new THREE.Group();
  top.position.y = 0.34;
  top.rotation.x = -0.45;
  body.add(top);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 18), skin);
  head.position.y = 0.12;
  head.scale.set(1, 1.1, 0.95);
  head.castShadow = true;
  top.add(head);

  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const black = new THREE.MeshStandardMaterial({ color: 0x1d1d2b, roughness: 0.25 });
  const shine = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff });
  const cheek = new THREE.MeshStandardMaterial({ color: 0xff8fa8, roughness: 0.8, transparent: true, opacity: 0.85 });
  const eyes = [];
  for (const side of [-1, 1]) {
    const parts = new THREE.Group();
    parts.add(new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 12), white.clone()));
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 10), black.clone());
    pupil.position.z = 0.06;
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), shine.clone());
    glint.position.set(0.022, 0.028, 0.11);
    parts.add(pupil, glint);
    const eye = bake([parts], { roughness: 0.3 }); // one draw call per eye
    eye.receiveShadow = false;
    eye.position.set(side * 0.12, 0.2, 0.25);
    top.add(eye);
    eyes.push(eye);
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), cheek);
    blush.position.set(side * 0.2, 0.07, 0.235);
    blush.scale.set(1, 0.6, 0.5);
    top.add(blush);
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.013, 6, 14, Math.PI), black);
  mouth.position.set(0, 0.07, 0.29);
  mouth.rotation.z = Math.PI;
  top.add(mouth);

  if (accessory === 'flower') {
    const flower = new THREE.Group();
    const petal = new THREE.MeshStandardMaterial({ color: 0xffe066, roughness: 0.6 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), petal);
      p.position.set(Math.cos(a) * 0.055, Math.sin(a) * 0.055, 0);
      p.scale.z = 0.5;
      flower.add(p);
    }
    flower.add(new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), new THREE.MeshStandardMaterial({ color: 0xff7aa2 })));
    const baked = bake([flower], { roughness: 0.6 });
    baked.position.set(-0.17, 0.36, 0.08);
    baked.rotation.set(-0.5, -0.5, 0.3);
    top.add(baked);
  } else if (accessory === 'spots') {
    const spots = new THREE.Group();
    for (const [x, y, z, r] of [[0.12, 0.33, -0.05, 0.05], [-0.09, 0.37, 0.02, 0.04], [-0.2, 0.22, -0.12, 0.045], [0.04, 0.24, -0.25, 0.05]]) {
      const spot = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), lighter.clone());
      spot.position.set(x, y, z);
      spot.scale.set(1, 1, 0.4);
      spot.lookAt(0, 0.12, 0);
      spots.add(spot);
    }
    top.add(bake([spots], { roughness: 0.5 }));
  }

  // Each arm: a pivot at the body's rim, a first segment, a joint and a curled tip.
  const arms = [];
  for (let i = 0; i < ARM_COUNT; i++) {
    const angle = (i / ARM_COUNT) * Math.PI * 2 + Math.PI / ARM_COUNT;
    const pivot = new THREE.Group();
    pivot.rotation.order = 'YXZ';
    pivot.position.set(Math.sin(angle) * 0.16, 0.24, Math.cos(angle) * 0.16);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.16, 4, 10), skin);
    upper.rotation.x = Math.PI / 2;
    upper.position.z = 0.1;
    upper.castShadow = true;
    const joint = new THREE.Group();
    joint.position.z = 0.2;
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.1, 4, 8), skin.clone());
    lower.rotation.x = Math.PI / 2;
    lower.position.z = 0.07;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), lighter.clone());
    tip.position.z = 0.15;
    const end = new THREE.Group();
    end.add(lower, tip);
    joint.add(bake([end], { roughness: 0.5 }));
    pivot.add(upper, joint);
    body.add(pivot);
    arms.push({ pivot, joint, angle, phase: i * 0.85 });
  }

  // Stars that circle over the head after a bump.
  const dizzy = new THREE.Group();
  dizzy.position.y = 0.95;
  dizzy.visible = false;
  if (starTexture) {
    for (let i = 0; i < 3; i++) {
      const star = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTexture, depthWrite: false }));
      star.scale.setScalar(0.3);
      const a = (i / 3) * Math.PI * 2;
      star.position.set(Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32);
      dizzy.add(star);
    }
  }
  root.add(dizzy);

  root.scale.setScalar(size);

  // Animation state; the scene changes these and calls update() every frame.
  const state = {
    swimming: false,
    wave: 0, // 0..1, raises and waves one arm
    hug: 0, // 0..1, wraps the front arms forward
    happy: false,
    bob: 1 + Math.random() * 0.4,
  };
  let swim = 0;
  let blinkIn = 1 + Math.random() * 2;
  let blinkT = -1;
  let squashT = -1;
  let dizzyT = 0;

  function update(time, dt) {
    swim += ((state.swimming ? 1 : 0) - swim) * Math.min(1, dt * 10);

    // Blink every few seconds.
    blinkIn -= dt;
    if (blinkIn <= 0) {
      blinkT = 0;
      blinkIn = 2 + Math.random() * 3;
    }
    let lid = 1;
    if (blinkT >= 0) {
      blinkT += dt;
      const p = blinkT / 0.16;
      lid = p >= 1 ? 1 : 1 - 0.9 * Math.sin(p * Math.PI);
      if (p >= 1) blinkT = -1;
    }
    eyes.forEach((eye) => (eye.scale.y = lid));
    // A big beaming smile when happy.
    mouth.scale.set(state.happy ? 1.5 : 1, state.happy ? 2 : 1, 1);

    // Wiggling arms.
    const speed = 2.4 + swim * 10;
    const amp = 0.1 + swim * 0.3;
    arms.forEach((arm, i) => {
      const w = Math.sin(time * speed + arm.phase);
      let droop = DROOP + w * amp - swim * 0.25;
      let curl = CURL + Math.sin(time * speed + arm.phase + 1.2) * amp * 1.3;
      let yaw = arm.angle;
      if (i === WAVE_ARM && state.wave > 0) {
        droop = THREE.MathUtils.lerp(droop, -0.9, state.wave);
        curl = THREE.MathUtils.lerp(curl, -0.5 + Math.sin(time * 9) * 0.5, state.wave);
        yaw += Math.sin(time * 9) * 0.35 * state.wave;
      }
      if (state.hug > 0 && HUG_ARMS.includes(i)) {
        droop = THREE.MathUtils.lerp(droop, 0.15, state.hug);
        curl = THREE.MathUtils.lerp(curl, 1.1, state.hug);
        yaw = THREE.MathUtils.lerp(yaw, arm.angle * 0.55, state.hug);
      }
      arm.pivot.rotation.set(droop, yaw, 0);
      arm.joint.rotation.x = curl;
    });

    top.position.y = 0.34 + Math.sin(time * 2 * state.bob) * 0.025;
    top.rotation.x = -0.45 + swim * 0.2;

    // Squash and stretch after a bump: a damped wobble.
    if (squashT >= 0) {
      squashT += dt;
      const s = Math.exp(-squashT * 7) * Math.cos(squashT * 26);
      body.scale.set(1 + 0.22 * s, 1 - 0.3 * s, 1 + 0.22 * s);
      if (squashT > 0.8) {
        squashT = -1;
        body.scale.set(1, 1, 1);
      }
    } else if (swim > 0.01) {
      // Stretch a little while swimming.
      body.scale.set(1 - swim * 0.06, 1 + swim * 0.08, 1 - swim * 0.06);
    }

    if (dizzyT > 0) {
      dizzyT -= dt;
      dizzy.visible = dizzyT > 0;
      dizzy.rotation.y = time * 5;
      dizzy.children.forEach((star, i) => {
        star.material.opacity = Math.min(1, dizzyT * 3);
        star.position.y = Math.sin(time * 6 + i * 2) * 0.05;
      });
    }
  }

  return {
    group: root,
    state,
    update,
    bump() {
      squashT = 0;
      dizzyT = 1.3;
      dizzy.visible = true;
    },
  };
}
