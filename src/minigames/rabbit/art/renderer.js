// Draws a rabbit run on a 2D canvas in a small fixed pixel resolution that the page
// scales up without smoothing (image-rendering: pixelated). Draws only; the run
// itself lives in ../run.js.
import { trapPosition } from '../traps.js';
import { platformTop } from '../physics.js';
import { sprites } from './sprites.js';
import { CAP_HEIGHT, LAYER_WIDTH, MATERIAL_EDGE, paintSky, palmTrunk, scenery } from './scenery.js';
import { seeded } from './pixels.js';

// How tall the picture is in game pixels, roughly: the scale is the whole number
// that comes closest. In portrait the width decides, so enough lies ahead.
const TARGET_HEIGHT = 190;
const TARGET_PORTRAIT_WIDTH = 250;
const RABBIT_SCREEN_X = 0.26;

const CONFETTI = ['#ff8c42', '#f7c531', '#4fc35c', '#4aa3df', '#e8577e', '#9b6ad6'];

export function createRenderer(canvas, course, { reducedMotion = false } = {}) {
  const ctx = canvas.getContext('2d');
  const art = sprites();
  const look = scenery(course.theme);
  const decor = placeDecor(course, look);
  const trunks = new Map();
  const fills = {};
  const caps = {};
  for (const material of Object.keys(look.fills)) {
    fills[material] = ctx.createPattern(look.fills[material], 'repeat');
    caps[material] = ctx.createPattern(look.caps[material], 'repeat-x');
  }
  let view = { w: 256, h: 192, scale: 4, ground: 150 };
  let sky = null;
  let camX = 0;
  let shake = 0;
  const particles = [];

  function resize(cssWidth, cssHeight) {
    const portrait = cssHeight > cssWidth;
    const scale = Math.max(1, portrait ? Math.round(cssWidth / TARGET_PORTRAIT_WIDTH) : Math.round(cssHeight / TARGET_HEIGHT));
    const w = Math.ceil(cssWidth / scale);
    const h = Math.ceil(cssHeight / scale);
    canvas.width = w;
    canvas.height = h;
    canvas.style.width = `${w * scale}px`;
    canvas.style.height = `${h * scale}px`;
    // Show some ground under the rabbit; in a tall picture a bit more.
    view = { w, h, scale, ground: h - Math.max(38, Math.round(h * 0.2)) };
    sky = paintSky(look.sky, w, h);
    ctx.imageSmoothingEnabled = false;
  }

  // A fixed small picture, e.g. a course's thumbnail on the map.
  function fixedSize(w, h) {
    canvas.width = w;
    canvas.height = h;
    view = { w, h, scale: 1, ground: h - 14 };
    sky = paintSky(look.sky, w, h);
  }

  const visible = (x0, x1) => x1 >= camX - 40 && x0 <= camX + view.w + 40;

  function draw(run, time, { rabbit = true } = {}) {
    const { w, h, ground } = view;
    const { body } = run;
    camX = Math.round(Math.min(Math.max(0, body.x - w * RABBIT_SCREEN_X), Math.max(0, course.endX - w)));
    let sx = 0;
    let sy = 0;
    if (shake > 0 && !reducedMotion) {
      sx = Math.round((Math.random() - 0.5) * 4);
      sy = Math.round((Math.random() - 0.5) * 3);
    }
    shake = Math.max(0, shake - 1 / 60);

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sky, 0, 0, w, h);
    drawClouds(time);
    drawLayer(look.farLayer, 0.15, ground - look.farLayer.height + 6 - (look.farLift ?? 0));
    drawLayer(look.nearLayer, 0.4, ground - look.nearLayer.height + 10 - (look.nearLift ?? 0));
    // What shows through the holes.
    ctx.fillStyle = look.deep;
    ctx.fillRect(0, ground + 10, w, h - ground - 10);
    if (look.water) drawWater(time);

    ctx.save();
    ctx.translate(-camX + sx, ground + sy);
    drawDecor();
    drawHolders();
    drawGround(h - ground);
    drawPlatforms(run.t);
    drawFlags(run, time);
    drawGoal();
    drawCarrots(run, time);
    drawTraps(run, time);
    if (rabbit) drawRabbit(run, time);
    drawParticles();
    ctx.restore();
    if (look.roofLayer) drawLayer(look.roofLayer, 0.6, 0);
  }

  function drawLayer(layer, factor, y) {
    const offset = -Math.round((camX * factor) % LAYER_WIDTH);
    for (let x = offset; x < view.w; x += LAYER_WIDTH) ctx.drawImage(layer, x, Math.round(y));
  }

  function drawClouds(time) {
    const count = look.clouds;
    for (let i = 0; i < count; i++) {
      const span = view.w + 80;
      const x = ((i * 131 + time * (3 + (i % 3)) - camX * 0.08) % span + span) % span - 40;
      const y = 14 + ((i * 37) % Math.max(20, view.ground * 0.35));
      ctx.drawImage(art.cloud.canvas, Math.round(x), Math.round(y));
    }
  }

  function drawWater(time) {
    const y = view.ground + 18;
    ctx.fillStyle = '#4fb0e0';
    ctx.fillRect(0, y, view.w, view.h - y);
    ctx.fillStyle = '#d6f2ff';
    const wave = Math.floor(time * 6) % 8;
    for (let x = -wave; x < view.w; x += 8) ctx.fillRect(x, y, 4, 1);
  }

  function drawDecor() {
    for (const d of decor) {
      if (!visible(d.x, d.x + 10)) continue;
      ctx.drawImage(d.sprite.canvas, d.x - d.sprite.ax, d.y - d.sprite.ay);
    }
  }

  function drawGround(depth) {
    const bottom = depth + 4;
    for (const s of course.segments) {
      if (!visible(s.x0, s.x1)) continue;
      const width = s.x1 - s.x0;
      ctx.fillStyle = fills[s.material];
      ctx.fillRect(s.x0, s.top + CAP_HEIGHT, width, bottom - s.top);
      const cap = caps[s.material];
      cap.setTransform?.(new DOMMatrix([1, 0, 0, 1, 0, s.top]));
      ctx.fillStyle = cap;
      ctx.fillRect(s.x0, s.top, width, CAP_HEIGHT);
      // Dark edges where the ground ends at a hole or a step.
      ctx.fillStyle = MATERIAL_EDGE[s.material];
      ctx.fillRect(s.x0, s.top + 1, 1, bottom - s.top);
      ctx.fillRect(s.x1 - 1, s.top + 1, 1, bottom - s.top);
      if (s.material !== 'cloud') {
        ctx.fillStyle = '#3a2430';
        ctx.fillRect(s.x0, s.top - 1, width, 1);
      } else {
        // Puffy tops.
        ctx.fillStyle = '#ffffff';
        for (let x = s.x0 + 2; x < s.x1 - 6; x += 10) ctx.fillRect(x, s.top - 2, 7, 2);
        ctx.fillStyle = '#c6d8f0';
        for (let x = s.x0 + 2; x < s.x1 - 6; x += 10) ctx.fillRect(x - 1, s.top - 1, 1, 1);
      }
    }
  }

  function drawPlatforms(t) {
    for (const p of course.platforms) {
      if (!visible(p.x0, p.x1)) continue;
      const top = Math.round(platformTop(p, t));
      if (p.kind === 'cloud') {
        const cloud = art.cloud;
        ctx.drawImage(cloud.canvas, Math.round((p.x0 + p.x1) / 2 - cloud.ax), top - cloud.ay);
        continue;
      }
      const ledge = art.ledges[look.ledge];
      for (let x = p.x0; x < p.x1; x += 16) ctx.drawImage(ledge.canvas, 0, 0, Math.min(16, p.x1 - x), 8, x, top, Math.min(16, p.x1 - x), 8);
    }
  }

  function drawHolders() {
    for (const trap of course.traps) {
      if (trap.type !== 'faller' || !visible(trap.x - 30, trap.x + 30)) continue;
      const y = trap.top - trap.hang - 10;
      if (trap.kind === 'coconut') {
        let trunk = trunks.get(trap.hang);
        if (!trunk) trunks.set(trap.hang, (trunk = palmTrunk(trap.hang + 8)));
        ctx.drawImage(trunk.canvas, trap.x + 6 - trunk.ax, trap.top - trunk.ay);
      }
      const holder = look.holders[trap.kind];
      if (holder) ctx.drawImage(holder.canvas, Math.round(trap.x - holder.ax), Math.round(y - holder.ay + 6));
    }
  }

  function drawFlags(run, time) {
    course.checkpoints.forEach((flag, i) => {
      if (!visible(flag.x - 10, flag.x + 20)) return;
      const up = i <= run.checkpoint;
      const s = up ? art.flag.up[Math.floor(time * 4) % 2] : art.flag.idle;
      ctx.drawImage(s.canvas, flag.x - s.ax, flag.y - s.ay);
    });
  }

  function drawGoal() {
    if (!visible(course.goalX - 30, course.goalX + 60)) return;
    const s = art.goal;
    const top = groundUnder(course.goalX + 8);
    ctx.drawImage(s.canvas, course.goalX + 8 - s.ax, top - s.ay + 2);
  }

  function drawCarrots(run, time) {
    course.carrots.forEach((carrot, i) => {
      if (run.carrots[i] || !visible(carrot.x - 8, carrot.x + 8)) return;
      const bob = reducedMotion ? 0 : Math.round(Math.sin(time * 3 + i) * 1);
      ctx.drawImage(art.carrot.canvas, carrot.x - art.carrot.ax, carrot.y - art.carrot.ay + bob);
    });
  }

  function drawTraps(run, time) {
    course.traps.forEach((trap, i) => {
      if (!visible(trap.x - 40, trap.x + 40)) return;
      const state = run.traps[i];
      const { x, y, facing } = trapPosition(trap, state, run.t);
      const frames = art.traps[trap.kind];
      const frame = frames[trap.type === 'static' ? 0 : Math.floor(time * (trap.type === 'flyer' ? 8 : 5)) % 2];
      const s = facing > 0 ? frame.right : frame.left;
      const wobble = state?.phase === 'shake' ? Math.round(Math.sin(time * 60)) : 0;
      ctx.drawImage(s.canvas, Math.round(x - s.ax + wobble), Math.round(y - s.ay));
    });
  }

  function rabbitFrame(run, time) {
    const { body, phase } = run;
    const r = art.rabbit;
    if (phase === 'ready') return Math.floor(time * 1.2) % 5 === 4 ? r.blink : r.idle;
    if (phase === 'hurt') return r.hurt;
    if (phase === 'falling') return r.fall;
    if (phase === 'respawn') return r.idle;
    if (phase === 'timeUp') return r.sad;
    if (phase === 'goal') return run.phaseTime < 0.7 ? r.run1 : Math.floor(run.phaseTime * 4) % 2 ? r.cheer1 : r.cheer0;
    if (!body.onGround) return body.vy < 40 ? r.jump : r.fall;
    if (body.blocked) return r.idle;
    return r[`run${Math.floor(body.x / 9) % 4}`];
  }

  function drawRabbit(run, time) {
    if (run.phase === 'respawn' && Math.floor(run.phaseTime * 10) % 2 === 1) return;
    const s = rabbitFrame(run, time);
    ctx.drawImage(s.canvas, Math.round(run.body.x - s.ax), Math.round(run.body.y - s.ay + 2));
  }

  function groundUnder(x) {
    const s = course.segments.find((seg) => seg.x0 <= x && x < seg.x1);
    return s ? s.top : 0;
  }

  // --- Particles: dust, sparkles, stars and confetti ---------------------------------------

  function burst(x, y, colours, count, { spread = 60, up = 60, life = 0.6, size = 1 } = {}) {
    const n = reducedMotion ? Math.ceil(count / 4) : count;
    for (let i = 0; i < n; i++) {
      particles.push({
        x, y,
        vx: (Math.random() - 0.5) * spread,
        vy: -Math.random() * up,
        life: life * (0.6 + Math.random() * 0.4),
        colour: colours[i % colours.length],
        size,
      });
    }
  }

  function drawParticles() {
    const dt = 1 / 60;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += 160 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.fillStyle = p.colour;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
  }

  // Pictures for what happened in the run.
  function react(events, run) {
    const { body } = run;
    for (const event of events) {
      if (event === 'land' || event === 'jump') burst(body.x, body.y - 1, ['#ffffff', '#e8dcc8'], 5, { spread: 50, up: 20, life: 0.35 });
      if (event === 'carrot') burst(body.x + 4, body.y - 12, ['#ffe36e', '#ffffff', '#ff8c42'], 10, { spread: 70, up: 70, life: 0.5 });
      if (event === 'checkpoint') burst(body.x, body.y - 26, ['#4fc35c', '#ffe36e', '#ffffff'], 14, { spread: 80, up: 80 });
      if (event === 'ouch' || event === 'fall') {
        shake = 0.25;
        burst(body.x, body.y - 16, ['#ffe36e', '#ffffff'], 8, { spread: 60, up: 60, size: 2 });
      }
      if (event === 'goal') burst(course.goalX + 8, groundUnder(course.goalX + 8) - 44, CONFETTI, 50, { spread: 160, up: 140, life: 1.6, size: 2 });
    }
  }

  return { resize, fixedSize, draw, react, get view() { return view; } };
}

// Flowers, stones and shells along the ground, the same every time.
function placeDecor(course, look) {
  const random = seeded(course.number * 1013);
  const result = [];
  if (look.decor.length === 0) return result;
  for (const s of course.segments) {
    if (s.material === 'cloud') continue;
    for (let x = s.x0 + 6; x < s.x1 - 6; x += 18 + Math.floor(random() * 30)) {
      result.push({ x, y: s.top, sprite: look.decor[Math.floor(random() * look.decor.length)] });
    }
  }
  return result;
}
