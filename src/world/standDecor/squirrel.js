// The decoration of the squirrel's stand, in its own file so that it can grow
// without touching standDecor.js. standDecor.js calls both functions and hands
// over a kit of its helpers (see CANVAS_KIT and DECOR_KIT there).
// The stand is about sorting: baskets with sorted things, acorns in a row from small
// to big, autumn leaves and bunting in the squirrel's colours.

const EMOJI = (context, kit, text, x, y, size) => {
  context.font = kit.EMOJI_FONT(size);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = '#000000';
  context.fillText(text, x, y);
};

// A woven basket seen from the front: wider at the top, with a rim and a weave.
function drawBasket(context, kit, x, y, width, height) {
  const inset = width * 0.12;
  context.beginPath();
  context.moveTo(x, y);
  context.lineTo(x + width, y);
  context.lineTo(x + width - inset, y + height);
  context.quadraticCurveTo(x + width / 2, y + height + 10, x + inset, y + height);
  context.closePath();
  context.fillStyle = '#c98a4b';
  context.fill();
  context.save();
  context.clip();
  context.strokeStyle = 'rgba(90,50,20,0.35)';
  context.lineWidth = 4;
  for (let i = -height; i < width + height; i += 16) {
    context.beginPath();
    context.moveTo(x + i, y);
    context.lineTo(x + i + height, y + height + 10);
    context.stroke();
  }
  context.restore();
  kit.roundRect(context, x - 6, y - 8, width + 12, 16, 8);
  context.fillStyle = '#8a4f22';
  context.fill();
}

// The sign: the squirrel beside two baskets, one with fruit, one with animals.
function drawSign(context, kit, x, y) {
  kit.signBoard(context, x, y, '#ffe6c4');
  EMOJI(context, kit, '🐿️', x + 112, y + 132, 150);
  const baskets = [[x + 222, ['🍎', '🍐', '🍌']], [x + 362, ['🐶', '🐱', '🐰']]];
  for (const [left, things] of baskets) {
    things.forEach((thing, i) => EMOJI(context, kit, thing, left + 26 + i * 38, y + 112 - (i % 2) * 14, 50));
    drawBasket(context, kit, left, y + 136, 128, 76);
  }
  // One more apple on its way into the fruit basket.
  EMOJI(context, kit, '🍓', x + 300, y + 54, 44);
  kit.star(context, x + 52, y + 56, 16, '#ffc93c');
  kit.star(context, x + 470, y + 206, 14, '#ffc93c');
}

// Three acorns in a row from small to big, on one tile.
function drawSizesTile(context, kit, x, y) {
  kit.tileBackground(context, x, y, '#ffe6c4');
  [[26, 30], [58, 44], [98, 62]].forEach(([cx, size]) => EMOJI(context, kit, '🌰', x + cx, y + 128 - 24 - size / 2, size));
}

function drawEmojiTile(context, kit, x, y, text, fill) {
  kit.tileBackground(context, x, y, fill);
  EMOJI(context, kit, text, x + kit.TILE / 2, y + kit.TILE / 2 + 4, 84);
}

// Paints this stand's pictures onto the shared atlas canvas, inside the
// 512 x 512 area starting at (x, y), and names each with kit.region(name, x, y,
// width, height). Names start with "squirrel-".
export function paintAtlas(context, { x, y }, kit) {
  drawSign(context, kit, x, y);
  kit.region('squirrel-sign', x, y, 512, 256);
  const { TILE } = kit;
  const tiles = [
    ['squirrel-tile-sizes', (tx, ty) => drawSizesTile(context, kit, tx, ty)],
    ['squirrel-tile-basket', (tx, ty) => drawEmojiTile(context, kit, tx, ty, '🧺', '#c9e7a8')],
    ['squirrel-tile-leaf', (tx, ty) => drawEmojiTile(context, kit, tx, ty, '🍁', '#ffd98a')],
    ['squirrel-tile-acorn', (tx, ty) => drawEmojiTile(context, kit, tx, ty, '🌰', '#fbc4a8')],
  ];
  tiles.forEach(([name, draw], i) => {
    draw(x + i * TILE, y + 256);
    kit.region(name, x + i * TILE, y + 256, TILE, TILE);
  });
}

// --- 3D pieces ------------------------------------------------------------------------

// A round woven basket standing at (x, y, z), its rim at y + height.
function basket(group, kit, [x, y, z], radius, height) {
  const { THREE, mesh } = kit;
  group.add(mesh(new THREE.CylinderGeometry(radius, radius * 0.78, height, 12), 0xc98a4b, [x, y + height / 2, z]));
  group.add(mesh(new THREE.TorusGeometry(radius, radius * 0.12, 5, 14), 0x8a4f22, [x, y + height, z], false).rotateX(Math.PI / 2));
  for (const t of [0.3, 0.65]) {
    group.add(mesh(new THREE.TorusGeometry(radius * (0.78 + 0.22 * t) + 0.004, 0.008, 3, 14), 0xa86b35, [x, y + height * t, z], false).rotateX(Math.PI / 2));
  }
}

function acorn(group, kit, [x, y, z], size, tilt = 0) {
  const { THREE, mesh } = kit;
  const nut = new THREE.Group();
  const body = mesh(new THREE.SphereGeometry(size, 8, 6), 0xc98a4b, [0, size, 0], false);
  body.scale.y = 1.2;
  nut.add(body);
  nut.add(mesh(new THREE.SphereGeometry(size * 1.08, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0x7a4a24, [0, size * 1.45, 0], false));
  nut.add(mesh(new THREE.CylinderGeometry(size * 0.15, size * 0.15, size * 0.6, 4), 0x5c3a1c, [0, size * 2.4, 0], false));
  nut.position.set(x, y, z);
  nut.rotation.z = tilt;
  group.add(nut);
}

function apple(group, kit, [x, y, z], color = 0xe2362b) {
  const { THREE, mesh, ball } = kit;
  group.add(ball(0.055, color, [x, y + 0.05, z]));
  group.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.04, 4), 0x5c3a1c, [x, y + 0.11, z], false));
}

// A flat autumn leaf lying on the ground or the counter.
function leaf(group, kit, [x, y, z], color, turn) {
  const { THREE, mesh } = kit;
  const blade = mesh(new THREE.IcosahedronGeometry(0.09, 0), color, [x, y + 0.012, z], false);
  blade.scale.set(1.4, 0.12, 0.8);
  blade.rotation.y = turn;
  group.add(blade);
}

const LEAF_COLORS = [0xe2622b, 0xf2a623, 0xc8442a, 0xd98a2b, 0xb8662e];

// A leaf that drifts down in front of the stand again and again, twirling.
function fallingLeaf(kit, [x, z], color, phase) {
  const { THREE, mesh, mergeByMaterial } = kit;
  const shape = new THREE.Group();
  const blade = mesh(new THREE.IcosahedronGeometry(0.08, 0), color, [0, 0, 0], false);
  blade.scale.set(1.4, 0.15, 0.8);
  shape.add(blade);
  const object = new THREE.Group();
  for (const part of mergeByMaterial(shape, { castShadow: false })) object.add(part);
  const period = 9;
  return {
    object,
    update(time) {
      const t = ((time + phase) % period) / period;
      object.position.set(x + Math.sin(time * 1.7 + phase) * 0.18, 2.3 - t * 2.25, z);
      object.rotation.set(Math.sin(time * 2.1 + phase) * 0.6, time * 0.8, Math.cos(time * 1.9 + phase) * 0.5);
      object.visible = t < 0.97;
    },
  };
}

// A little mushroom with a spotted cap.
function mushroom(group, kit, [x, z], size) {
  const { THREE, mesh, ball } = kit;
  group.add(mesh(new THREE.CylinderGeometry(size * 0.35, size * 0.45, size, 6), 0xfff4e0, [x, size / 2, z]));
  group.add(mesh(new THREE.SphereGeometry(size * 0.8, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0xd63a3a, [x, size * 0.95, z]));
  for (const [dx, dz] of [[0.3, 0.2], [-0.35, 0.1], [0, -0.4], [0.05, 0.42]]) {
    group.add(ball(size * 0.12, 0xffffff, [x + dx * size, size * 1.5 - Math.abs(dx + dz) * size * 0.2, z + dz * size]));
  }
}

// Adds the stand's decoration to `group` (stand space, front = +z) and returns
// its moving parts and lights: { strings, movers, halos, lanterns }.
export function decorate(group, kit) {
  const { THREE, COUNTER_TOP, COUNTER_FRONT, picture, mesh } = kit;
  kit.signOnRoof(group, 'squirrel-sign');
  ['squirrel-tile-sizes', 'squirrel-tile-basket', 'squirrel-tile-leaf', 'squirrel-tile-acorn']
    .forEach((name, i) => group.add(picture(name, 0.4, 0.4, [-0.75 + i * 0.5, 0.54, COUNTER_FRONT])));

  // On the counter: a basket of apples on the left, a basket of acorns on the right,
  // and in between three acorns in a row from small to big.
  basket(group, kit, [-0.95, COUNTER_TOP, 0.62], 0.17, 0.14);
  for (const [dx, dz, color] of [[-0.06, -0.04, 0xe2362b], [0.06, 0.02, 0xe2362b], [-0.01, 0.07, 0x8dcf3a], [0.02, -0.08, 0xf7c531]]) {
    apple(group, kit, [-0.95 + dx, COUNTER_TOP + 0.1, 0.62 + dz], color);
  }
  basket(group, kit, [0.95, COUNTER_TOP, 0.62], 0.17, 0.14);
  for (const [dx, dz, tilt] of [[-0.07, -0.03, 0.3], [0.06, 0.03, -0.4], [0, 0.08, 0.1], [0.02, -0.08, -0.2], [-0.06, 0.07, 0.5]]) {
    acorn(group, kit, [0.95 + dx, COUNTER_TOP + 0.1, 0.62 + dz], 0.035, tilt);
  }
  [0.028, 0.042, 0.058].forEach((size, i) => acorn(group, kit, [-0.22 + i * 0.2, COUNTER_TOP, 0.74], size));
  leaf(group, kit, [0.45, COUNTER_TOP, 0.82], 0xe2622b, 0.6);
  leaf(group, kit, [-0.55, COUNTER_TOP, 0.85], 0xf2a623, 2.1);

  // On the left: a big basket full of acorns, and a heap of autumn leaves.
  const big = [-2.05, 0.35];
  basket(group, kit, [big[0], 0, big[1]], 0.34, 0.36);
  const fill = mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.02, 12), 0x7a4a24, [big[0], 0.34, big[1]], false);
  group.add(fill);
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.4;
    const r = 0.08 + (i % 3) * 0.08;
    acorn(group, kit, [big[0] + Math.cos(angle) * r, 0.33, big[1] + Math.sin(angle) * r], 0.05, (i % 2 ? 1 : -1) * 0.3);
  }
  for (let i = 0; i < 14; i++) {
    const angle = i * 2.1;
    const r = 0.1 + (i % 4) * 0.12;
    leaf(group, kit, [-1.75 + Math.cos(angle) * r, (i % 3) * 0.02, 1.0 + Math.sin(angle) * r * 0.7], LEAF_COLORS[i % LEAF_COLORS.length], angle);
  }

  // On the right: three baskets in a row, sorted: apples, acorns and pine cones.
  const row = [[1.75, 0.15, 'apples'], [2.2, 0.45, 'acorns'], [1.85, 0.75, 'cones']];
  for (const [x, z, kind] of row) {
    basket(group, kit, [x, 0, z], 0.2, 0.2);
    for (const [dx, dz] of [[-0.07, -0.04], [0.07, 0.02], [0, 0.08], [0.01, -0.08]]) {
      if (kind === 'apples') apple(group, kit, [x + dx, 0.15, z + dz]);
      if (kind === 'acorns') acorn(group, kit, [x + dx, 0.17, z + dz], 0.04);
      if (kind === 'cones') {
        const cone = mesh(new THREE.ConeGeometry(0.045, 0.12, 6), 0x7a4a24, [x + dx, 0.24, z + dz], false);
        cone.rotation.x = Math.PI;
        group.add(cone);
      }
    }
  }
  mushroom(group, kit, [1.5, 1.2], 0.16);
  mushroom(group, kit, [1.68, 1.28], 0.11);

  const movers = [
    fallingLeaf(kit, [-1.6, 1.35], 0xe2622b, 0),
    fallingLeaf(kit, [1.5, 1.4], 0xf2a623, 4.5),
    fallingLeaf(kit, [0.2, 1.5], 0xc8442a, 7),
  ];
  const colors = [0xc8642a, 0xf2a623, 0x8a4f22, 0xe2362b, 0x8dcf3a];
  const strings = kit.buntingPair(group, colors, 0x8a5a33);
  const halos = kit.fairyLights(group, [0xff9f1c, 0xffd23f, 0xe2362b, 0xf2a623, 0x8dcf6a]);
  return { strings, movers, halos, lanterns: [kit.hangingLantern(group, [-1.25, 2.38, 1.08])] };
}
