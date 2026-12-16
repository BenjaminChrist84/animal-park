// The 3D scene of the bear's Connect Four: an upright wooden board with a blue face on
// a forest meadow, the bear on its picnic blanket beside it, shiny discs that drop and
// bounce. It only draws and animates; the rules are in board.js and the flow in bearGame.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createGrownUpAnimal } from '../../world/models.js';
import { createMeadow } from './meadow.js';

const CELL = 1;
const HOLE_RADIUS = 0.39;
const DISC_RADIUS = 0.35;
const BOARD_DEPTH = 0.3;
const LEG_HEIGHT = 0.55;
const TOP_RESERVE_PX = 190;
const BOTTOM_RESERVE_PX = 16;
const COLORS = { child: 0xf0455a, bear: 0xffc22e };
const GRAVITY = 30;
const BEAR_SCALE = 1.7;
const BEAR_TURN = -0.4; // the bear's resting turn towards the board
const CONFETTI_COUNT = 150;
const CONFETTI_COLORS = [0xf0455a, 0xffc22e, 0x5bb3e8, 0x7bcf6a, 0xf28ad1, 0xffffff];

function canvasTexture(size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  draw(canvas.getContext('2d'), size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// A round token with a rounded edge and a raised ring on both faces, lying in the x/y plane.
function createDiscGeometry() {
  const body = new THREE.CylinderGeometry(DISC_RADIUS - 0.05, DISC_RADIUS - 0.05, 0.12, 32);
  body.rotateX(Math.PI / 2);
  const edge = new THREE.TorusGeometry(DISC_RADIUS - 0.06, 0.065, 10, 32);
  const front = new THREE.TorusGeometry(DISC_RADIUS * 0.62, 0.03, 8, 32);
  front.translate(0, 0, 0.065);
  const back = front.clone();
  back.translate(0, 0, -0.13);
  const geometry = mergeGeometries([body, edge, front, back]);
  for (const part of [body, edge, front, back]) part.dispose();
  return geometry;
}

export function createBearScene(canvas, { columns, rows }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;

  const owned = new Set();
  const own = (thing) => {
    owned.add(thing);
    return thing;
  };
  const standard = (color, extra = {}) => own(new THREE.MeshStandardMaterial({ color, flatShading: true, ...extra }));

  const scene = new THREE.Scene();
  // Warm, soft afternoon light: one sun casts the only shadows.
  scene.add(new THREE.HemisphereLight(0xfff6e2, 0x8cbf62, 1.6));
  const sun = new THREE.DirectionalLight(0xffe4bd, 2.1);
  sun.position.set(-5, 10, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0005;

  const width = columns * CELL;
  const height = rows * CELL;
  // Centre of the cell (column, row) on the board face; row 0 is the bottom.
  const cellX = (column) => (column - (columns - 1) / 2) * CELL;
  const cellY = (row) => LEG_HEIGHT + 0.15 + (row + 0.5) * CELL;
  const faceTop = LEG_HEIGHT + 0.3 + height;
  const topY = faceTop + 0.75; // where the next disc floats
  const bearX = width / 2 + 2;

  Object.assign(sun.shadow.camera, { left: -width / 2 - 3, right: bearX + 3, top: 8, bottom: -4 });
  sun.target.position.set(bearX / 2, 0, 0);
  scene.add(sun, sun.target);

  const meadow = createMeadow(scene, { boardWidth: width, bearX });

  // --- The board: a blue face with round holes in a wooden frame. ------------
  const faceHalf = width / 2 + 0.12;
  const shape = new THREE.Shape();
  shape.moveTo(-faceHalf, LEG_HEIGHT);
  shape.lineTo(faceHalf, LEG_HEIGHT);
  shape.lineTo(faceHalf, faceTop);
  shape.lineTo(-faceHalf, faceTop);
  shape.lineTo(-faceHalf, LEG_HEIGHT);
  for (let c = 0; c < columns; c++) {
    for (let r = 0; r < rows; r++) {
      const hole = new THREE.Path();
      hole.absarc(cellX(c), cellY(r), HOLE_RADIUS, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
  }
  const face = new THREE.Mesh(
    own(new THREE.ExtrudeGeometry(shape, { depth: BOARD_DEPTH, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 3, curveSegments: 20 })),
    standard(0x52aaff, { flatShading: false, roughness: 0.45, emissive: 0x0b2c5c, emissiveIntensity: 0.5 }),
  );
  face.position.z = -BOARD_DEPTH / 2;
  face.castShadow = true;
  face.receiveShadow = true;
  scene.add(face);
  // A darker back wall behind the holes keeps the board calm: no trees show through.
  const backWall = new THREE.Mesh(own(new THREE.PlaneGeometry(faceHalf * 2, faceTop - LEG_HEIGHT)), own(new THREE.MeshBasicMaterial({ color: 0x9fd0f5 })));
  backWall.position.set(0, (faceTop + LEG_HEIGHT) / 2, -BOARD_DEPTH / 2 - 0.01);
  scene.add(backWall);

  // Frame parts are merged into one mesh per wood colour.
  const woodLight = standard(0xd39a5c);
  const woodDark = standard(0xa86b3c);
  const frameParts = { light: [], dark: [] };
  const framePart = (kind, geometry, x, y, z) => {
    geometry.translate(x, y, z);
    frameParts[kind].push(geometry);
  };
  const postX = faceHalf + 0.2;
  const postHeight = faceTop + 0.25;
  for (const side of [-1, 1]) {
    framePart('light', new THREE.BoxGeometry(0.4, postHeight, 0.52), side * postX, postHeight / 2, 0);
    framePart('dark', new THREE.SphereGeometry(0.27, 12, 8), side * postX, postHeight + 0.12, 0);
    framePart('dark', new THREE.BoxGeometry(0.6, 0.28, 1.7), side * postX, 0.14, 0);
  }
  framePart('light', new THREE.BoxGeometry(faceHalf * 2 + 0.2, 0.32, 0.46), 0, LEG_HEIGHT - 0.1, 0);
  for (const [kind, mat] of [['light', woodLight], ['dark', woodDark]]) {
    const parts = frameParts[kind].map((g) => (g.index ? g.toNonIndexed() : g));
    const mesh = new THREE.Mesh(own(mergeGeometries(parts)), mat);
    for (const g of [...frameParts[kind], ...parts]) g.dispose();
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  // --- Discs ------------------------------------------------------------------
  const discGeometry = own(createDiscGeometry());
  const discMaterials = {
    child: standard(COLORS.child, { flatShading: false, roughness: 0.25, metalness: 0.05 }),
    bear: standard(COLORS.bear, { flatShading: false, roughness: 0.25, metalness: 0.05 }),
  };
  function createDisc(player) {
    const disc = new THREE.Mesh(discGeometry, discMaterials[player]);
    disc.castShadow = true;
    scene.add(disc);
    return disc;
  }
  const discs = [];
  const discsIn = (column) => discs.filter((d) => d.column === column).length;

  // --- Where the next disc goes: floating disc, column glow, landing ghost. ----
  const hoverDisc = createDisc('child');
  let hoverColumn = Math.floor(columns / 2);
  let hoverVisible = true;
  let hoverX = cellX(hoverColumn);

  const glowTexture = own(canvasTexture(64, (ctx, size) => {
    const gradient = ctx.createLinearGradient(0, 0, size, 0);
    gradient.addColorStop(0, 'rgba(255,255,255,0)');
    gradient.addColorStop(0.25, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.75, 'rgba(255,255,255,1)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }));
  const columnGlow = new THREE.Mesh(
    own(new THREE.PlaneGeometry(CELL * 1.05, height + 1.1)),
    own(new THREE.MeshBasicMaterial({ map: glowTexture, color: 0xfff6c8, transparent: true, opacity: 0.32, depthWrite: false })),
  );
  columnGlow.position.set(0, LEG_HEIGHT + 0.15 + (height + 1.1) / 2, BOARD_DEPTH / 2 + 0.07);
  scene.add(columnGlow);

  const ghost = new THREE.Mesh(
    discGeometry,
    own(new THREE.MeshBasicMaterial({ color: COLORS.child, transparent: true, opacity: 0.5, depthWrite: false })),
  );
  ghost.scale.setScalar(0.9);
  scene.add(ghost);

  // A small arrow under the floating disc points down into the column.
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(-0.16, 0);
  arrowShape.lineTo(0.16, 0);
  arrowShape.lineTo(0, -0.18);
  arrowShape.lineTo(-0.16, 0);
  const arrow = new THREE.Mesh(own(new THREE.ShapeGeometry(arrowShape)), own(new THREE.MeshBasicMaterial({ color: 0xffffff })));
  scene.add(arrow);

  // Invisible plane over the board and the space above it, for tapping a column.
  const pickPlane = new THREE.Mesh(own(new THREE.PlaneGeometry(width, height + 3)), own(new THREE.MeshBasicMaterial({ visible: false })));
  pickPlane.position.set(0, LEG_HEIGHT + (height + 3) / 2, BOARD_DEPTH / 2);
  scene.add(pickPlane);

  // --- The bear ---------------------------------------------------------------
  const bear = createGrownUpAnimal('bear');
  bear.object.scale.multiplyScalar(BEAR_SCALE);
  bear.object.position.set(bearX, 0, 0.6);
  bear.object.rotation.y = BEAR_TURN;
  scene.add(bear.object);
  let bearLookX = cellX(hoverColumn);
  let bearMood = 'idle'; // 'idle' | 'thinking' | 'cheer' | 'sport'
  let moodTime = 0;

  // The thought bubble: a little cloud with three dots that bounce in turn.
  const bubble = new THREE.Group();
  const bubbleMaterial = standard(0xffffff, { flatShading: false, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.9 });
  const puff = own(new THREE.SphereGeometry(1, 14, 10));
  for (const [x, y, s] of [[0, 0, 0.5], [-0.45, -0.05, 0.36], [0.45, -0.05, 0.38], [-0.2, 0.22, 0.36], [0.24, 0.22, 0.34]]) {
    const part = new THREE.Mesh(puff, bubbleMaterial);
    part.position.set(x, y, 0);
    part.scale.set(s, s * 0.8, s * 0.6);
    bubble.add(part);
  }
  for (const [x, y, s] of [[-0.55, -0.62, 0.13], [-0.75, -0.9, 0.08]]) {
    const part = new THREE.Mesh(puff, bubbleMaterial);
    part.position.set(x, y, 0);
    part.scale.setScalar(s);
    bubble.add(part);
  }
  const dotMaterial = standard(0x5b3a24, { flatShading: false });
  const dots = [-0.3, 0, 0.3].map((x) => {
    const dot = new THREE.Mesh(puff, dotMaterial);
    dot.scale.setScalar(0.085);
    dot.position.set(x, 0.02, 0.32);
    bubble.add(dot);
    return dot;
  });
  bubble.position.set(bearX - 0.5, 4.3, 0.9);
  bubble.scale.setScalar(0);
  scene.add(bubble);
  let bubbleSize = 0;

  // --- Effects: landing puff, winning line, confetti ---------------------------
  const puffs = [];
  const ringGeometry = own(new THREE.RingGeometry(0.34, 0.42, 28));

  const sparkleTexture = own(canvasTexture(64, (ctx, size) => {
    const c = size / 2;
    const glow = ctx.createRadialGradient(c, c, 0, c, c, c);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.25, 'rgba(255,245,200,0.8)');
    glow.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = 'white';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? c * 0.95 : c * 0.12;
      const a = (i / 8) * Math.PI * 2;
      ctx.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
    }
    ctx.fill();
  }));
  // A soft warm halo glows behind every disc of the winning line.
  const haloMaterial = own(new THREE.SpriteMaterial({
    map: own(canvasTexture(64, (ctx, size) => {
      const c = size / 2;
      const glow = ctx.createRadialGradient(c, c, c * 0.45, c, c, c);
      glow.addColorStop(0, 'rgba(255,250,210,1)');
      glow.addColorStop(1, 'rgba(255,230,140,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, size, size);
    })),
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  }));
  const halos = [];
  const sparkles = [0, 1, 2].map((i) => {
    const sprite = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: sparkleTexture, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })));
    sprite.visible = false;
    sprite.scale.setScalar(1.1 - i * 0.3);
    scene.add(sprite);
    return sprite;
  });
  const lineBar = new THREE.Mesh(
    own(new THREE.PlaneGeometry(1, 0.22)),
    own(new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })),
  );
  lineBar.visible = false;
  scene.add(lineBar);
  let winLine = null; // { from, to, discs }

  const confetti = new THREE.InstancedMesh(
    own(new THREE.PlaneGeometry(0.13, 0.22)),
    own(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })),
    CONFETTI_COUNT,
  );
  confetti.frustumCulled = false;
  confetti.visible = false;
  const confettiColor = new THREE.Color();
  const pieces = Array.from({ length: CONFETTI_COUNT }, (_, i) => {
    confetti.setColorAt(i, confettiColor.setHex(CONFETTI_COLORS[i % CONFETTI_COLORS.length]));
    return { position: new THREE.Vector3(), velocity: new THREE.Vector3(), rotation: new THREE.Euler(), spin: new THREE.Vector3() };
  });
  scene.add(confetti);
  let confettiTime = -1;
  const confettiMatrix = new THREE.Matrix4();
  const confettiQuaternion = new THREE.Quaternion();
  const confettiScale = new THREE.Vector3(1, 1, 1);

  function burstConfetti() {
    confettiTime = 0;
    confetti.visible = true;
    pieces.forEach((piece, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      piece.position.set(side * (faceHalf + 0.8), 0.6, 1.2);
      piece.velocity.set(-side * (1 + Math.random() * 4.5), 9 + Math.random() * 6, (Math.random() - 0.2) * 2.5);
      piece.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      piece.spin.set((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12);
    });
  }

  // --- Camera -------------------------------------------------------------------
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  const viewLeft = -faceHalf - 1;
  const viewRight = bearX + 1.5;
  function resize() {
    const { clientWidth: cw, clientHeight: ch } = canvas;
    if (!cw || !ch) return;
    renderer.setSize(cw, ch, false);
    const freeHeight = Math.max(100, ch - TOP_RESERVE_PX - BOTTOM_RESERVE_PX);
    camera.aspect = cw / freeHeight;
    const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
    const needHeight = topY + 0.9;
    const needWidth = (viewRight - viewLeft) / camera.aspect;
    const distance = Math.max(needHeight, needWidth) / 2 / Math.tan(halfFov) + 1.5;
    const centreX = (viewLeft + viewRight) / 2;
    const centreY = needHeight / 2;
    camera.position.set(centreX, centreY + 1.3, distance);
    camera.lookAt(centreX, centreY, 0);
    // The fog starts behind the board, however far away the camera has to be.
    scene.fog.near = distance + 6;
    scene.fog.far = distance + 34;
    camera.setViewOffset(cw, freeHeight, 0, -TOP_RESERVE_PX, cw, ch);
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  // --- Animation loop -------------------------------------------------------------
  const tweens = new Set();
  function tween(seconds, step) {
    return new Promise((resolve) => tweens.add({ seconds, elapsed: 0, step, resolve }));
  }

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
    meadow.update(dt, time);
    updateBear(dt, time);
    updateHover(dt, time);
    updateEffects(dt, time);
    renderer.render(scene, camera);
  });

  function updateBear(dt, time) {
    bear.update?.(dt);
    moodTime += dt;
    // The bear turns its head towards the column it watches.
    const target = BEAR_TURN - 0.07 * (bearX - bearLookX);
    const o = bear.object;
    o.rotation.y += (target - o.rotation.y) * Math.min(1, dt * 6);
    let y = 0;
    let sway = 0;
    let tilt = 0;
    if (bearMood === 'thinking') {
      sway = Math.sin(time * 3.2) * 0.09;
      tilt = 0.08;
    } else if (bearMood === 'cheer') {
      y = Math.abs(Math.sin(moodTime * 7)) * 0.45;
      sway = Math.sin(moodTime * 7) * 0.08;
    } else if (bearMood === 'sport') {
      // Little nods: "well played!"
      tilt = Math.max(0, Math.sin(moodTime * 6)) * 0.18;
    } else {
      y = Math.max(0, Math.sin(time * 1.6)) * 0.03; // calm breathing
    }
    o.position.y += (y - o.position.y) * Math.min(1, dt * 14);
    o.rotation.z += (sway - o.rotation.z) * Math.min(1, dt * 8);
    o.rotation.x += (tilt - o.rotation.x) * Math.min(1, dt * 8);

    const wanted = bearMood === 'thinking' ? 1 : 0;
    bubbleSize += (wanted - bubbleSize) * Math.min(1, dt * 10);
    bubble.visible = bubbleSize > 0.02;
    bubble.scale.setScalar(bubbleSize);
    bubble.position.y = 4.3 + Math.sin(time * 2) * 0.05;
    dots.forEach((dot, i) => {
      dot.position.y = 0.02 + Math.max(0, Math.sin(time * 7 - i * 0.9)) * 0.12;
    });
  }

  function updateHover(dt, time) {
    shake = Math.max(0, shake - dt);
    const wobble = shake > 0 ? Math.sin(shake * 60) * 0.12 : 0;
    hoverX += (cellX(hoverColumn) - hoverX) * Math.min(1, dt * 18);
    hoverDisc.visible = hoverVisible;
    hoverDisc.position.set(hoverX + wobble, topY + Math.sin(time * 3) * 0.08, 0);
    hoverDisc.rotation.y = Math.sin(time * 2) * 0.25;
    arrow.visible = hoverVisible;
    arrow.position.set(hoverX + wobble, faceTop + 0.22 - Math.abs(Math.sin(time * 4)) * 0.06, 0.3);
    columnGlow.visible = hoverVisible;
    columnGlow.position.x = hoverX;
    columnGlow.material.opacity = 0.26 + Math.sin(time * 4) * 0.06;
    const landing = discsIn(hoverColumn);
    ghost.visible = hoverVisible && landing < rows;
    ghost.position.set(cellX(hoverColumn), cellY(Math.min(landing, rows - 1)), 0);
    ghost.material.opacity = 0.5 + Math.sin(time * 5) * 0.2;
  }

  function updateEffects(dt, time) {
    for (const puffMesh of [...puffs]) {
      puffMesh.userData.age += dt;
      const p = puffMesh.userData.age / 0.35;
      puffMesh.scale.setScalar(1 + p * 0.8);
      puffMesh.material.opacity = 0.8 * (1 - p);
      if (p >= 1) {
        scene.remove(puffMesh);
        puffMesh.material.dispose();
        puffs.splice(puffs.indexOf(puffMesh), 1);
      }
    }

    if (winLine) {
      for (const disc of winLine.discs) {
        disc.material.emissiveIntensity = 0.25 + Math.sin(time * 6) * 0.15;
        disc.scale.setScalar(1 + Math.sin(time * 6) * 0.05);
      }
      for (const halo of halos) {
        halo.material.opacity = 0.7 + Math.sin(time * 6) * 0.25;
        halo.scale.setScalar(1.25 + Math.sin(time * 6) * 0.08);
      }
      lineBar.material.opacity = 0.55 + Math.sin(time * 6) * 0.2;
      sparkles.forEach((sprite, i) => {
        const p = (time * 0.8 + i * 0.12) % 1;
        sprite.position.lerpVectors(winLine.from, winLine.to, p);
        sprite.material.rotation = time * 3 + i;
        sprite.material.opacity = Math.sin(p * Math.PI);
      });
    }

    if (confettiTime >= 0) {
      confettiTime += dt;
      pieces.forEach((piece, i) => {
        piece.velocity.y -= 9 * dt;
        piece.velocity.multiplyScalar(1 - dt * 0.9);
        if (piece.velocity.y < -2.2) piece.velocity.y = -2.2; // flutter down slowly
        piece.position.addScaledVector(piece.velocity, dt);
        piece.position.x += Math.sin(time * 3 + i) * dt * 0.4;
        piece.rotation.x += piece.spin.x * dt;
        piece.rotation.y += piece.spin.y * dt;
        piece.rotation.z += piece.spin.z * dt;
        confettiMatrix.compose(piece.position, confettiQuaternion.setFromEuler(piece.rotation), confettiScale);
        confetti.setMatrixAt(i, confettiMatrix);
      });
      confetti.instanceMatrix.needsUpdate = true;
      if (confettiTime > 6) {
        confettiTime = -1;
        confetti.visible = false;
      }
    }
  }

  function landingPuff(x, y) {
    const puffMesh = new THREE.Mesh(ringGeometry, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false }));
    puffMesh.position.set(x, y, BOARD_DEPTH / 2 + 0.1);
    puffMesh.userData.age = 0;
    puffs.push(puffMesh);
    scene.add(puffMesh);
  }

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
      // The bear watches where the child is about to play.
      if (visible && bearMood === 'idle') bearLookX = cellX(hoverColumn);
    },

    // The floating disc shakes over a full column: it does not fit in there.
    shakeColumn(column) {
      hoverColumn = column;
      hoverVisible = true;
      shake = 0.4;
    },

    setBearThinking(thinking) {
      bearMood = thinking ? 'thinking' : 'idle';
      moodTime = 0;
      if (thinking) bearLookX = cellX(Math.floor(Math.random() * columns));
    },

    // Drops a disc into (column, row): it falls, lands with a little "clack" and bounces.
    drop(column, row, player) {
      bearLookX = cellX(column);
      const disc = createDisc(player);
      discs.push({ column, row, disc });
      const from = topY;
      const to = cellY(row);
      const fall = Math.sqrt((2 * (from - to)) / GRAVITY);
      disc.position.set(cellX(column), from, 0);
      return tween(fall, (p) => {
        disc.position.y = from + (to - from) * p * p;
      })
        .then(() => {
          landingPuff(cellX(column), to);
          return tween(0.2, (p) => {
            disc.position.y = to + Math.sin(p * Math.PI) * 0.18;
            const squash = Math.sin(Math.min(1, p * 2) * Math.PI) * 0.12;
            disc.scale.set(1 + squash, 1 - squash, 1);
          });
        })
        .then(() =>
          tween(0.12, (p) => {
            disc.position.y = to + Math.sin(p * Math.PI) * 0.05;
          }),
        )
        .then(() => {
          disc.scale.setScalar(1);
          disc.position.y = to;
        });
    },

    // Lets the discs of a winning line glow, with a sparkle running along it.
    showLine(cells) {
      const sorted = [...cells].sort(([c1, r1], [c2, r2]) => c1 - c2 || r1 - r2);
      const lineDiscs = sorted
        .map(([c, r]) => discs.find((d) => d.column === c && d.row === r)?.disc)
        .filter(Boolean);
      for (const disc of lineDiscs) {
        disc.material = own(disc.material.clone());
        disc.material.emissive = disc.material.color.clone();
        const halo = new THREE.Sprite(haloMaterial);
        halo.position.copy(disc.position);
        halo.position.z = -0.02;
        scene.add(halo);
        halos.push(halo);
      }
      const [first, last] = [sorted[0], sorted[sorted.length - 1]];
      const z = BOARD_DEPTH / 2 + 0.16;
      const from = new THREE.Vector3(cellX(first[0]), cellY(first[1]), z);
      const to = new THREE.Vector3(cellX(last[0]), cellY(last[1]), z);
      winLine = { from, to, discs: lineDiscs };
      lineBar.visible = true;
      lineBar.position.lerpVectors(from, to, 0.5);
      lineBar.scale.x = from.distanceTo(to) + 0.3;
      lineBar.rotation.z = Math.atan2(to.y - from.y, to.x - from.x);
      for (const sprite of sparkles) sprite.visible = true;
    },

    // How the bear takes the end of the game: 'win' (the child won), 'lose' or 'draw'.
    celebrate(outcome) {
      hoverVisible = false;
      moodTime = 0;
      if (outcome === 'lose') {
        bearMood = 'cheer';
        bear.play?.('dance');
      } else {
        bearMood = 'sport';
        bear.play?.('gesture-positive');
        if (outcome === 'win') burstConfetti();
      }
      if (winLine) bearLookX = (winLine.from.x + winLine.to.x) / 2;
    },

    dispose() {
      renderer.setAnimationLoop(null);
      timer.dispose();
      observer.disconnect();
      for (const t of tweens) t.resolve();
      tweens.clear();
      for (const puffMesh of puffs) puffMesh.material.dispose();
      meadow.dispose();
      for (const thing of owned) thing.dispose?.();
      confetti.dispose();
      // Shared glTF geometry and materials of the bear stay: the island still uses them.
      renderer.dispose();
    },
  };
}
