// The decoration of the dog's stand, in its own file so that it can grow
// without touching standDecor.js. standDecor.js calls both functions and hands
// over a kit of its helpers (see CANVAS_KIT and DECOR_KIT there).
//
// The stand shows the game at a glance: friendly faces with different feelings
// on the roof sign, the counter and cards; a dog house, a ball, a bone and a bowl.

// The faces on the sign, the counter and the cards, each with its own colour.
const FACES = {
  happy: '#ffd23f',
  sad: '#7cc4f5',
  angry: '#ff7a6b',
  scared: '#b7a4f0',
  surprised: '#ffb35c',
};
const FACE_TILES = Object.keys(FACES);

const INK = '#3a2416';
const RED = 0xe63b3b;
const YELLOW = 0xffd23f;
const BLUE = 0x4ab0ff;
const FUR = 0xd9a25c;

// A round face with `feeling`, centred at (x, y) with radius r.
function drawFace(context, x, y, r, feeling, kit) {
  context.beginPath();
  context.arc(x, y, r, 0, Math.PI * 2);
  context.fillStyle = FACES[feeling];
  context.fill();
  context.lineWidth = r * 0.07;
  context.strokeStyle = 'rgba(60,35,20,0.45)';
  context.stroke();

  context.strokeStyle = INK;
  context.fillStyle = INK;
  context.lineCap = 'round';
  context.lineWidth = r * 0.1;
  const eyeY = y - r * 0.18;
  const line = (points) => {
    context.beginPath();
    context.moveTo(...points[0]);
    if (points.length === 3) context.quadraticCurveTo(...points[1], ...points[2]);
    else context.lineTo(...points[1]);
    context.stroke();
  };
  for (const side of [-1, 1]) {
    const ex = x + side * r * 0.36;
    if (feeling === 'happy') {
      line([[ex - r * 0.14, eyeY + r * 0.04], [ex, eyeY - r * 0.16], [ex + r * 0.14, eyeY + r * 0.04]]);
      continue;
    }
    const big = feeling === 'surprised' || feeling === 'scared';
    if (big) {
      context.beginPath();
      context.arc(ex, eyeY, r * 0.16, 0, Math.PI * 2);
      context.fillStyle = '#ffffff';
      context.fill();
      context.lineWidth = r * 0.05;
      context.stroke();
      context.lineWidth = r * 0.1;
    }
    context.beginPath();
    context.arc(ex, eyeY, r * (big ? 0.08 : 0.1), 0, Math.PI * 2);
    context.fillStyle = INK;
    context.fill();
    // Brows: down towards the nose when angry, up when sad or scared, high when surprised.
    const browY = eyeY - r * 0.28;
    if (feeling === 'angry') line([[ex + side * r * 0.18, browY - r * 0.06], [ex - side * r * 0.14, browY + r * 0.1]]);
    if (feeling === 'sad' || feeling === 'scared') line([[ex + side * r * 0.18, browY + r * 0.06], [ex - side * r * 0.14, browY - r * 0.08]]);
    if (feeling === 'surprised') line([[ex - r * 0.14, browY - r * 0.02], [ex, browY - r * 0.14], [ex + r * 0.14, browY - r * 0.02]]);
  }

  const mouthY = y + r * 0.38;
  if (feeling === 'happy') {
    context.beginPath();
    context.moveTo(x - r * 0.42, mouthY - r * 0.12);
    context.quadraticCurveTo(x, mouthY + r * 0.42, x + r * 0.42, mouthY - r * 0.12);
    context.closePath();
    context.fillStyle = '#8f2f2a';
    context.fill();
  }
  if (feeling === 'sad') line([[x - r * 0.3, mouthY + r * 0.08], [x, mouthY - r * 0.18], [x + r * 0.3, mouthY + r * 0.08]]);
  if (feeling === 'angry') line([[x - r * 0.3, mouthY + r * 0.02], [x, mouthY - r * 0.12], [x + r * 0.3, mouthY + r * 0.02]]);
  if (feeling === 'surprised') {
    kit.ellipse(context, x, mouthY, r * 0.14, r * 0.2, 0, '#8f2f2a');
  }
  if (feeling === 'scared') {
    context.beginPath();
    context.moveTo(x - r * 0.32, mouthY);
    for (let i = 1; i <= 4; i++) context.quadraticCurveTo(x - r * 0.32 + (i - 0.5) * r * 0.16, mouthY + (i % 2 ? -1 : 1) * r * 0.12, x - r * 0.32 + i * r * 0.16, mouthY);
    context.stroke();
  }
  if (feeling === 'sad') {
    // A little tear.
    context.beginPath();
    const tx = x - r * 0.4;
    const ty = eyeY + r * 0.18;
    context.moveTo(tx, ty);
    context.quadraticCurveTo(tx - r * 0.12, ty + r * 0.2, tx, ty + r * 0.24);
    context.quadraticCurveTo(tx + r * 0.12, ty + r * 0.2, tx, ty);
    context.fillStyle = '#2f86c6';
    context.fill();
  }
}

// A cartoon dog head with floppy ears, looking happy, centred at (x, y).
function drawDogHead(context, x, y, size, kit) {
  for (const side of [-1, 1]) kit.ellipse(context, x + side * size * 0.46, y + size * 0.08, size * 0.17, size * 0.36, side * 0.35, '#8a5a33');
  kit.ellipse(context, x, y, size * 0.44, size * 0.4, 0, '#d9a25c');
  kit.ellipse(context, x, y + size * 0.18, size * 0.24, size * 0.17, 0, '#fff1dc');
  kit.ellipse(context, x, y + size * 0.08, size * 0.09, size * 0.06, 0, INK);
  for (const side of [-1, 1]) {
    kit.ellipse(context, x + side * size * 0.17, y - size * 0.08, size * 0.06, size * 0.07, 0, INK);
    kit.ellipse(context, x + side * size * 0.17 + size * 0.02, y - size * 0.1, size * 0.02, size * 0.02, 0, '#ffffff');
  }
  context.beginPath();
  context.moveTo(x - size * 0.12, y + size * 0.2);
  context.quadraticCurveTo(x, y + size * 0.34, x + size * 0.12, y + size * 0.2);
  context.closePath();
  context.fillStyle = '#8f2f2a';
  context.fill();
  kit.ellipse(context, x, y + size * 0.27, size * 0.05, size * 0.04, 0, '#ff8fa3');
}

// Paints this stand's pictures onto the shared atlas canvas, inside the
// 512 x 512 area starting at (x, y), and names each with kit.region(name, x, y,
// width, height). Names start with "dog-".
export function paintAtlas(context, { x, y }, kit) {
  // The sign: the dog in the middle, faces with different feelings around it.
  kit.signBoard(context, x, y, '#fff3d6');
  drawDogHead(context, x + 256, y + 132, 170, kit);
  drawFace(context, x + 92, y + 92, 50, 'happy', kit);
  drawFace(context, x + 92, y + 190, 38, 'sad', kit);
  drawFace(context, x + 420, y + 92, 50, 'surprised', kit);
  drawFace(context, x + 420, y + 190, 38, 'angry', kit);
  kit.heart(context, x + 160, y + 52, 12, '#ff5c8a');
  kit.heart(context, x + 352, y + 52, 12, '#ff5c8a');
  kit.region('dog-sign', x, y, 512, 256);

  // A face card per feeling, for the counter and the cards on it.
  FACE_TILES.forEach((feeling, i) => {
    const tx = x + (i % 4) * kit.TILE;
    const ty = y + 256 + Math.floor(i / 4) * kit.TILE;
    kit.tileBackground(context, tx, ty, '#ffffff');
    drawFace(context, tx + kit.TILE / 2, ty + kit.TILE / 2, 50, feeling, kit);
    kit.region(`dog-face-${feeling}`, tx, ty, kit.TILE, kit.TILE);
  });
}

// A bone: a short rod with two round knobs at each end, lying along x.
function bone(kit, [x, y, z], rotationY, length = 0.26) {
  const { THREE } = kit;
  const group = new THREE.Group();
  group.add(kit.rod(0.03, length, 0xfaf5ec, [0, 0, 0], 'x'));
  for (const end of [-1, 1]) {
    for (const dz of [-0.035, 0.035]) group.add(kit.ball(0.045, 0xfaf5ec, [end * length / 2, 0, dz], true));
  }
  group.position.set(x, y, z);
  group.rotation.y = rotationY;
  return group;
}

// A face card lying on the counter.
function faceCard(group, kit, feeling, [x, z], rotationY) {
  const { THREE } = kit;
  const card = new THREE.Group();
  card.add(kit.box(0.26, 0.015, 0.26, 0xffffff, [0, 0.0075, 0], false));
  const face = kit.picture(`dog-face-${feeling}`, 0.25, 0.25, [0, 0.016, 0]);
  face.rotation.x = -Math.PI / 2;
  card.add(face);
  card.position.set(x, kit.COUNTER_TOP, z);
  card.rotation.y = rotationY;
  group.add(card);
}

// A red dog house with a pointed roof and a round door, a bone over the door.
function dogHouse(group, kit, [x, z], rotationY) {
  const { THREE } = kit;
  const house = new THREE.Group();
  house.add(kit.box(0.9, 0.62, 0.8, RED, [0, 0.31, 0]));
  // The gable: a triangle as deep as the house, and the roof boards on it.
  const triangle = new THREE.Shape([new THREE.Vector2(-0.45, 0), new THREE.Vector2(0.45, 0), new THREE.Vector2(0, 0.35)]);
  const gable = new THREE.ExtrudeGeometry(triangle, { depth: 0.8, bevelEnabled: false }).translate(0, 0.62, -0.4);
  house.add(kit.mesh(gable, RED, [0, 0, 0]));
  for (const side of [-1, 1]) {
    const roof = kit.box(0.68, 0.05, 0.94, 0x8a5a33, [side * 0.225, 0.82, 0]);
    roof.rotation.z = -side * 0.66;
    house.add(roof);
  }
  // The round door, dark inside.
  house.add(kit.mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 16), 0x3a2416, [0, 0.3, 0.401], false).rotateX(Math.PI / 2));
  house.add(kit.box(0.4, 0.3, 0.02, 0x3a2416, [0, 0.15, 0.401], false));
  house.add(bone(kit, [0, 0.62, 0.43], 0, 0.22));
  house.position.set(x, 0, z);
  house.rotation.y = rotationY;
  group.add(house);
}

// A food bowl with a few brown biscuits.
function bowl(group, kit, [x, y, z], color) {
  const { THREE } = kit;
  group.add(kit.mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.09, 14), color, [x, y + 0.045, z]));
  group.add(kit.mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.01, 14), 0x8a5a33, [x, y + 0.085, z], false));
  for (const [dx, dz] of [[-0.05, 0], [0.04, 0.04], [0.02, -0.06], [-0.02, 0.07]]) group.add(kit.ball(0.028, 0xa8703f, [x + dx, y + 0.1, z + dz]));
}

// A tennis ball that bounces now and then beside the dog house.
function bouncingBall(kit, [x, z], phase) {
  const { THREE } = kit;
  const object = new THREE.Group();
  object.add(kit.mesh(new THREE.IcosahedronGeometry(0.11, 1), 0xc8e63c, [0, 0, 0]));
  const seam = kit.mesh(new THREE.TorusGeometry(0.11, 0.008, 4, 16), 0xffffff, [0, 0, 0], false);
  seam.rotation.y = Math.PI / 2;
  object.add(seam);
  return {
    object,
    update(time) {
      const cycle = (time + phase) % 4;
      const hop = cycle < 1.2 ? Math.abs(Math.sin((cycle / 1.2) * Math.PI * 2)) * (1.2 - cycle) * 0.35 : 0;
      object.position.set(x, 0.11 + hop, z);
      object.rotation.z = -time * 0.6;
    },
  };
}

// Adds the stand's decoration to `group` (stand space, front = +z) and returns
// its moving parts and lights: { strings, movers, halos, lanterns }.
export function decorate(group, kit) {
  kit.signOnRoof(group, 'dog-sign');

  // Face pictures on the front of the counter: four feelings.
  ['happy', 'sad', 'surprised', 'angry'].forEach((feeling, i) => {
    group.add(kit.picture(`dog-face-${feeling}`, 0.4, 0.4, [-0.75 + i * 0.5, 0.54, kit.COUNTER_FRONT]));
  });

  // Face cards on the counter, a bone and a bowl.
  faceCard(group, kit, 'happy', [-1.05, 0.55], 0.12);
  faceCard(group, kit, 'scared', [-0.78, 0.6], -0.08);
  faceCard(group, kit, 'sad', [-0.95, 0.82], 0.2);
  faceCard(group, kit, 'surprised', [0.78, 0.78], -0.15);
  group.add(bone(kit, [0.62, kit.COUNTER_TOP + 0.045, 0.55], 0.5));
  bowl(group, kit, [1.02, kit.COUNTER_TOP, 0.55], BLUE);

  // The dog house on the right, a bowl of water and a ball in front of it.
  dogHouse(group, kit, [2.4, 0.05], -0.55);
  bowl(group, kit, [1.75, 0, 0.95], RED);
  group.add(bone(kit, [2.55, 0.045, 0.85], 1.1));

  // A flower pot on the left, and a bone lying on the grass.
  kit.flowerPot(group, [-2.2, 0.1], [0xffd23f, 0xffffff, 0xe63b3b, 0xffffff, 0xffd23f]);
  group.add(bone(kit, [-1.7, 0.045, 0.9], -0.6));

  const colors = [RED, YELLOW, BLUE, FUR];
  const strings = kit.buntingPair(group, colors, 0xf2e8d5);
  const halos = kit.fairyLights(group, [0xff5a5a, 0xffd23f, 0x4ab0ff, 0xffffff, 0xff9f1c]);
  return {
    strings,
    movers: [bouncingBall(kit, [1.6, 1.45], 0)],
    halos,
    lanterns: [kit.hangingLantern(group, [-1.25, 2.38, 1.08])],
  };
}
