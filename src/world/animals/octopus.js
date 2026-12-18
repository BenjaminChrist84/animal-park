// The grown-up octopus behind the counter of its stand, built in code in the chunky style
// of Kenney's Cube Pets (see modelKit.js). Faces +z.
// A big block head with spots, big eyes and a smile, and eight tentacles (children
// like to count them) of tapering blocks with suckers, which curl and wave. It
// bobs gently and its head breathes.
// Returns a controller: { object, update(dt, time) }.
import * as THREE from 'three';
import { bakeStatic } from '../merge.js';
import { chunkyBox, disc, part, petEye } from '../modelKit.js';

const PURPLE = 0xb06ad9;
const LIGHT = 0xd8a8f0;
const SUCKER = 0xf3d6ff;
const PINK = 0xf47fb0;

// Three blocks from the root to the tip, each smaller: [width, length].
const SEGMENTS = [[0.24, 0.3], [0.19, 0.28], [0.14, 0.26]];

export function createOctopus() {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  // The head: a big block with a rounder top. It breathes on its own.
  const head = new THREE.Group();
  head.position.y = 0.6;
  body.add(head);
  head.add(part(chunkyBox(1.12, 0.9, 1.0, 0.16), PURPLE, [0, 0.45, 0]));
  head.add(part(chunkyBox(0.98, 0.3, 0.88, 0.14), PURPLE, [0, 0.88, -0.03]));
  // Light spots on the top and the sides.
  for (const [x, y, z, r] of [[-0.3, 0.86, 0.505, 0.07], [0.33, 0.78, 0.505, 0.05], [0.12, 0.95, 0.505, 0.04]]) {
    head.add(part(disc(r, 0.03, 8), LIGHT, [x, y, z]));
  }
  for (const side of [-1, 1]) {
    for (const [y, z, r] of [[0.7, 0.15, 0.09], [0.45, -0.2, 0.06], [0.82, -0.25, 0.05]]) {
      head.add(part(disc(r, 0.03, 8).rotateY(Math.PI / 2), LIGHT, [side * 0.565, y, z]));
    }
    const eye = petEye(0.18, { look: [-side * 0.1, -0.08] });
    eye.position.set(side * 0.25, 0.42, 0.51);
    head.add(eye);
    head.add(part(disc(0.08, 0.02, 8), PINK, [side * 0.42, 0.2, 0.51]));
  }
  // A small smile.
  const smile = part(new THREE.TorusGeometry(0.1, 0.025, 4, 8, Math.PI), 0x5b2a6e, [0, 0.2, 0.51]);
  smile.rotation.z = Math.PI;
  head.add(smile);

  // Eight tentacles, each of three blocks on joints, with suckers on the inside of the curl.
  const tentacles = [];
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const root = new THREE.Group();
    root.position.set(Math.sin(angle) * 0.36, 0.66, Math.cos(angle) * 0.36);
    root.rotation.y = angle;
    body.add(root);
    const joints = [];
    let parent = root;
    for (const [width, length] of SEGMENTS) {
      const joint = new THREE.Group();
      if (parent !== root) joint.position.y = -parent.userData.length;
      joint.userData.length = length;
      joint.add(part(chunkyBox(width, length + 0.04, width * 0.9, 0.04), PURPLE, [0, -length / 2, 0]));
      for (const t of [0.3, 0.72]) {
        joint.add(part(disc(width * 0.22, 0.03, 6), SUCKER, [0, -length * t, width * 0.46]));
      }
      parent.add(joint);
      joints.push(joint);
      parent = joint;
    }
    tentacles.push({ joints, phase: i * 0.8 });
  }

  for (const { joints } of tentacles) joints.forEach((joint, index) => bakeStatic(joint, joints.slice(index + 1, index + 2)));
  bakeStatic(head);

  return {
    object: group,
    update(dt, time) {
      body.position.y = Math.sin(time * 1.6) * 0.06;
      head.scale.set(1, 1 + Math.sin(time * 1.6 + 1) * 0.03, 1);
      for (const { joints, phase } of tentacles) {
        joints.forEach((joint, index) => {
          // Curl outwards, more at the tip, and wave gently.
          joint.rotation.x = -(0.3 + index * 0.32 + Math.sin(time * 2 + phase + index * 0.7) * 0.25);
        });
      }
    },
  };
}
