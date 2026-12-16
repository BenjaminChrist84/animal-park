// Decoration that shows at a glance what a child does at each stand:
// numbers at the fox, letters at the owl, a maze at the octopus and
// Connect Four at the bear. Plus some love: fairy lights, bunting, lanterns, pots.
//
// Signs, number and letter tiles are drawn once onto one canvas (the atlas), so
// all of them share one material. "1 2 3" and "A B C" are symbols, not
// translated text. All coordinates are in the stand's own space (front = +z).
import * as THREE from 'three';

// --- Atlas --------------------------------------------------------------------

const ATLAS_SIZE = 1024;
const TILE = 128;
const FONT = (size) => `bold ${size}px "Arial Rounded MT Bold", "Trebuchet MS", Verdana, sans-serif`;

// Tiles with a glyph on a coloured square; the colours are reused for the blocks.
export const TILE_COLORS = {
  1: 0xe74c3c,
  2: 0x3b82f6,
  3: 0x2bb673,
  '+': 0xf39c12,
  '=': 0x9b59b6,
  A: 0xe74c3c,
  B: 0xf4b400,
  C: 0x3b82f6,
};

const css = (hex) => `#${hex.toString(16).padStart(6, '0')}`;

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function glyph(context, text, x, y, size, fill, stroke = 'rgba(50,30,20,0.6)') {
  context.font = FONT(size);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.lineJoin = 'round';
  context.lineWidth = size * 0.12;
  context.strokeStyle = stroke;
  context.strokeText(text, x, y + size * 0.04);
  context.fillStyle = fill;
  context.fillText(text, x, y + size * 0.04);
}

function star(context, x, y, radius, fill) {
  context.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? radius * 0.45 : radius;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    context.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
  }
  context.closePath();
  context.fillStyle = fill;
  context.fill();
}

// Wooden sign board with a light inner field.
function signBoard(context, x, y, inner = '#fff3d6') {
  roundRect(context, x + 4, y + 4, 504, 248, 34);
  context.fillStyle = '#b97a45';
  context.fill();
  roundRect(context, x + 20, y + 20, 472, 216, 24);
  context.fillStyle = inner;
  context.fill();
}

function drawGlyphSign(context, x, y, glyphs) {
  signBoard(context, x, y);
  glyphs.forEach(([text, color], i) => glyph(context, text, x + 116 + i * 140, y + 128, 168, css(color), '#ffffff'));
  star(context, x + 52, y + 56, 16, '#ffc93c');
  star(context, x + 460, y + 200, 16, '#ffc93c');
}

// A little maze in the sea: the octopus starts on the left and finds its way out.
const SIGN_MAZE_WALLS = [
  [[0, 0], [8, 0]], [[0, 3], [8, 3]], [[0, 0], [0, 2]], [[8, 1], [8, 3]],
  [[1, 0], [1, 2]], [[2, 1], [2, 3]], [[3, 0], [3, 2]], [[4, 1], [4, 3]],
  [[5, 0], [5, 2]], [[6, 1], [6, 3]], [[7, 0], [7, 2]],
];

function drawMazeSign(context, x, y) {
  signBoard(context, x, y, '#2e9fd8');
  const cell = 52;
  const left = x + 48;
  const top = y + 50;
  context.strokeStyle = '#fff1cf';
  context.lineWidth = 11;
  context.lineCap = 'round';
  for (const [[x1, y1], [x2, y2]] of SIGN_MAZE_WALLS) {
    context.beginPath();
    context.moveTo(left + x1 * cell, top + y1 * cell);
    context.lineTo(left + x2 * cell, top + y2 * cell);
    context.stroke();
  }
  for (const [cx, cy] of [[1.5, 0.5], [3.5, 2.5], [5.5, 0.5], [6.5, 2.5]]) {
    context.beginPath();
    context.arc(left + cx * cell, top + cy * cell, 9, 0, Math.PI * 2);
    context.fillStyle = '#ffffff';
    context.fill();
  }
  // The little octopus at the start, its mother's heart at the goal.
  context.beginPath();
  context.arc(left - 6, top + 2.5 * cell, 17, 0, Math.PI * 2);
  context.fillStyle = '#b06ad9';
  context.fill();
  context.fillStyle = '#ffffff';
  for (const dx of [-6, 6]) {
    context.beginPath();
    context.arc(left - 6 + dx, top + 2.5 * cell - 3, 4, 0, Math.PI * 2);
    context.fill();
  }
  heart(context, left + 8 * cell + 22, top + 0.5 * cell, 18, '#ff6fa8');
}

function heart(context, x, y, size, fill) {
  context.beginPath();
  context.moveTo(x, y + size * 0.8);
  context.bezierCurveTo(x - size * 1.3, y - size * 0.1, x - size * 0.6, y - size * 1.1, x, y - size * 0.35);
  context.bezierCurveTo(x + size * 0.6, y - size * 1.1, x + size * 1.3, y - size * 0.1, x, y + size * 0.8);
  context.fillStyle = fill;
  context.fill();
}

// Connect Four: red has four in a row at the bottom.
const SIGN_DISCS = ['.......', '..Y....', '.YRY...', 'YRRRRY.'];
const DISC_COLORS = { R: '#e63b3b', Y: '#ffd23f', '.': '#fff3d6' };

function drawConnectFourSign(context, x, y) {
  signBoard(context, x, y);
  roundRect(context, x + 70, y + 36, 372, 184, 20);
  context.fillStyle = '#2f6fd6';
  context.fill();
  SIGN_DISCS.forEach((row, r) => {
    [...row].forEach((disc, c) => {
      context.beginPath();
      context.arc(x + 108 + c * 49.5, y + 66 + r * 41.5, 17, 0, Math.PI * 2);
      context.fillStyle = DISC_COLORS[disc];
      context.fill();
    });
  });
}

function drawTile(context, x, y, text, color) {
  roundRect(context, x + 3, y + 3, TILE - 6, TILE - 6, 18);
  context.fillStyle = css(color);
  context.fill();
  roundRect(context, x + 12, y + 12, TILE - 24, TILE - 24, 12);
  context.strokeStyle = 'rgba(255,255,255,0.45)';
  context.lineWidth = 6;
  context.stroke();
  glyph(context, text, x + TILE / 2, y + TILE / 2, 92, '#ffffff');
}

function drawChalkboard(context, x, y) {
  context.fillStyle = '#2f5a3e';
  context.fillRect(x, y, 256, 128);
  context.fillStyle = 'rgba(255,255,255,0.06)';
  context.fillRect(x + 20, y + 70, 120, 30);
  glyph(context, 'A', x + 52, y + 58, 74, '#fdfdf5', 'rgba(0,0,0,0)');
  glyph(context, 'b', x + 128, y + 58, 74, '#ffe58a', 'rgba(0,0,0,0)');
  glyph(context, 'c', x + 200, y + 58, 74, '#9fe0ff', 'rgba(0,0,0,0)');
  context.strokeStyle = 'rgba(255,255,255,0.7)';
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(x + 28, y + 108);
  context.lineTo(x + 228, y + 108);
  context.stroke();
}

function drawPage(context, x, y, big, small, color) {
  context.fillStyle = '#fffaf0';
  context.fillRect(x, y, TILE, TILE);
  glyph(context, big, x + 44, y + 46, 64, color, 'rgba(0,0,0,0)');
  glyph(context, small, x + 92, y + 54, 46, color, 'rgba(0,0,0,0)');
  context.fillStyle = '#c9bfae';
  for (let i = 0; i < 3; i++) context.fillRect(x + 18, y + 88 + i * 12, 92 - i * 18, 4);
}

let atlas = null;

function getAtlas() {
  if (atlas) return atlas;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = ATLAS_SIZE;
  const context = canvas.getContext('2d');
  const regions = new Map();
  const region = (name, x, y, width, height) => regions.set(name, [x, y, width, height]);

  drawGlyphSign(context, 0, 0, [['1', TILE_COLORS[1]], ['2', TILE_COLORS[2]], ['3', TILE_COLORS[3]]]);
  region('sign-fox', 0, 0, 512, 256);
  drawGlyphSign(context, 512, 0, [['A', TILE_COLORS.A], ['B', TILE_COLORS.B], ['C', TILE_COLORS.C]]);
  region('sign-owl', 512, 0, 512, 256);
  drawMazeSign(context, 0, 256);
  region('sign-octopus', 0, 256, 512, 256);
  drawConnectFourSign(context, 512, 256);
  region('sign-bear', 512, 256, 512, 256);

  Object.entries(TILE_COLORS).forEach(([text, color], i) => {
    const x = (i % 8) * TILE;
    const y = 512 + Math.floor(i / 8) * TILE;
    drawTile(context, x, y, text, color);
    region(`tile-${text}`, x, y, TILE, TILE);
  });
  drawChalkboard(context, 0, 640);
  region('chalkboard', 0, 640, 256, 128);
  drawPage(context, 256, 640, 'A', 'a', '#e74c3c');
  region('page-left', 256, 640, TILE, TILE);
  drawPage(context, 384, 640, 'B', 'b', '#3b82f6');
  region('page-right', 384, 640, TILE, TILE);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.8 });
  atlas = { regions, material };
  return atlas;
}

// A flat picture from the atlas, facing +z.
function picture(name, width, height, [x, y, z], rotationY = 0) {
  const { regions, material } = getAtlas();
  const [rx, ry, rw, rh] = regions.get(name);
  const geometry = new THREE.PlaneGeometry(width, height);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (rx + uv.getX(i) * rw) / ATLAS_SIZE, 1 - (ry + rh - uv.getY(i) * rh) / ATLAS_SIZE);
  }
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotationY;
  mesh.receiveShadow = true;
  return mesh;
}

// --- Shared pieces ----------------------------------------------------------

const materials = new Map();
function material(color) {
  if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85 }));
  return materials.get(color);
}

function mesh(geometry, color, [x, y, z], shadow = true) {
  const result = new THREE.Mesh(geometry, material(color));
  result.position.set(x, y, z);
  result.castShadow = shadow;
  result.receiveShadow = true;
  return result;
}

const box = (w, h, d, color, at, shadow) => mesh(new THREE.BoxGeometry(w, h, d), color, at, shadow);
const ball = (r, color, at, shadow = false) => mesh(new THREE.IcosahedronGeometry(r, 1), color, at, shadow);
function rod(radius, length, color, at, axis = 'y') {
  const result = mesh(new THREE.CylinderGeometry(radius, radius, length, 6), color, at);
  if (axis === 'x') result.rotation.z = Math.PI / 2;
  if (axis === 'z') result.rotation.x = Math.PI / 2;
  return result;
}

const WOOD = 0xc08850;
const WOOD_DARK = 0x8a5a33;
const COUNTER_TOP = 0.98;
const COUNTER_FRONT = 1.035;

// Glass of all lanterns and lamps: it glows in the evening (see setGlow).
export const lampGlass = new THREE.MeshStandardMaterial({ color: 0xfff1c8, emissive: 0xffb347, emissiveIntensity: 0.1, roughness: 0.4 });
// Fairy light bulbs: unlit colours, a bit muted by day, full at night.
export const bulbMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xb8b8b8 });

// A small hanging lantern. Returns where its light is, for the halo.
function hangingLantern(group, [x, y, z]) {
  group.add(rod(0.012, 0.16, 0x3d3d46, [x, y + 0.08, z]));
  group.add(box(0.2, 0.04, 0.2, 0x3d4a5c, [x, y - 0.02, z], false));
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.2, 0.15), lampGlass);
  glass.position.set(x, y - 0.14, z);
  group.add(glass);
  group.add(box(0.18, 0.03, 0.18, 0x3d4a5c, [x, y - 0.255, z], false));
  return new THREE.Vector3(x, y - 0.14, z);
}

function signOnRoof(group, name) {
  group.add(box(1.72, 0.86, 0.08, WOOD_DARK, [0, 3.5, -0.62]));
  group.add(picture(name, 1.62, 0.81, [0, 3.5, -0.575]));
  for (const x of [-0.6, 0.6]) group.add(rod(0.04, 0.5, WOOD_DARK, [x, 2.95, -0.66]));
}

function counterTiles(group, texts, size, gap) {
  const start = -((texts.length - 1) * gap) / 2;
  texts.forEach((text, i) => group.add(picture(`tile-${text}`, size, size, [start + i * gap, 0.54, COUNTER_FRONT])));
}

// A wooden block with a tile on its front (and its top), standing on the counter.
function letterBlock(group, text, [x, y, z], rotationY = 0, size = 0.28) {
  const block = new THREE.Group();
  block.add(box(size, size, size, TILE_COLORS[text], [0, 0, 0]));
  block.add(picture(`tile-${text}`, size * 0.96, size * 0.96, [0, 0, size / 2 + 0.003]));
  const top = picture(`tile-${text}`, size * 0.96, size * 0.96, [0, size / 2 + 0.003, 0]);
  top.rotation.x = -Math.PI / 2;
  block.add(top);
  block.position.set(x, y + size / 2, z);
  block.rotation.y = rotationY;
  group.add(block);
}

function colorGeometry(geometry, color) {
  const c = new THREE.Color(color);
  const colors = new Float32Array(geometry.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) colors.set([c.r, c.g, c.b], i);
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

// Fairy lights along the front edge of the awning, sagging between the posts.
function fairyLights(group, colors, { from = -1.32, to = 1.32, y = 2.52, z = 1.22, sag = 0.13, scallops = 2 } = {}) {
  const halos = [];
  const count = 17;
  const wirePoints = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    wirePoints.push(new THREE.Vector3(from + (to - from) * t, y - sag * Math.abs(Math.sin(Math.PI * scallops * t)), z));
  }
  const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wirePoints), 40, 0.008, 3), material(0x2e4a2e));
  group.add(wire);
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const color = colors[i % colors.length];
    const geometry = colorGeometry(new THREE.SphereGeometry(0.04, 6, 4).scale(1, 1.35, 1), color);
    const bulb = new THREE.Mesh(geometry, bulbMaterial);
    bulb.position.set(from + (to - from) * t, y - sag * Math.abs(Math.sin(Math.PI * scallops * t)) - 0.05, z);
    group.add(bulb);
    halos.push({ position: bulb.position.clone(), color });
  }
  return halos;
}

// A string of pennants from `start` to `end` that sways in the wind.
// It is its own mesh (one draw call), with the colours in the vertices.
function bunting(start, end, colors, phase) {
  const direction = end.clone().sub(start);
  const length = direction.length();
  const xAxis = direction.normalize();
  const zAxis = new THREE.Vector3().crossVectors(xAxis, new THREE.Vector3(0, 1, 0)).normalize();
  const yAxis = new THREE.Vector3().crossVectors(zAxis, xAxis);
  const pivot = new THREE.Group();
  pivot.position.copy(start);
  pivot.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis));
  const swing = new THREE.Group();
  pivot.add(swing);

  const sag = (t) => -0.22 * 4 * t * (1 - t);
  const positions = [];
  const vertexColors = [];
  const count = Math.max(4, Math.round(length / 0.24));
  for (let i = 0; i < count; i++) {
    const t0 = (i + 0.12) / count;
    const t1 = (i + 0.88) / count;
    const tm = (i + 0.5) / count;
    const tip = [tm * length, sag(tm) - 0.24, 0];
    positions.push(t0 * length, sag(t0), 0, tip[0], tip[1], tip[2], t1 * length, sag(t1), 0);
    const c = new THREE.Color(colors[i % colors.length]);
    for (let v = 0; v < 3; v++) vertexColors.push(c.r, c.g, c.b);
  }
  // The string itself.
  const stringPoints = Array.from({ length: 21 }, (_, i) => new THREE.Vector3((i / 20) * length, sag(i / 20), 0));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(vertexColors, 3));
  geometry.computeVertexNormals();
  const flags = new THREE.Mesh(geometry, buntingMaterial);
  flags.castShadow = true;
  swing.add(flags);
  swing.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stringPoints), 20, 0.01, 3), material(0xf4ecd8)));

  return {
    object: pivot,
    update(time) {
      swing.rotation.x = Math.sin(time * 1.6 + phase) * 0.22 + Math.sin(time * 2.7 + phase * 2) * 0.06;
    },
  };
}

const buntingMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true, roughness: 0.9 });

// Two strings of bunting from the sign down to poles left and right of the stand.
function buntingPair(group, colors, poleColor) {
  const strings = [];
  for (const side of [-1, 1]) {
    const pole = new THREE.Vector3(side * 2.05, 2.35, 1.15);
    group.add(rod(0.045, 2.35, poleColor, [pole.x, 1.175, pole.z]));
    group.add(ball(0.08, 0xffd23f, [pole.x, 2.4, pole.z], true));
    const string = bunting(new THREE.Vector3(side * 0.82, 3.9, -0.6), pole, side < 0 ? colors : [...colors].reverse(), side);
    strings.push(string);
  }
  return strings;
}

function flowerPot(group, [x, z], flowerColors) {
  group.add(mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.3, 8), 0xc8643c, [x, 0.15, z]));
  group.add(mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 8), 0xd97a4e, [x, 0.3, z]));
  group.add(mesh(new THREE.IcosahedronGeometry(0.22, 0), 0x4fae45, [x, 0.42, z]));
  flowerColors.forEach((color, i) => {
    const angle = (i / flowerColors.length) * Math.PI * 2;
    group.add(ball(0.06, color, [x + Math.cos(angle) * 0.14, 0.55 + (i % 2) * 0.05, z + Math.sin(angle) * 0.14]));
  });
}

// --- The stands -------------------------------------------------------------

function decorateFox(group) {
  signOnRoof(group, 'sign-fox');
  counterTiles(group, ['1', '+', '2', '=', '3'], 0.4, 0.5);

  // Number blocks, the 3 on top.
  letterBlock(group, '1', [-1.05, COUNTER_TOP, 0.55], 0.25);
  letterBlock(group, '2', [-0.74, COUNTER_TOP, 0.66], -0.2);
  letterBlock(group, '3', [-0.92, COUNTER_TOP + 0.28, 0.6], 0.1);

  // An abacus with three rows of beads.
  const abacus = new THREE.Group();
  abacus.add(box(0.62, 0.05, 0.16, WOOD_DARK, [0, 0.025, 0]));
  for (const x of [-0.29, 0.29]) abacus.add(box(0.04, 0.5, 0.06, WOOD_DARK, [x, 0.27, 0]));
  abacus.add(box(0.62, 0.04, 0.06, WOOD_DARK, [0, 0.52, 0]));
  const rows = [[0.14, 0xe74c3c, 3], [0.27, 0xffc93c, 2], [0.4, 0x3b82f6, 4]];
  for (const [y, color, left] of rows) {
    abacus.add(rod(0.008, 0.56, 0x6b6b6b, [0, y, 0], 'x'));
    for (let i = 0; i < 5; i++) {
      const x = i < left ? -0.22 + i * 0.075 : 0.25 - (4 - i) * 0.075;
      const bead = mesh(new THREE.SphereGeometry(0.036, 8, 6), color, [x, y, 0], false);
      bead.scale.x = 0.8;
      abacus.add(bead);
    }
  }
  abacus.position.set(0.82, COUNTER_TOP, 0.6);
  abacus.rotation.y = -0.2;
  group.add(abacus);

  flowerPot(group, [1.75, 1.05], [0xf0525a, 0xffc93c, 0xf0525a, 0xb07cff, 0xffffff]);

  const halos = fairyLights(group, [0xff5a5a, 0xffd23f, 0x5ad66b, 0x4ab0ff, 0xff7ad0]);
  return { halos, lanterns: [hangingLantern(group, [-1.25, 2.38, 1.08])] };
}

function decorateOwl(group) {
  signOnRoof(group, 'sign-owl');
  counterTiles(group, ['A', 'B', 'C'], 0.46, 0.66);

  letterBlock(group, 'A', [-1.02, COUNTER_TOP, 0.58], 0.3);
  letterBlock(group, 'B', [-0.98, COUNTER_TOP + 0.28, 0.6], -0.15);
  letterBlock(group, 'C', [-0.7, COUNTER_TOP, 0.68], -0.35);

  // An open book.
  const book = new THREE.Group();
  book.add(box(0.62, 0.03, 0.4, 0xc0392b, [0, 0.015, 0]));
  for (const side of [-1, 1]) {
    const page = picture(side < 0 ? 'page-left' : 'page-right', 0.28, 0.36, [side * 0.145, 0.05, 0]);
    page.rotation.set(-Math.PI / 2, side * 0.12, 0);
    book.add(page);
  }
  book.position.set(0.82, COUNTER_TOP, 0.6);
  book.rotation.y = -0.25;
  group.add(book);

  // A chalkboard on an easel next to the stand.
  const easel = new THREE.Group();
  for (const x of [-0.38, 0.38]) {
    const leg = rod(0.03, 1.5, WOOD_DARK, [x, 0.72, 0]);
    leg.rotation.x = -0.12;
    easel.add(leg);
  }
  const back = rod(0.03, 1.4, WOOD_DARK, [0, 0.68, -0.25]);
  back.rotation.x = 0.25;
  easel.add(back);
  easel.add(box(0.94, 0.56, 0.05, WOOD, [0, 0.98, 0.05]));
  easel.add(picture('chalkboard', 0.84, 0.46, [0, 0.98, 0.08]));
  easel.add(box(0.9, 0.04, 0.1, WOOD, [0, 0.67, 0.08]));
  easel.add(box(0.12, 0.03, 0.03, 0xffffff, [0.2, 0.705, 0.09], false));
  easel.position.set(-1.95, 0, 0.85);
  easel.rotation.y = 0.35;
  group.add(easel);

  const strings = buntingPair(group, [0x5cbf4a, 0xffc93c, 0x4ab0ff, 0xff7a59, 0xffffff], 0xf2e8d5);
  return { strings, lanterns: [hangingLantern(group, [1.25, 2.38, 1.08])] };
}

// A tiny maze on the counter, seen from above.
const MODEL_MAZE_WALLS = [
  // [x, z, length, along x?] in cells of a 4 x 4 board
  [0, 0, 4, true], [0, 4, 4, true], [0, 1, 3, false], [4, 0, 3, false],
  [1, 0, 3, false], [2, 1, 3, false], [3, 0, 2, false], [3, 3, 1, true],
];

function decorateOctopus(group) {
  signOnRoof(group, 'sign-octopus');

  const maze = new THREE.Group();
  const cell = 0.12;
  maze.add(box(0.56, 0.04, 0.56, 0xf5dca6, [0, 0.02, 0]));
  for (const [x, z, length, alongX] of MODEL_MAZE_WALLS) {
    const w = alongX ? length * cell + 0.03 : 0.03;
    const d = alongX ? 0.03 : length * cell + 0.03;
    const cx = (alongX ? x + length / 2 : x) * cell - 0.24;
    const cz = (alongX ? z : z + length / 2) * cell - 0.24;
    maze.add(box(w, 0.07, d, 0x2e9fd8, [cx, 0.075, cz], false));
  }
  maze.add(ball(0.035, 0xffffff, [-0.18, 0.07, 0.18]));
  maze.add(ball(0.035, 0xffffff, [0.06, 0.07, -0.06]));
  maze.add(ball(0.045, 0xb06ad9, [-0.18, 0.08, -0.18]));
  maze.position.set(-0.85, COUNTER_TOP, 0.6);
  maze.rotation.set(0.25, 0.3, 0);
  maze.position.y += 0.06;
  group.add(maze);
  // Tilt it towards the children on a little stand.
  group.add(box(0.4, 0.1, 0.1, WOOD_DARK, [-0.85, COUNTER_TOP + 0.05, 0.42]));

  // Shells and pearls.
  for (const [x, z, color, r] of [[0.65, 0.55, 0xffb3c7, 0.1], [0.95, 0.7, 0xffe0b0, 0.09], [1.05, 0.45, 0xff9fb5, 0.07]]) {
    const shell = mesh(new THREE.ConeGeometry(r, r * 1.2, 7), color, [x, COUNTER_TOP + r * 0.4, z], false);
    shell.rotation.set(-1.2, x * 2, 0);
    group.add(shell);
  }
  for (const [x, z] of [[0.8, 0.82], [0.86, 0.78], [0.78, 0.74], [0.5, 0.8]]) group.add(ball(0.035, 0xfffdf5, [x, COUNTER_TOP + 0.035, z]));

  // A starfish and a life ring on the front of the counter.
  const starfish = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const arm = mesh(new THREE.ConeGeometry(0.06, 0.2, 4), 0xff8c42, [0, 0, 0], false);
    const angle = (i / 5) * Math.PI * 2;
    arm.position.set(Math.sin(angle) * 0.09, Math.cos(angle) * 0.09, 0);
    arm.rotation.z = -angle;
    starfish.add(arm);
  }
  starfish.position.set(-0.75, 0.55, COUNTER_FRONT + 0.02);
  starfish.rotation.z = 0.3;
  group.add(starfish);
  for (let i = 0; i < 4; i++) {
    const quarter = mesh(new THREE.TorusGeometry(0.17, 0.055, 6, 6, Math.PI / 2), i % 2 ? 0xffffff : 0xe74c3c, [0.7, 0.55, COUNTER_FRONT + 0.05], false);
    quarter.rotation.z = (i * Math.PI) / 2;
    group.add(quarter);
  }
  group.add(ball(0.05, 0xfffdf5, [0, 0.55, COUNTER_FRONT + 0.01]));

  const halos = fairyLights(group, [0x5ee0ff, 0x4a7dff, 0xff8ad0, 0xfff6c8, 0x9a6bff]);
  return { halos, lanterns: [hangingLantern(group, [-1.25, 2.38, 1.08])] };
}

// Connect Four board on the counter: red is about to win.
const MODEL_DISCS = ['.....', '..Y..', '.YRY.', 'YRRRR'];

function decorateBear(group) {
  signOnRoof(group, 'sign-bear');

  const board = new THREE.Group();
  board.add(box(0.66, 0.54, 0.06, 0x2f6fd6, [0, 0.31, 0]));
  for (const x of [-0.3, 0.3]) board.add(box(0.06, 0.04, 0.24, 0x2457b0, [x, 0.02, 0]));
  const disc = new THREE.CircleGeometry(0.048, 12);
  MODEL_DISCS.forEach((row, r) => {
    [...row].forEach((d, c) => {
      const color = d === 'R' ? 0xe63b3b : d === 'Y' ? 0xffd23f : 0x1d3d7a;
      for (const side of [1, -1]) {
        const face = mesh(disc, color, [-0.24 + c * 0.12, 0.49 - r * 0.115, side * 0.032], false);
        if (side < 0) face.rotation.y = Math.PI;
        board.add(face);
      }
    });
  });
  board.position.set(0.82, COUNTER_TOP, 0.6);
  board.rotation.y = -0.25;
  group.add(board);

  // Stacks of loose discs.
  for (const [x, color] of [[-1.05, 0xe63b3b], [-0.8, 0xffd23f]]) {
    for (let i = 0; i < 4; i++) {
      group.add(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 12), color, [x + Math.sin(i) * 0.01, COUNTER_TOP + 0.015 + i * 0.033, 0.62], false));
    }
  }

  // Four in a row on the counter front.
  const frontDisc = new THREE.CircleGeometry(0.17, 16);
  [0xe63b3b, 0xffd23f, 0xe63b3b, 0xffd23f].forEach((color, i) => {
    group.add(mesh(frontDisc, color, [-0.84 + i * 0.56, 0.54, COUNTER_FRONT], false));
  });

  // A honey pot for the bear.
  group.add(mesh(new THREE.SphereGeometry(0.26, 10, 8), 0xe0a030, [-1.8, 0.24, 1.0]));
  group.add(mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.1, 10), 0xe0a030, [-1.8, 0.5, 1.0]));
  group.add(mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 10), 0xf2e8d5, [-1.8, 0.56, 1.0]));
  group.add(mesh(new THREE.SphereGeometry(0.1, 8, 6), 0xffc93c, [-1.8, 0.5, 1.2], false));

  // A little flag on top of the sign.
  group.add(rod(0.02, 0.55, WOOD_DARK, [0.7, 4.2, -0.62]));
  const flag = mesh(new THREE.BufferGeometry(), 0xe63b3b, [0.7, 4.4, -0.62]);
  flag.geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.07, 0, 0, -0.13, 0, 0.32, -0.03, 0], 3));
  flag.geometry.computeVertexNormals();
  flag.material = new THREE.MeshStandardMaterial({ color: 0xe63b3b, side: THREE.DoubleSide, flatShading: true });
  group.add(flag);

  const strings = buntingPair(group, [0xe63b3b, 0xffd23f, 0x2f6fd6, 0xffffff], 0xc0392b);
  return { strings, lanterns: [hangingLantern(group, [-1.25, 2.38, 1.08])] };
}

const DECORATORS = { fox: decorateFox, owl: decorateOwl, octopus: decorateOctopus, bear: decorateBear };

// Adds the decoration of stand `id` to `group`. Returns the swaying bunting
// (to keep apart from the static parts), and where its lights are.
export function decorateStand(id, group) {
  const { strings = [], halos = [], lanterns = [] } = DECORATORS[id](group);
  for (const string of strings) group.add(string.object);
  return {
    moving: strings.map((s) => s.object),
    halos,
    lanterns,
    update(time) {
      for (const string of strings) string.update(time);
    },
  };
}
