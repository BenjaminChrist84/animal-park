// The 3D scene of the bear's Connect Four: an upright wooden board on a meadow, the
// bear behind it, discs that drop and bounce. It only draws and animates; the rules
// are in board.js and the flow in bearGame.js.
import * as THREE from 'three';
import { createGrownUpAnimal } from '../../world/models.js';

const CELL = 1;
const HOLE_RADIUS = 0.36;
const DISC_RADIUS = 0.34;
const BOARD_DEPTH = 0.3;
const TOP_RESERVE_PX = 150;
const BOTTOM_RESERVE_PX = 24;
const COLORS = { child: 0xe63946, bear: 0xffc93c };

function material(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, flatShading: true, ...extra });
}

export function createBearScene(canvas, { columns, rows }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbfe6ff);
  scene.fog = new THREE.Fog(0xbfe6ff, 18, 40);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x7fb069, 1.7));
  const sun = new THREE.DirectionalLight(0xfff1d6, 1.9);
  sun.position.set(-5, 10, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
  scene.add(sun);

  const width = columns * CELL;
  const height = rows * CELL;
  const legHeight = 0.5;
  // Centre of the cell (column, row) on the board face; row 0 is the bottom.
  const cellX = (column) => (column - (columns - 1) / 2) * CELL;
  const cellY = (row) => legHeight + 0.15 + (row + 0.5) * CELL;
  const topY = cellY(rows - 1) + CELL * 1.1;

  const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 32), material(0x8cc66d, { flatShading: false }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // The board: a wooden plate with round holes, on two feet.
  const shape = new THREE.Shape();
  const w = width / 2 + 0.25;
  shape.moveTo(-w, legHeight);
  shape.lineTo(w, legHeight);
  shape.lineTo(w, legHeight + 0.3 + height);
  shape.lineTo(-w, legHeight + 0.3 + height);
  shape.lineTo(-w, legHeight);
  for (let c = 0; c < columns; c++) {
    for (let r = 0; r < rows; r++) {
      const hole = new THREE.Path();
      hole.absarc(cellX(c), cellY(r), HOLE_RADIUS, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
  }
  const boardMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: BOARD_DEPTH, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 18 }),
    material(0x3f7fd9, { flatShading: false, roughness: 0.6 }),
  );
  boardMesh.position.z = -BOARD_DEPTH / 2;
  boardMesh.castShadow = true;
  scene.add(boardMesh);
  for (const side of [-1, 1]) {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.35, legHeight + 0.3, 1.4), material(0xa86b3c));
    foot.position.set(side * (w - 0.1), (legHeight + 0.3) / 2, 0);
    foot.castShadow = true;
    scene.add(foot);
  }

  // The bear stands beside the board, turned a little towards it.
  const bear = createGrownUpAnimal('bear');
  bear.object.scale.multiplyScalar(1.7);
  bear.object.position.set(width / 2 + 1.9, 0, 0.3);
  bear.object.rotation.y = -0.45;
  scene.add(bear.object);

  // A few flowers on the meadow.
  const flowerColors = [0xff6f91, 0xffc93c, 0xffffff, 0xb57edc];
  for (let i = 0; i < 14; i++) {
    const flower = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), material(flowerColors[i % flowerColors.length]));
    const angle = (i / 14) * Math.PI * 2;
    const radius = width / 2 + 2 + (i % 3);
    flower.position.set(Math.cos(angle) * radius, 0.12, Math.sin(angle) * radius * 0.6 + 1);
    scene.add(flower);
  }

  // A glowing strip shows the chosen column; the child's next disc floats above it.
  const columnGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(CELL * 0.9, height + 0.2),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, depthWrite: false }),
  );
  columnGlow.position.set(0, legHeight + 0.15 + height / 2, BOARD_DEPTH / 2 + 0.06);
  scene.add(columnGlow);

  const discGeometry = new THREE.CylinderGeometry(DISC_RADIUS, DISC_RADIUS, 0.16, 28);
  discGeometry.rotateX(Math.PI / 2);
  function createDisc(player) {
    const disc = new THREE.Mesh(discGeometry, material(COLORS[player], { flatShading: false, roughness: 0.35 }));
    disc.castShadow = true;
    scene.add(disc);
    return disc;
  }
  const hoverDisc = createDisc('child');
  let hoverColumn = Math.floor(columns / 2);
  let hoverVisible = true;

  // Invisible plane over the board and the space above it, for tapping a column.
  const pickPlane = new THREE.Mesh(new THREE.PlaneGeometry(width, height + 3), new THREE.MeshBasicMaterial({ visible: false }));
  pickPlane.position.set(0, legHeight + (height + 3) / 2, BOARD_DEPTH / 2);
  scene.add(pickPlane);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  function resize() {
    const { clientWidth: cw, clientHeight: ch } = canvas;
    if (!cw || !ch) return;
    renderer.setSize(cw, ch, false);
    const freeHeight = Math.max(100, ch - TOP_RESERVE_PX - BOTTOM_RESERVE_PX);
    camera.aspect = cw / freeHeight;
    const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
    const needHeight = topY + 0.8;
    const needWidth = (width + 6.3) / camera.aspect;
    const distance = Math.max(needHeight, needWidth) / 2 / Math.tan(halfFov) + 1.5;
    const centreY = needHeight / 2;
    // Centred between the board and the bear beside it.
    camera.position.set(1.1, centreY + 1.2, distance);
    camera.lookAt(1.1, centreY, 0);
    camera.setViewOffset(cw, freeHeight, 0, -TOP_RESERVE_PX, cw, ch);
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  const tweens = new Set();
  function tween(seconds, step) {
    return new Promise((resolve) => tweens.add({ seconds, elapsed: 0, step, resolve }));
  }

  const discs = [];
  let glowing = [];
  let bearThinking = false;
  let shake = 0; // seconds left of the "column full" shake
  const timer = new THREE.Timer();
  timer.connect(document);
  renderer.setAnimationLoop((timestamp) => {
    timer.update(timestamp);
    const dt = Math.min(timer.getDelta(), 0.1);
    const time = timer.getElapsed();
    for (const t of [...tweens]) {
      t.elapsed += dt;
      const p = Math.min(1, t.elapsed / t.seconds);
      t.step(p);
      if (p === 1) {
        tweens.delete(t);
        t.resolve();
      }
    }
    bear.update?.(dt);
    // The bear sways while it thinks.
    bear.object.rotation.z = bearThinking ? Math.sin(time * 4) * 0.08 : 0;
    hoverDisc.visible = hoverVisible;
    shake = Math.max(0, shake - dt);
    const wobble = shake > 0 ? Math.sin(shake * 60) * 0.12 : 0;
    hoverDisc.position.set(cellX(hoverColumn) + wobble, topY + Math.sin(time * 3) * 0.08, 0);
    columnGlow.visible = hoverVisible;
    columnGlow.position.x = cellX(hoverColumn);
    for (const disc of glowing) disc.material.emissiveIntensity = 0.4 + Math.sin(time * 6) * 0.3;
    renderer.render(scene, camera);
  });

  const raycaster = new THREE.Raycaster();

  return {
    // Screen position (-1..1) to a column, or null if it is beside the board.
    pick(ndc) {
      raycaster.setFromCamera(ndc, camera);
      const hit = raycaster.intersectObject(pickPlane)[0];
      if (!hit) return null;
      const column = Math.round(hit.point.x / CELL + (columns - 1) / 2);
      return column >= 0 && column < columns ? column : null;
    },

    showHover(column, visible = true) {
      if (column !== null && column !== undefined) hoverColumn = column;
      hoverVisible = visible;
    },

    // The floating disc shakes over a full column: it does not fit in there.
    shakeColumn(column) {
      hoverColumn = column;
      hoverVisible = true;
      shake = 0.4;
    },

    setBearThinking(thinking) {
      bearThinking = thinking;
    },

    // Drops a disc into (column, row): it falls, then bounces once.
    drop(column, row, player) {
      const disc = createDisc(player);
      discs.push({ column, row, disc });
      const from = topY;
      const to = cellY(row);
      const fall = Math.sqrt((from - to) / 12) + 0.08;
      disc.position.set(cellX(column), from, 0);
      return tween(fall, (p) => {
        disc.position.y = from + (to - from) * p * p;
      }).then(() =>
        tween(0.18, (p) => {
          disc.position.y = to + Math.sin(p * Math.PI) * 0.12;
        }),
      );
    },

    // Lets the discs of a winning line glow.
    showLine(cells) {
      glowing = cells
        .map(([c, r]) => discs.find((d) => d.column === c && d.row === r)?.disc)
        .filter(Boolean);
      for (const disc of glowing) disc.material.emissive = new THREE.Color(0xffffff);
    },

    dispose() {
      renderer.setAnimationLoop(null);
      timer.dispose();
      observer.disconnect();
      for (const t of tweens) t.resolve();
      tweens.clear();
      scene.traverse((object) => {
        // Shared glTF geometry and materials of the bear stay: the island still uses them.
        if (object.isSkinnedMesh || bear.object.getObjectById(object.id)) return;
        object.geometry?.dispose();
        if (object.material) [].concat(object.material).forEach((m) => m.dispose());
      });
      renderer.dispose();
    },
  };
}
