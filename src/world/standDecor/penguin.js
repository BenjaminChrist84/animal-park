// The decoration of the penguin's stand, in its own file so that it can grow
// without touching standDecor.js. standDecor.js calls both functions and hands
// over a kit of its helpers (see CANVAS_KIT and DECOR_KIT there).
//
// The penguin's game is about directions: arrow cards, ice floes over water and a
// fish at the end. Around the stand: ice blocks, a snowman, a bucket of fish, an
// arrow signpost, and a fish that now and then jumps out of a hole in the ice.

// Each direction has its colour, as in the mini-game (src/ui/penguin.css).
const ARROW_COLORS = { left: '#ff8c42', up: '#3b82f6', down: '#8e5bd0', right: '#2bb673' };
const ARROW_ANGLES = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
const ICE = 0xd6f0ff;
const ICE_DARK = 0xa9d6f2;
const SNOW = 0xfbfdff;
const WATER = 0x3f9ad8;

// A fat arrow centred on (x, y), pointing in `direction`.
function arrow(context, x, y, size, direction, fill, stroke = 'rgba(255,255,255,0.95)') {
  context.save();
  context.translate(x, y);
  context.rotate(ARROW_ANGLES[direction]);
  const s = size / 2;
  context.beginPath();
  context.moveTo(-s, -s * 0.32);
  context.lineTo(s * 0.1, -s * 0.32);
  context.lineTo(s * 0.1, -s * 0.78);
  context.lineTo(s, 0);
  context.lineTo(s * 0.1, s * 0.78);
  context.lineTo(s * 0.1, s * 0.32);
  context.lineTo(-s, s * 0.32);
  context.closePath();
  context.lineJoin = 'round';
  context.lineWidth = size * 0.1;
  context.strokeStyle = stroke;
  context.stroke();
  context.fillStyle = fill;
  context.fill();
  context.restore();
}

// An arrow card: a coloured rounded square with a white arrow.
function arrowCard(context, x, y, size, direction, kit) {
  kit.roundRect(context, x, y, size, size, size * 0.2);
  context.fillStyle = '#ffffff';
  context.fill();
  const inset = size * 0.07;
  kit.roundRect(context, x + inset, y + inset, size - inset * 2, size - inset * 2, size * 0.15);
  context.fillStyle = ARROW_COLORS[direction];
  context.fill();
  arrow(context, x + size / 2, y + size / 2, size * 0.62, direction, '#ffffff', 'rgba(0,0,0,0)');
}

function floe(context, x, y, rx, kit) {
  kit.ellipse(context, x, y + 7, rx, rx * 0.34, 0, '#9ccbea');
  kit.ellipse(context, x, y, rx, rx * 0.34, 0, '#ffffff');
}

function emoji(context, text, x, y, size, kit) {
  context.font = kit.EMOJI_FONT(size);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = '#000000';
  context.fillText(text, x, y);
}

// The sign: four arrow cards on top, and below them the penguin's way over ice floes
// to a fish, with little arrows between the floes.
function drawSign(context, x, y, kit) {
  kit.signBoard(context, x, y, '#e3f5ff');
  context.save();
  kit.roundRect(context, x + 20, y + 20, 472, 216, 24);
  context.clip();
  context.fillStyle = '#6cbbe8';
  context.fillRect(x, y + 150, 512, 106);
  context.strokeStyle = 'rgba(255,255,255,0.55)';
  context.lineWidth = 4;
  for (const [wx, wy] of [[150, 226], [290, 232], [420, 222]]) {
    context.beginPath();
    context.ellipse(x + wx, y + wy, 22, 5, 0, 0, Math.PI * 2);
    context.stroke();
  }
  const floes = [86, 212, 338, 452];
  floes.forEach((fx) => floe(context, x + fx, y + 196, 50, kit));
  for (const fx of floes.slice(0, -1)) arrow(context, x + fx + 63, y + 182, 34, 'right', '#ffd23f', 'rgba(60,80,120,0.6)');
  emoji(context, '🐧', x + 86, y + 160, 84, kit);
  emoji(context, '🐟', x + 452, y + 178, 60, kit);
  ['left', 'up', 'down', 'right'].forEach((direction, i) => arrowCard(context, x + 108 + i * 78, y + 34, 66, direction, kit));
  context.restore();
  kit.star(context, x + 56, y + 62, 16, '#ffc93c');
  kit.star(context, x + 460, y + 62, 16, '#ffc93c');
}

export function paintAtlas(context, { x, y }, kit) {
  drawSign(context, x, y, kit);
  kit.region('penguin-sign', x, y, 512, 256);

  // Arrow cards, one tile each: on the counter front and lying on the counter.
  ['left', 'up', 'down', 'right'].forEach((direction, i) => {
    const tx = x + i * kit.TILE;
    const ty = y + 256;
    context.fillStyle = '#ffffff';
    context.fillRect(tx, ty, kit.TILE, kit.TILE);
    arrowCard(context, tx, ty, kit.TILE, direction, kit);
    kit.region(`penguin-arrow-${direction}`, tx, ty, kit.TILE, kit.TILE);
  });

  // A fish on an ice floe, for the counter front (on white, so no corner stays see-through).
  context.fillStyle = '#ffffff';
  context.fillRect(x, y + 384, kit.TILE, kit.TILE);
  kit.tileBackground(context, x, y + 384, '#bfe6fb');
  floe(context, x + 64, y + 384 + 90, 48, kit);
  emoji(context, '🐟', x + 64, y + 384 + 62, 70, kit);
  kit.region('penguin-fish', x, y + 384, kit.TILE, kit.TILE);
}

// --- 3D decoration ---------------------------------------------------------------

// An arrow card lying flat on the counter.
function lyingCard({ THREE, box, picture, COUNTER_TOP }, group, direction, [x, z], rotationY) {
  const card = new THREE.Group();
  card.add(box(0.22, 0.012, 0.22, 0xffffff, [0, 0.006, 0], false));
  const face = picture(`penguin-arrow-${direction}`, 0.22, 0.22, [0, 0.0125, 0]);
  face.rotation.x = -Math.PI / 2;
  card.add(face);
  card.position.set(x, COUNTER_TOP, z);
  card.rotation.y = rotationY;
  group.add(card);
}

// A small fish: a round body, a tail and an eye. Lies along x, head at +x.
function fishModel({ THREE, mesh, ball }, color) {
  const fish = new THREE.Group();
  const body = mesh(new THREE.SphereGeometry(0.09, 10, 8), color, [0, 0, 0]);
  body.scale.set(1.5, 1, 0.6);
  fish.add(body);
  const tail = mesh(new THREE.ConeGeometry(0.07, 0.1, 4), color, [-0.16, 0, 0]);
  tail.rotation.z = Math.PI / 2;
  tail.scale.z = 0.4;
  fish.add(tail);
  for (const side of [-1, 1]) fish.add(ball(0.018, 0x1d1d1d, [0.08, 0.025, side * 0.05]));
  return fish;
}

function snowman(kit, group, [x, z]) {
  const { THREE, mesh, ball, rod } = kit;
  group.add(mesh(new THREE.SphereGeometry(0.36, 14, 10), SNOW, [x, 0.3, z]));
  group.add(mesh(new THREE.SphereGeometry(0.27, 14, 10), SNOW, [x, 0.78, z]));
  group.add(mesh(new THREE.SphereGeometry(0.2, 14, 10), SNOW, [x, 1.15, z]));
  for (const side of [-1, 1]) group.add(ball(0.03, 0x1d1d1d, [x + side * 0.07, 1.2, z + 0.18]));
  for (const y of [0.88, 0.76, 0.64]) group.add(ball(0.035, 0x1d1d1d, [x, y, z + 0.26]));
  const nose = mesh(new THREE.ConeGeometry(0.04, 0.2, 6), 0xf28c28, [x, 1.13, z + 0.27]);
  nose.rotation.x = Math.PI / 2;
  group.add(nose);
  // A blue bobble hat and a red scarf, in the stand's colours.
  group.add(mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.16, 12), 0x3b8beb, [x, 1.33, z]));
  group.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 12), SNOW, [x, 1.26, z]));
  group.add(ball(0.06, SNOW, [x, 1.44, z], true));
  const scarf = mesh(new THREE.TorusGeometry(0.19, 0.045, 6, 14), 0xe2362b, [x, 0.98, z]);
  scarf.rotation.x = Math.PI / 2;
  group.add(scarf);
  group.add(mesh(new THREE.BoxGeometry(0.1, 0.24, 0.04), 0xe2362b, [x + 0.12, 0.86, z + 0.18]));
  // Stick arms, one waving.
  for (const [side, tilt] of [[-1, 0.9], [1, -0.4]]) {
    const arm = rod(0.018, 0.5, 0x6b4a2e, [x + side * 0.42, 0.88 + (side > 0 ? 0.12 : 0), z]);
    arm.rotation.z = tilt;
    group.add(arm);
  }
}

function iceBlocks({ mesh, THREE }, group, [x, z]) {
  const blocks = [
    [0, 0.17, 0, 0.36, 0.34, 0.36, ICE, 0.1],
    [0.4, 0.15, 0.05, 0.32, 0.3, 0.32, ICE_DARK, -0.15],
    [0.18, 0.5, 0.02, 0.3, 0.3, 0.3, ICE, 0.35],
    [-0.1, 0.12, 0.4, 0.26, 0.24, 0.26, ICE_DARK, 0.5],
  ];
  for (const [dx, y, dz, w, h, d, color, turn] of blocks) {
    const block = mesh(new THREE.BoxGeometry(w, h, d), color, [x + dx, y, z + dz]);
    block.rotation.y = turn;
    group.add(block);
  }
}

// A signpost with four arrow boards in the direction colours.
function signpost({ THREE, mesh, rod, WOOD_DARK }, group, [x, z]) {
  group.add(rod(0.05, 1.7, WOOD_DARK, [x, 0.85, z]));
  group.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), 0xffd23f, [x, 1.73, z]));
  const boards = [[1.52, 0.6, 0x2bb673], [1.28, -0.5, 0xff8c42], [1.04, 2.3, 0x3b82f6], [0.8, -2.6, 0x8e5bd0]];
  for (const [y, turn, color] of boards) {
    const board = new THREE.Group();
    board.add(mesh(new THREE.BoxGeometry(0.5, 0.15, 0.04), color, [0.27, 0, 0]));
    const tip = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 3), color, [0.56, 0, 0]);
    tip.rotation.x = Math.PI / 2;
    tip.rotation.y = Math.PI / 2;
    board.add(tip);
    board.add(mesh(new THREE.BoxGeometry(0.34, 0.035, 0.045), 0xffffff, [0.25, 0, 0]));
    board.position.set(x, y, z);
    board.rotation.y = turn;
    group.add(board);
  }
}

// A fish that jumps out of a hole in the ice now and then, in an arc.
function jumpingFish(kit, [x, z]) {
  const { THREE, mergeByMaterial } = kit;
  const fish = fishModel(kit, 0xff8c42);
  const object = new THREE.Group();
  for (const piece of mergeByMaterial(fish, { castShadow: false })) object.add(piece);
  const holder = new THREE.Group();
  holder.add(object);
  holder.position.set(x, 0, z);
  holder.rotation.y = 0.6;
  return {
    object: holder,
    update(time) {
      const cycle = time % 4.5;
      const jumping = cycle < 1.1;
      const t = cycle / 1.1;
      object.visible = jumping;
      object.position.set((t - 0.5) * 0.5, 0.02 + Math.sin(t * Math.PI) * 0.6, 0);
      object.rotation.z = (0.5 - t) * -2.4;
    },
  };
}

export function decorate(group, kit) {
  const { THREE, mesh, ball, picture, signOnRoof, fairyLights, buntingPair, hangingLantern, COUNTER_TOP, COUNTER_FRONT } = kit;
  signOnRoof(group, 'penguin-sign');
  ['penguin-arrow-left', 'penguin-arrow-up', 'penguin-fish', 'penguin-arrow-down', 'penguin-arrow-right'].forEach((name, i) => {
    group.add(picture(name, 0.36, 0.36, [-0.96 + i * 0.48, 0.54, COUNTER_FRONT]));
  });

  // A row of arrow cards on the counter, as in the game.
  [['right', -1.15, 0.6], ['right', -0.9, 0.6], ['up', -0.65, 0.62]].forEach(([direction, cx, cz], i) => lyingCard(kit, group, direction, [cx, cz], (i - 1) * 0.06));

  // A blue bucket of fish on the right of the counter.
  const bucket = [0.82, 0.6];
  group.add(mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.24, 12), 0x3b8beb, [bucket[0], COUNTER_TOP + 0.12, bucket[1]]));
  group.add(mesh(new THREE.TorusGeometry(0.17, 0.018, 4, 14), 0xffffff, [bucket[0], COUNTER_TOP + 0.24, bucket[1]], false).rotateX(Math.PI / 2));
  for (const [dx, dz, tilt, color] of [[-0.05, 0, 1.2, 0x9fb3d1], [0.06, 0.04, 1.6, 0xff8c42], [0, -0.06, 1.9, 0x9fb3d1]]) {
    const fish = fishModel(kit, color);
    fish.position.set(bucket[0] + dx, COUNTER_TOP + 0.3, bucket[1] + dz);
    fish.rotation.set(0, dx * 10, tilt);
    group.add(fish);
  }

  // Left: a snow patch with a snowman and a pile of ice blocks.
  const left = mesh(new THREE.CylinderGeometry(1, 1.05, 0.06, 18), SNOW, [-2.25, 0.03, 0.2], false);
  left.scale.z = 0.8;
  group.add(left);
  snowman(kit, group, [-2.35, 0.05]);
  iceBlocks(kit, group, [-1.85, 0.55]);

  // Right: a snow patch with a hole in the ice, the jumping fish and the signpost.
  const right = mesh(new THREE.CylinderGeometry(1, 1.05, 0.06, 18), SNOW, [2.25, 0.03, 0.2], false);
  right.scale.z = 0.8;
  group.add(right);
  const hole = [2.05, 0.55];
  group.add(mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.02, 16), WATER, [hole[0], 0.065, hole[1]], false));
  group.add(mesh(new THREE.TorusGeometry(0.34, 0.05, 5, 18), ICE_DARK, [hole[0], 0.07, hole[1]], false).rotateX(Math.PI / 2));
  signpost(kit, group, [2.55, -0.2]);
  for (const [dx, dz] of [[-0.55, -0.4], [0.45, 0.55]]) group.add(ball(0.07, ICE, [hole[0] + dx, 0.09, hole[1] + dz]));

  const strings = buntingPair(group, [0x3b8beb, 0xffffff, 0xe2362b, 0xffd23f], 0xf2f8ff);
  const halos = fairyLights(group, [0x7fd3ff, 0xffffff, 0x3b8beb, 0xffd23f, 0xff7ad0]);
  return {
    strings,
    movers: [jumpingFish(kit, hole)],
    halos,
    lanterns: [hangingLantern(group, [-1.25, 2.38, 1.08])],
  };
}
