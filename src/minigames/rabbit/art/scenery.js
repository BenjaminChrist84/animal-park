// The look of each course: sky, two far layers that scroll slower (parallax), the
// ground and its little decorations, painted in code with a fixed seed.
import { createGrid, ellipse, line, outline, polygon, rect, seeded, set, shaded, toCanvas } from './pixels.js';

export const LAYER_WIDTH = 512;

// Smooth hills that repeat after LAYER_WIDTH pixels.
function ridge(random, base, waves) {
  const parts = waves.map(([cycles, amp]) => ({ cycles, amp, phase: random() * Math.PI * 2 }));
  return (x) => base + parts.reduce((sum, { cycles, amp, phase }) => sum + amp * Math.sin((2 * Math.PI * cycles * x) / LAYER_WIDTH + phase), 0);
}

function fillBelow(g, height, colour, speckle) {
  for (let x = 0; x < g.w; x++) {
    const top = Math.round(height(x));
    for (let y = Math.max(0, top); y < g.h; y++) {
      const dot = speckle && (x * 7 + y * 13) % 23 === 0;
      set(g, x, y, dot ? speckle : colour);
    }
  }
}

// --- Far and near layers per course -----------------------------------------------------

function meadowFar() {
  const r = seeded(11);
  const g = createGrid(LAYER_WIDTH, 110);
  fillBelow(g, ridge(r, 40, [[2, 14], [5, 6]]), '#a8dcae', '#bfe6c0');
  fillBelow(g, ridge(r, 66, [[3, 12], [7, 5]]), '#86c873', '#9bd486');
  for (let i = 0; i < 14; i++) {
    const x = r() * LAYER_WIDTH;
    const y = 58 + r() * 26;
    rect(g, x, y, 1, 4, '#6f5034');
    ellipse(g, x + 0.5, y - 1, 3, 3, '#5aa84a');
    ellipse(g, x - 0.3, y - 2, 2, 2, '#7cc466');
  }
  return g;
}

function meadowNear() {
  const r = seeded(12);
  const g = createGrid(LAYER_WIDTH, 60);
  fillBelow(g, ridge(r, 44, [[4, 5], [9, 2]]), '#5fae49');
  for (let i = 0; i < 18; i++) {
    const x = r() * LAYER_WIDTH;
    const s = 5 + r() * 5;
    shaded(g, x, 50 - s * 0.4, s * 1.4, s, '#4f9e3c', '#3c7f2e');
    for (let k = 0; k < 3; k++) set(g, x - s + r() * s * 2, 50 - s * 0.4 - r() * s * 0.6, ['#ffffff', '#f7d84a', '#ff8fb0'][k]);
  }
  // A little fence.
  for (let x = 0; x < LAYER_WIDTH; x += 8) rect(g, x + 2, 40, 2, 12, '#e8d2a8');
  rect(g, 0, 43, LAYER_WIDTH, 1, '#d4b986');
  rect(g, 0, 48, LAYER_WIDTH, 1, '#d4b986');
  return g;
}

function pine(g, x, base, height, dark, light) {
  for (let k = 0; k < 4; k++) {
    const y = base - (height * k) / 4;
    const w = (height / 3.2) * (1 - k / 5);
    polygon(g, [[x - w, y], [x + w, y], [x, y - height / 2.6]], dark);
    if (light) polygon(g, [[x - w * 0.5, y - 1], [x, y - 1], [x, y - height / 2.9]], light);
  }
}

function forestFar() {
  const r = seeded(21);
  const g = createGrid(LAYER_WIDTH, 120);
  fillBelow(g, ridge(r, 70, [[2, 8]]), '#6fae94');
  for (let x = -6; x < LAYER_WIDTH + 6; x += 9 + r() * 6) pine(g, x, 96, 40 + r() * 30, '#5c9c84', null);
  for (let x = -6; x < LAYER_WIDTH + 6; x += 12 + r() * 8) pine(g, x, 120, 50 + r() * 30, '#3f7f64', '#4f9274');
  return g;
}

function forestNear() {
  const r = seeded(22);
  const height = 320;
  const g = createGrid(LAYER_WIDTH, height);
  for (let i = 0; i < 7; i++) {
    const x = (i + r() * 0.6) * (LAYER_WIDTH / 7);
    const w = 6 + r() * 5;
    rect(g, x - w / 2, 40, w, height - 40, '#6a4630');
    rect(g, x - w / 2, 40, 2, height - 40, '#8a6040');
    rect(g, x + w / 2 - 2, 40, 2, height - 40, '#4e321e');
    // Branches and a big crown at the top.
    line(g, x, 90 + r() * 20, x + 14, 70, '#5a3c26');
    line(g, x, 110 + r() * 20, x - 14, 92, '#5a3c26');
    for (let k = 0; k < 12; k++) ellipse(g, x - 22 + r() * 44, 16 + r() * 40, 10 + r() * 7, 7 + r() * 5, k % 3 ? '#2f6b3a' : '#3c7f45');
  }
  for (let i = 0; i < 20; i++) {
    const x = r() * LAYER_WIDTH;
    for (let k = -2; k <= 2; k++) line(g, x, height, x + k * 4, height - 8 - Math.abs(k) * -2 - 4, '#3d8a3a');
  }
  return g;
}

function caveFar() {
  const r = seeded(31);
  const g = createGrid(LAYER_WIDTH, 130);
  fillBelow(g, ridge(r, 70, [[3, 18], [8, 6]]), '#3a3358');
  for (let i = 0; i < 9; i++) {
    const x = r() * LAYER_WIDTH;
    const h = 20 + r() * 40;
    polygon(g, [[x - 7, 130], [x + 7, 130], [x + 1, 130 - h], [x - 1, 130 - h]], '#2c2645');
  }
  for (let i = 0; i < 12; i++) {
    const x = r() * LAYER_WIDTH;
    const y = 80 + r() * 40;
    const h = 6 + r() * 8;
    polygon(g, [[x - 3, y], [x + 3, y], [x, y - h]], i % 2 ? '#7fd6e8' : '#c78ef0');
    set(g, x, y - h + 2, '#ffffff');
  }
  return g;
}

function caveNear() {
  const r = seeded(32);
  const g = createGrid(LAYER_WIDTH, 70);
  for (let i = 0; i < 14; i++) {
    const x = r() * LAYER_WIDTH;
    const h = 14 + r() * 40;
    const w = 5 + r() * 6;
    polygon(g, [[x - w, 70], [x + w, 70], [x + 1, 70 - h], [x - 1, 70 - h]], '#4a4270');
    polygon(g, [[x - w, 70], [x - w + 2, 70], [x - 0.5, 70 - h + 2]], '#5d5588');
  }
  // Glowing mushrooms.
  for (let i = 0; i < 10; i++) {
    const x = r() * LAYER_WIDTH;
    rect(g, x, 64, 1, 6, '#d8d0f0');
    ellipse(g, x + 0.5, 63, 3, 2, '#6ee0c8');
  }
  return g;
}

// Stalactites hanging from the cave roof, drawn at the top of the picture.
function caveRoof() {
  const r = seeded(33);
  const g = createGrid(LAYER_WIDTH, 44);
  fillBelow(g, () => 0, '#1f1a30');
  const roof = ridge(r, 10, [[4, 4], [11, 2]]);
  for (let x = 0; x < LAYER_WIDTH; x++) for (let y = Math.round(roof(x)); y < 44; y++) set(g, x, y, null);
  for (let i = 0; i < 26; i++) {
    const x = r() * LAYER_WIDTH;
    const h = 8 + r() * 24;
    const top = roof(x) - 1;
    polygon(g, [[x - 4, top], [x + 4, top], [x, top + h]], '#1f1a30');
  }
  return g;
}

function beachFar() {
  const r = seeded(41);
  const g = createGrid(LAYER_WIDTH, 70);
  // An island far away, then the sea up to the beach.
  fillBelow(g, (x) => (x > 300 && x < 420 ? 26 - 10 * Math.sin(((x - 300) / 120) * Math.PI) : 70), '#7fb5a8');
  rect(g, 0, 30, LAYER_WIDTH, 40, '#4fb0e0');
  for (let i = 0; i < 60; i++) rect(g, r() * LAYER_WIDTH, 32 + r() * 36, 3 + r() * 5, 1, '#9fdcf6');
  rect(g, 0, 30, LAYER_WIDTH, 1, '#d6f2ff');
  return g;
}

function palm(g, x, base, height, lean) {
  for (let k = 0; k < height; k++) {
    const px = x + lean * (k / height) ** 2 * 10;
    rect(g, px - 2, base - k, 4, 1, k % 4 === 0 ? '#8a5a2b' : '#a8743c');
  }
  const top = [x + lean * 10, base - height];
  const leaves = [[-16, 6], [-10, -6], [0, -9], [10, -6], [16, 6], [-4, 9], [6, 9]];
  for (const [dx, dy] of leaves) {
    line(g, top[0], top[1], top[0] + dx, top[1] + dy, '#2f8a3c');
    line(g, top[0], top[1] + 1, top[0] + dx, top[1] + dy + 1, '#4fb548');
  }
  ellipse(g, top[0], top[1] + 2, 2, 2, '#6b4a24');
}

function beachNear() {
  const r = seeded(42);
  const g = createGrid(LAYER_WIDTH, 90);
  fillBelow(g, ridge(r, 74, [[3, 5], [7, 2]]), '#f0d49c', '#e2c084');
  for (let i = 0; i < 5; i++) palm(g, (i + 0.3 + r() * 0.4) * (LAYER_WIDTH / 5), 80, 44 + r() * 20, r() > 0.5 ? 1 : -1);
  return g;
}

function peaksFar() {
  const r = seeded(51);
  const g = createGrid(LAYER_WIDTH, 120);
  const peaks = [];
  for (let x = 0; x < LAYER_WIDTH; x += 50 + r() * 40) peaks.push([x, 20 + r() * 40]);
  for (const [x, top] of peaks) {
    for (const shift of [-LAYER_WIDTH, 0, LAYER_WIDTH]) {
      const px = x + shift;
      polygon(g, [[px - 70, 120], [px, top], [px + 70, 120]], '#8aa0c8');
      polygon(g, [[px, top], [px + 70, 120], [px + 40, 120]], '#7088b6');
      polygon(g, [[px - 14, top + 20], [px, top], [px + 14, top + 20], [px + 6, top + 16], [px, top + 22], [px - 6, top + 16]], '#ffffff');
    }
  }
  return g;
}

function peaksNear() {
  const r = seeded(52);
  const g = createGrid(LAYER_WIDTH, 60);
  for (let i = 0; i < 16; i++) {
    const x = r() * LAYER_WIDTH;
    const s = 10 + r() * 10;
    ellipse(g, x, 52, s * 1.6, s, '#e8eefb');
  }
  fillBelow(g, () => 50, '#e8eefb');
  for (let i = 0; i < 16; i++) {
    const x = r() * LAYER_WIDTH;
    const s = 8 + r() * 8;
    ellipse(g, x, 52, s * 1.6, s * 0.8, '#ffffff');
  }
  return g;
}

// --- Ground ------------------------------------------------------------------------------

// [top, top light, top dark, fill, fill dark, fill light]
const MATERIALS = {
  grass: ['#63c04a', '#8ee06a', '#3f8f33', '#9a6a3e', '#7a5030', '#b8865a'],
  moss: ['#3f9a4a', '#62bd5c', '#2a6e35', '#5d4030', '#46301f', '#7a573f'],
  stone: ['#8a84b0', '#b2acd6', '#5c5784', '#4b4568', '#3a3554', '#5d5780'],
  sand: ['#f4dca4', '#fff0c8', '#d8b878', '#e2bf80', '#c9a062', '#f0d49a'],
  rock: ['#ffffff', '#ffffff', '#c4d6ec', '#7d889c', '#5f6a7e', '#97a2b6'],
  cloud: ['#ffffff', '#ffffff', '#c6d8f0', '#eef3fd', '#d4e0f6', '#ffffff'],
};

export const CAP_HEIGHT = 6;

function capTile(material) {
  const [top, light, dark] = MATERIALS[material];
  const g = createGrid(16, CAP_HEIGHT);
  rect(g, 0, 0, 16, CAP_HEIGHT, top);
  rect(g, 0, 0, 16, 1, light);
  for (let x = 0; x < 16; x++) {
    const depth = 3 + ((x * 5) % 3);
    rect(g, x, depth, 1, CAP_HEIGHT - depth, dark);
  }
  if (material === 'grass' || material === 'moss') for (const x of [2, 7, 12]) set(g, x, 1, light);
  if (material === 'cloud') for (const x of [3, 11]) set(g, x, 2, '#e4ecfb');
  return g;
}

function fillTile(material) {
  const [, , , fill, dark, light] = MATERIALS[material];
  const g = createGrid(16, 16);
  rect(g, 0, 0, 16, 16, fill);
  const r = seeded(material.length * 97);
  for (let i = 0; i < 7; i++) {
    const x = Math.floor(r() * 15);
    const y = Math.floor(r() * 15);
    rect(g, x, y, 2, 1, dark);
    set(g, x, y - 1, light);
  }
  if (material === 'stone' || material === 'rock') {
    rect(g, 0, 7, 16, 1, dark);
    rect(g, 5, 0, 1, 7, dark);
    rect(g, 12, 8, 1, 8, dark);
  }
  return g;
}

// --- Little things on the ground ------------------------------------------------------------
// Only flowers, grass, stones and shells: nothing that could be taken for a trap.

function decorSprites(theme) {
  const sprites = [];
  const add = (g, ax) => sprites.push({ canvas: toCanvas(g), ax, ay: g.h });
  const flower = (petal) => {
    const g = createGrid(7, 9);
    rect(g, 3, 4, 1, 5, '#3f8f33');
    set(g, 2, 6, '#3f8f33');
    for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) set(g, 3 + dx, 2 + dy, petal);
    set(g, 3, 2, '#f7d84a');
    return g;
  };
  const tuft = (colour, dark) => {
    const g = createGrid(9, 6);
    for (const [x, h] of [[1, 3], [3, 5], [4, 6], [6, 4], [7, 2]]) rect(g, x, 6 - h, 1, h, x % 2 ? colour : dark);
    return g;
  };
  // Low and round, so nothing on the ground looks like a trap.
  const glow = (colour) => {
    const g = createGrid(7, 4);
    ellipse(g, 3.5, 4, 3, 2.4, colour);
    set(g, 2, 2, '#ffffff');
    return g;
  };
  const shell = () => {
    const g = createGrid(8, 6);
    ellipse(g, 4, 5, 3.5, 3.5, '#ffb8c8');
    for (const x of [2, 4, 6]) line(g, 4, 6, x, 2, '#e88aa0');
    rect(g, 0, 5, 8, 1, null);
    outline(g, '#a0566a');
    return g;
  };
  const star = () => {
    const g = createGrid(9, 5);
    polygon(g, [[0, 4], [4, 0], [8, 4], [4, 3]], '#ff8c5a');
    outline(g, '#a04a2a');
    return g;
  };
  const stone = (colour) => {
    const g = createGrid(8, 5);
    shaded(g, 4, 4, 3.5, 2.6, colour, '#5f6a7e');
    rect(g, 0, 4, 8, 1, null);
    outline(g, '#3a4a6a');
    return g;
  };
  if (theme === 'meadow') [flower('#ffffff'), flower('#ff8fb0'), flower('#9ab8ff'), tuft('#8ee06a', '#4fa83c'), tuft('#8ee06a', '#4fa83c')].forEach((g) => add(g, Math.floor(g.w / 2)));
  if (theme === 'forest') [tuft('#62bd5c', '#2a6e35'), flower('#fff3a0'), flower('#ffffff'), tuft('#62bd5c', '#2a6e35')].forEach((g) => add(g, Math.floor(g.w / 2)));
  if (theme === 'cave') [glow('#6ee0c8'), glow('#c78ef0'), stone('#8a84b0')].forEach((g) => add(g, Math.floor(g.w / 2)));
  if (theme === 'beach') [shell(), star(), tuft('#b8d86a', '#7a9a3a'), stone('#cfc4b0')].forEach((g) => add(g, Math.floor(g.w / 2)));
  if (theme === 'peaks') [stone('#a6b2c6'), flower('#ffffff'), tuft('#8fb8a0', '#5f8a74'), stone('#c4cfdf')].forEach((g) => add(g, Math.floor(g.w / 2)));
  return sprites;
}

// What a faller hangs from: a pine bough, the cave roof, a palm, an icy rock.
function holderSprite(kind) {
  if (kind === 'cone') {
    const g = createGrid(34, 14);
    for (let i = 0; i < 5; i++) ellipse(g, 5 + i * 6, 6 + (i % 2), 6, 4.5, i % 2 ? '#2f6b3a' : '#3c7f45');
    outline(g, '#1f3a24');
    return { canvas: toCanvas(g), ax: 17, ay: 8 };
  }
  if (kind === 'drip') {
    const g = createGrid(22, 8);
    ellipse(g, 11, 2, 11, 6, '#2c2645');
    return { canvas: toCanvas(g), ax: 11, ay: 6 };
  }
  if (kind === 'coconut') {
    const g = createGrid(40, 18);
    palmCrown(g, 20, 8);
    return { canvas: toCanvas(g), ax: 20, ay: 8 };
  }
  const g = createGrid(30, 12);
  shaded(g, 15, 5, 14, 5, '#9aa6b6', '#5f6b7e');
  ellipse(g, 15, 2, 12, 3, '#ffffff');
  outline(g, '#3a4a6a');
  return { canvas: toCanvas(g), ax: 15, ay: 9 };
}

function palmCrown(g, x, y) {
  for (const [dx, dy] of [[-18, 7], [-12, -5], [0, -7], [12, -5], [18, 7], [-7, 9], [7, 9]]) {
    line(g, x, y, x + dx, y + dy, '#2f8a3c');
    line(g, x, y + 1, x + dx, y + dy + 1, '#4fb548');
  }
}

// --- Themes ---------------------------------------------------------------------------------

const THEMES = {
  meadow: { sky: ['#7cc6f2', '#93d1f4', '#acdcf6', '#c6e8f7', '#dff2f6'], deep: '#4f9e3c', far: meadowFar, near: meadowNear, clouds: 5, ledge: 'meadow' },
  forest: { sky: ['#9fd8d0', '#b4e2d4', '#c9ebd8', '#def3dc'], deep: '#2c5a35', far: forestFar, near: forestNear, clouds: 2, ledge: 'forest', farLift: 10, nearLift: 0 },
  cave: { sky: ['#14101f', '#1b1529', '#221b34', '#2a2140'], deep: '#0e0b16', far: caveFar, near: caveNear, roof: caveRoof, clouds: 0, ledge: 'cave' },
  beach: { sky: ['#5fc0f5', '#7dcdf6', '#9cd9f7', '#bde5f7', '#dbf1f7'], deep: '#2f8fc4', far: beachFar, near: beachNear, clouds: 4, ledge: 'beach', water: true },
  peaks: { sky: ['#6e9fe0', '#86b0e6', '#a3c0ea', '#c4cfee', '#e6d6ec', '#f6dbe2'], deep: '#e8eefb', far: peaksFar, near: peaksNear, clouds: 6, ledge: 'peaks' },
};

const sceneryCache = new Map();

// The painted pieces of a theme, made once.
export function scenery(theme) {
  if (sceneryCache.has(theme)) return sceneryCache.get(theme);
  const def = THEMES[theme];
  const pieces = {
    ...def,
    farLayer: toCanvas(def.far()),
    nearLayer: toCanvas(def.near()),
    roofLayer: def.roof ? toCanvas(def.roof()) : null,
    caps: {},
    fills: {},
    decor: decorSprites(theme),
    holders: Object.fromEntries(['cone', 'drip', 'coconut', 'icicle'].map((k) => [k, holderSprite(k)])),
  };
  for (const material of Object.keys(MATERIALS)) {
    pieces.caps[material] = toCanvas(capTile(material));
    pieces.fills[material] = toCanvas(fillTile(material));
  }
  sceneryCache.set(theme, pieces);
  return pieces;
}

export const MATERIAL_EDGE = Object.fromEntries(Object.entries(MATERIALS).map(([k, v]) => [k, v[4]]));

// The palm trunk a coconut falls from, as a sprite reaching from the ground up.
export function palmTrunk(height) {
  const g = createGrid(12, height);
  for (let k = 0; k < height; k++) {
    const px = 6 + Math.sin(k / 14) * 2;
    rect(g, px - 2, height - 1 - k, 4, 1, k % 4 === 0 ? '#8a5a2b' : '#a8743c');
  }
  return { canvas: toCanvas(g), ax: 6, ay: height };
}

// A sky painted in bands with a dithered seam between them, like old consoles did.
export function paintSky(colours, width, height) {
  const g = createGrid(width, height);
  const band = height / colours.length;
  for (let y = 0; y < height; y++) {
    const i = Math.min(colours.length - 1, Math.floor(y / band));
    const next = colours[Math.min(colours.length - 1, i + 1)];
    const into = y - i * band;
    for (let x = 0; x < width; x++) {
      const dither = into > band - 4 && (x + y) % 2 === 0;
      set(g, x, y, dither ? next : colours[i]);
    }
  }
  return toCanvas(g);
}
