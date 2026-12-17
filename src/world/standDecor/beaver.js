// The decoration of the beaver's stand, in its own file so that it can grow
// without touching standDecor.js. standDecor.js calls both functions and hands
// over a kit of its helpers (see CANVAS_KIT and DECOR_KIT there).
//
// It shows puzzles at a glance: a sign with interlocking pieces, big wooden
// puzzle pieces on the counter front, a puzzle with its last piece hovering
// over the gap. And the beaver's world: a little dam of logs across a pond,
// gnawed stumps with wood chips, and a stack of logs.

const PIECE_COLORS = ['#e74c3c', '#ffd23f', '#3b82f6', '#2bb673'];
const PIECE_HEX = [0xe74c3c, 0xffd23f, 0x3b82f6, 0x2bb673];

// One side of a puzzle piece from (x0, y0) to (x1, y1), with a tab (side 1) or a
// hole (side -1) in the middle. Works on a canvas path and on a THREE.Shape alike.
function edge(path, x0, y0, x1, y1, side, depth) {
  if (side === 0) return path.lineTo(x1, y1);
  const length = Math.hypot(x1 - x0, y1 - y0);
  const ux = (x1 - x0) / length;
  const uy = (y1 - y0) / length;
  const at = (along, out) => [x0 + ux * along * length + uy * out * depth * side, y0 + uy * along * length - ux * out * depth * side];
  path.lineTo(...at(0.36, 0));
  path.bezierCurveTo(...at(0.42, 0.3), ...at(0.3, 0.95), ...at(0.5, 0.95));
  path.bezierCurveTo(...at(0.7, 0.95), ...at(0.58, 0.3), ...at(0.64, 0));
  path.lineTo(x1, y1);
}

// The outline of a piece on cell (x, y, size, size); sides are [top, right, bottom, left].
function outline(path, x, y, size, [top, right, bottom, left]) {
  const depth = size * 0.22;
  path.moveTo(x, y);
  edge(path, x, y, x + size, y, top, depth);
  edge(path, x + size, y, x + size, y + size, right, depth);
  edge(path, x + size, y + size, x, y + size, bottom, depth);
  edge(path, x, y + size, x, y, left, depth);
}

function drawPiece(context, x, y, size, sides, fill) {
  context.beginPath();
  outline(context, x, y, size, sides);
  context.closePath();
  context.fillStyle = fill;
  context.fill();
  context.lineJoin = 'round';
  context.lineWidth = 5;
  context.strokeStyle = 'rgba(255,255,255,0.85)';
  context.stroke();
}

// The sign: the beaver beside four interlocking pieces, the last one on its way in.
function drawSign(context, x, y, kit) {
  kit.signBoard(context, x, y, '#dff3ff');
  context.font = kit.EMOJI_FONT(140);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = '#000000';
  context.fillText('🦫', x + 125, y + 140);
  const size = 76;
  const left = x + 262;
  const top = y + 52;
  drawPiece(context, left, top, size, [0, 1, -1, 0], PIECE_COLORS[0]);
  drawPiece(context, left + size, top, size, [0, 0, 1, -1], PIECE_COLORS[1]);
  drawPiece(context, left, top + size, size, [1, -1, 0, 0], PIECE_COLORS[2]);
  // The last piece hovers a bit off its place, tilted.
  context.save();
  context.translate(left + size * 1.5 + 34, top + size * 1.5 + 4);
  context.rotate(0.22);
  drawPiece(context, -size / 2, -size / 2, size, [-1, 0, 0, 1], PIECE_COLORS[3]);
  context.restore();
  kit.star(context, x + 52, y + 56, 16, '#ffc93c');
  kit.star(context, x + 470, y + 48, 13, '#ffc93c');
  kit.star(context, x + 236, y + 206, 12, '#ffc93c');
}

// A little picture puzzle for the counter (4 : 3), 3 x 2 pieces, one missing.
const PUZZLE_SIDES = [
  [0, 1, 1, 0], [0, -1, -1, -1], [0, 0, 1, 1],
  [-1, -1, 0, 0], [1, 1, 0, 1], [-1, 0, 0, -1],
];

function drawPuzzle(context, x, y, kit) {
  const width = 256;
  const height = 192;
  const cell = 256 / 3;
  context.fillStyle = '#c99a5c';
  context.fillRect(x, y, width, height);
  // The picture: sky, sun, hills, a river and a tree.
  context.save();
  context.beginPath();
  context.rect(x + 6, y + 6, width - 12, height - 12);
  context.clip();
  const sky = context.createLinearGradient(0, y, 0, y + 110);
  sky.addColorStop(0, '#7cc8f7');
  sky.addColorStop(1, '#d8f1ff');
  context.fillStyle = sky;
  context.fillRect(x, y, width, height);
  kit.ellipse(context, x + 70, y + 150, 140, 60, 0, '#7ccb57');
  kit.ellipse(context, x + 210, y + 140, 120, 50, 0, '#86d45f');
  kit.ellipse(context, x + 140, y + 180, 160, 22, -0.08, '#4fb3e8');
  context.font = kit.EMOJI_FONT(44);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = '#000000';
  context.fillText('☀️', x + 40, y + 40);
  context.fillText('🌳', x + 210, y + 92);
  context.font = kit.EMOJI_FONT(34);
  context.fillText('🦆', x + 120, y + 158);
  context.fillText('🌷', x + 40, y + 128);
  context.restore();
  // The seams, and the missing piece at the top right.
  context.lineJoin = 'round';
  for (let i = 0; i < 6; i++) {
    const px = x + (i % 3) * cell;
    const py = y + Math.floor(i / 3) * 96;
    context.save();
    context.translate(px, py);
    context.scale(1, 96 / cell);
    context.beginPath();
    outline(context, 0, 0, cell, PUZZLE_SIDES[i]);
    context.closePath();
    context.restore();
    if (i === 2) {
      context.fillStyle = '#b5844e';
      context.fill();
      context.setLineDash([8, 6]);
      context.lineWidth = 3;
      context.strokeStyle = '#fff3d6';
      context.stroke();
      context.setLineDash([]);
    } else {
      context.lineWidth = 2;
      context.strokeStyle = 'rgba(90,55,20,0.45)';
      context.stroke();
    }
  }
}

// Paints this stand's pictures onto the shared atlas canvas, inside the
// 512 x 512 area starting at (x, y), and names each with kit.region(name, x, y,
// width, height). Names start with "beaver-".
export function paintAtlas(context, { x, y }, kit) {
  drawSign(context, x, y, kit);
  kit.region('beaver-sign', x, y, 512, 256);
  drawPuzzle(context, x, y + 256, kit);
  kit.region('beaver-puzzle', x, y + 256, 256, 192);
}

// --- 3D -------------------------------------------------------------------------

// A chunky puzzle piece of `size`, standing upright and facing +z, as an extruded shape.
function puzzlePiece(kit, size, sides, color, thickness = 0.06) {
  const { THREE } = kit;
  const shape = new THREE.Shape();
  // Shape space has y up; draw the outline flipped so "top" stays on top.
  outline(shape, -size / 2, -size / 2, size, [sides[2], sides[1], sides[0], sides[3]]);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 6 });
  geometry.translate(0, 0, -thickness / 2);
  const piece = new THREE.Mesh(geometry, kit.material(color));
  piece.castShadow = true;
  piece.receiveShadow = true;
  return piece;
}

// A log lying along x.
function log(kit, group, [x, y, z], length, radius, rotationY = 0) {
  const { THREE } = kit;
  const trunk = kit.mesh(new THREE.CylinderGeometry(radius, radius, length, 8), 0x8a5a33, [0, 0, 0]);
  trunk.rotation.z = Math.PI / 2;
  const holder = new THREE.Group();
  holder.add(trunk);
  for (const side of [-1, 1]) {
    const end = kit.mesh(new THREE.CylinderGeometry(radius * 0.98, radius * 0.98, 0.012, 8), 0xf1d6a8, [side * (length / 2 + 0.004), 0, 0], false);
    end.rotation.z = Math.PI / 2;
    holder.add(end);
  }
  holder.position.set(x, y, z);
  holder.rotation.y = rotationY;
  group.add(holder);
}

// A gnawed stump: the trunk narrows to a point, as beavers leave them.
function gnawedStump(kit, group, [x, z], height, radius) {
  const { THREE } = kit;
  group.add(kit.mesh(new THREE.CylinderGeometry(radius, radius * 1.15, height * 0.55, 9), 0x7a4a24, [x, height * 0.275, z]));
  group.add(kit.mesh(new THREE.CylinderGeometry(radius * 0.35, radius, height * 0.3, 9), 0xd8b27a, [x, height * 0.7, z]));
  group.add(kit.mesh(new THREE.ConeGeometry(radius * 0.35, height * 0.18, 9), 0xd8b27a, [x, height * 0.94, z]));
  // Wood chips around it.
  for (let i = 0; i < 5; i++) {
    const angle = i * 1.3 + x;
    const chip = kit.box(0.07, 0.015, 0.04, 0xe8c995, [x + Math.cos(angle) * (radius + 0.12), 0.008, z + Math.sin(angle) * (radius + 0.12)], false);
    chip.rotation.y = angle * 2;
    group.add(chip);
  }
}

// Adds the stand's decoration to `group` (stand space, front = +z) and returns
// its moving parts and lights: { strings, movers, halos, lanterns }.
export function decorate(group, kit) {
  const { THREE, COUNTER_TOP, COUNTER_FRONT } = kit;
  kit.signOnRoof(group, 'beaver-sign');

  // Four big puzzle pieces on the counter front, fitted into each other.
  const frontSides = [[0, 1, 0, 0], [0, -1, 0, -1], [0, 1, 0, 1], [0, 0, 0, -1]];
  const size = 0.42;
  frontSides.forEach((sides, i) => {
    const piece = puzzlePiece(kit, size, sides, PIECE_HEX[i]);
    piece.position.set((i - 1.5) * size, 0.54, COUNTER_FRONT + 0.03);
    group.add(piece);
  });

  // A picture puzzle in a wooden tray on the counter; its last piece hovers over the gap.
  const tray = new THREE.Group();
  tray.add(kit.box(0.66, 0.035, 0.5, kit.WOOD_DARK, [0, 0.0175, 0]));
  const picture = kit.picture('beaver-puzzle', 0.6, 0.45, [0, 0.037, 0]);
  picture.rotation.x = -Math.PI / 2;
  tray.add(picture);
  tray.position.set(-0.72, COUNTER_TOP, 0.62);
  tray.rotation.y = 0.12;
  group.add(tray);
  const gap = new THREE.Vector3(0.2, 0.06, -0.11).applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.12).add(tray.position);
  const hovering = new THREE.Group();
  hovering.add(puzzlePiece(kit, 0.2, [0, 0, -1, 1], 0x2bb673, 0.03));
  const lastPiece = {
    object: hovering,
    update(time) {
      hovering.position.set(gap.x, gap.y + 0.14 + Math.sin(time * 1.7) * 0.04, gap.z);
      hovering.rotation.set(-0.9 + Math.sin(time * 1.3) * 0.12, 0.12, Math.sin(time * 0.9) * 0.25);
    },
  };

  // Loose pieces on the right of the counter.
  [[0.6, 0.55, 0.3, 0], [0.86, 0.7, -0.5, 1], [0.72, 0.86, 1.1, 2]].forEach(([x, z, turn, color]) => {
    const piece = puzzlePiece(kit, 0.16, [1, -1, 1, 0], PIECE_HEX[color], 0.03);
    piece.rotation.set(-Math.PI / 2, 0, turn);
    piece.position.set(x, COUNTER_TOP + 0.02, z);
    group.add(piece);
  });

  // A little dam on the left: a pond held back by a wall of logs and sticks.
  const pond = [-2.25, 0.5];
  group.add(kit.mesh(new THREE.CylinderGeometry(0.74, 0.78, 0.06, 18), 0x9aa3ad, [pond[0], 0.03, pond[1]]));
  group.add(kit.mesh(new THREE.CylinderGeometry(0.67, 0.67, 0.04, 18), 0x4fb3e8, [pond[0], 0.05, pond[1]], false));
  const dam = new THREE.Group();
  [[0, 0.08, 0, 1.1, 0.07], [0.05, 0.2, 0.02, 0.95, 0.065], [-0.04, 0.31, 0.01, 0.78, 0.06]].forEach(([x, y, z, length, radius]) => log(kit, dam, [x, y, z], length, radius));
  for (const [x, tilt] of [[-0.35, 0.5], [0.1, -0.4], [0.38, 0.3]]) {
    const stick = kit.rod(0.018, 0.5, 0xb98a55, [x, 0.28, 0.08]);
    stick.rotation.z = tilt;
    dam.add(stick);
  }
  dam.add(kit.mesh(new THREE.IcosahedronGeometry(0.1, 0), 0x6b4f35, [0.5, 0.1, 0.06]));
  dam.position.set(pond[0] + 0.1, 0, pond[1] + 0.62);
  dam.rotation.y = 0.15;
  group.add(dam);
  // A beaver lodge: a dome of sticks at the back of the pond.
  const lodge = kit.mesh(new THREE.SphereGeometry(0.42, 9, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x7a5232, [pond[0] - 0.12, 0.05, pond[1] - 0.25]);
  lodge.scale.y = 0.8;
  group.add(lodge);
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    const stick = kit.rod(0.015, 0.45, 0x9c6a3a, [pond[0] - 0.12 + Math.cos(angle) * 0.25, 0.22, pond[1] - 0.25 + Math.sin(angle) * 0.25]);
    stick.rotation.set(Math.sin(angle) * 0.9, 0, -Math.cos(angle) * 0.9);
    group.add(stick);
  }
  for (const [dx, dz] of [[0.25, 0.15], [-0.3, 0.3]]) {
    const pad = kit.mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 10), 0x5cbf4a, [pond[0] + dx, 0.08, pond[1] + dz], false);
    group.add(pad);
  }

  // On the right: two gnawed stumps and a stack of logs.
  gnawedStump(kit, group, [1.95, 0.05], 0.55, 0.17);
  gnawedStump(kit, group, [2.45, 0.55], 0.4, 0.13);
  const stack = new THREE.Group();
  [[0, 0.08, -0.09], [0, 0.08, 0.09], [0, 0.22, 0]].forEach(([x, y, z]) => log(kit, stack, [x, y, z], 0.62, 0.08));
  stack.position.set(1.95, 0, 1.0);
  stack.rotation.y = 0.35;
  group.add(stack);

  const strings = kit.buntingPair(group, PIECE_HEX, 0x8a5a33);
  const halos = kit.fairyLights(group, [0xe74c3c, 0xffd23f, 0x3b82f6, 0x2bb673, 0xff9f1c]);
  return { strings, movers: [lastPiece], halos, lanterns: [kit.hangingLantern(group, [-1.25, 2.38, 1.08])] };
}
