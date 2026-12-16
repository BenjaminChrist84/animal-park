// The five courses of the rabbit's jump-and-run (see "Course" in GLOSSARY.md). Their
// layout is fixed; holes and traps carry the first difficulty step they appear at,
// so the step only adds or removes them (a missing hole is plain ground).
//
// A layout is a line of tokens, read from left to right (a tile is 16 pixels, a
// height unit 8 pixels):
//   r6       run 6 tiles of flat ground
//   u2 / d2  the ground goes up / down by 2 height units (16 px)
//   h3@4     a hole 3 tiles wide, from step 4 on
//   w6@3     a hole 6 tiles wide with a wobbly cloud in its middle, from step 3 on
//   hog@2    a trap (see traps.js) on its own flat ground, from step 2 on;
//            with a leading + it takes no ground and hangs over what follows
//   c4 / c4^5   4 carrots in a row, just above the ground / 5 height units higher
//   a5^4     5 carrots in an arc, 4 height units high at the top;
//   a3/8^4   3 carrots spread in an arc over 8 tiles
//   p5^5     a platform 5 tiles wide, 5 height units above the ground
//   m:cloud  the ground from here on looks like cloud (only its look)
//   |        a checkpoint flag
//   G        the goal; a little more ground follows for the cheering
// Carrots and platforms start where they stand and take no ground.
import { TILE } from './physics.js';
import { TRAP_KINDS } from './traps.js';

const UNIT = 8;
const CARROT_LIFT = 11; // carrot middles float this far above the ground
const CLOUD_WIDTH = 2; // tiles
const RUN_OUT_TILES = 16; // ground after the goal

export const COURSES = [
  {
    number: 1,
    theme: 'meadow',
    material: 'grass',
    layout: `
      r14 c3 r8 hog@1 r6 a3^3 r1 h2@1 r1 r8 r4 u2 r12 p4^5 c3^6 r10 | r8 d2 r8 puddle@2 r10 |
      r8 c3 r8 h2@3 r8 hog@2 r6 a3^4 r1 h2@1 r1 r8 u2 r6 u2 r10 | r8 r4 d4 r8 puddle@4 r6 h2@6 r8 |
      r8 a3^3 r1 h2@2 r1 r6 hog@3 r8 c3 r6 puddle@1 r8 | r8 u3 r10 a3^4 r1 h3@5 r1 r6 d3 r8 hog@6 r8 |
      r8 r6 p6^5 c3^6 r10 h2@4 r8 puddle@5 r6 | r8 a3^5 r1 h3@7 r1 r8 hog@4 r6 u2 r8 c3 r6 d2 r8 |
      r8 puddle@7 r8 a3^4 r1 h2@2 r1 r6 hog@8 r6 | r8 r8 h3@8 r8 puddle@3 r8 c3 r10 G
    `,
  },
  {
    number: 2,
    theme: 'forest',
    material: 'moss',
    layout: `
      r14 c3 r6 cone@1 r6 a3^4 r1 h2@1 r1 r8 thorns@2 r6 | r8 u2 r8 p5^5 c3^6 r10 d2 r6 hog@3 r8 |
      r8 r6 h2@2 r8 cone@2 r6 u3 r8 a3^5 r1 h2@4 r1 r6 | r8 d3 r6 thorns@1 r8 c3 r6 hog@5 r8 |
      r8 a3^4 r1 h2@1 r1 r6 cone@4 r6 p4^4 c3^5 r6 h2@6 r6 | r8 thorns@3 r8 u2 r6 u2 r8 r6 d4 r8 |
      r8 hog@2 r6 a3^5 r1 h3@3 r1 r8 cone@6 r6 c3 r6 | r8 thorns@7 r8 h2@5 r8 p6^5 c3^6 r12 |
      r8 cone@3 r6 a3^4 r1 h3@7 r1 r6 hog@8 r8 | r8 thorns@5 r6 h2@8 r8 r6 cone@8 r10 G
    `,
  },
  {
    number: 3,
    theme: 'cave',
    material: 'stone',
    layout: `
      r14 c3 r6 beetle@1 r6 a3^3 r1 h2@1 r1 r8 +bat@2 r6 r8 | r8 drip@3 r8 u2 r8 c3 r6 d2 r8 |
      r8 a3^3 r1 h2@2 r1 r6 beetle@2 r8 +bat@1 r1 h2@3 r5 | r8 drip@1 r8 p5^4 c3^5 r10 h3@4 r8 r8 |
      r8 beetle@4 r6 a3^4 r1 h2@1 r1 r6 +bat@5 c3 r6 r6 | r8 u3 r8 drip@5 r6 d3 r8 h2@6 r6 r8 |
      r8 +bat@3 r1 h2@5 r5 beetle@6 r6 a3^5 r1 h2@2 r1 r8 | r8 drip@7 r6 p6^5 c3^6 r12 h2@7 r8 |
      r8 beetle@3 r6 +bat@7 c3 r6 r6 a3^4 r1 h3@8 r1 r6 | r8 drip@4 r8 u2 r8 r6 d2 r6 beetle@8 r8 |
      r8 a3^3 r1 h2@3 r1 r6 +bat@8 r1 h2@6 r5 drip@8 r8 c3 r10 G
    `,
  },
  {
    number: 4,
    theme: 'beach',
    material: 'sand',
    layout: `
      r14 c3 r6 crab@1 r6 a3^4 r1 h2@1 r1 r8 urchin@2 r6 | r8 coconut@3 r8 r6 u2 r10 d2 r8 |
      r8 a3^4 r1 h2@2 r1 r6 crab@2 r8 p5^5 c3^6 r10 | r8 urchin@1 r6 h2@4 r8 coconut@2 r6 c3 r8 |
      r8 crab@4 r6 a3^5 r1 h2@1 r1 r8 urchin@5 r6 | r8 u3 r8 r6 d3 r6 coconut@5 r8 h2@6 r8 |
      r8 a3^4 r1 h3@3 r1 r6 crab@6 r6 p4^4 c3^5 r8 | r8 urchin@3 r8 h2@5 r6 coconut@7 r8 c3 r8 |
      r8 crab@3 r6 a3^5 r1 h3@7 r1 r6 urchin@7 r8 | r8 coconut@4 r6 u2 r6 u2 r8 r6 d4 r8 |
      r8 a3^4 r1 h3@4 r1 r6 crab@8 r6 urchin@8 r8 | r8 h2@8 r6 coconut@6 r8 c3 r10 G
    `,
  },
  {
    number: 5,
    theme: 'peaks',
    material: 'rock',
    layout: `
      r14 c3 r6 snowball@1 r6 a3^4 r1 h2@1 r1 r8 icicle@2 r6 | r8 u2 r8 +bird@3 r6 r6 d2 r8 |
      r8 m:cloud a3/8^4 w6@1 r8 +bird@2 c3 r6 r6 | r8 a3/8^4 w6@3 r8 r6 a3/8^4 w6@5 r10 |
      r8 m:rock snowball@2 r6 u3 r8 icicle@4 r6 | r8 a3^5 r1 h2@2 r1 r6 d3 r6 snowball@5 r8 c3 r8 |
      r8 icicle@1 r6 +bird@4 r1 h2@6 r5 a3^4 r1 h3@3 r1 r8 | r8 p5^5 c3^6 r10 snowball@6 r8 r8 |
      r8 m:cloud a3/8^4 w6@2 r8 c3 r6 a3/8^4 w6@4 r8 | r8 +bird@6 r6 r6 a3/8^4 w6@7 r10 |
      r8 m:rock icicle@5 r6 snowball@3 r6 a3^4 r1 h3@8 r1 r8 | r8 icicle@7 r6 u2 r8 c3 r6 d2 r6 snowball@8 r8 |
      r8 +bird@8 r6 r6 a3^5 r1 h3@4 r1 r8 icicle@8 r8 c3 r10 G
    `,
  },
];

export const COURSE_COUNT = COURSES.length;

// Small deterministic numbers, so walkers and flyers of a course do not move in step.
const phaseOf = (i) => ((i * 0.6180339887) % 1);

// Builds the playable course `number` (1..5) for a difficulty step: ground segments,
// platforms, traps, carrots, checkpoints and the goal, all in pixels.
export function buildCourse(number, step) {
  const def = COURSES[number - 1];
  if (!def) throw new Error(`Unknown course: ${number}`);
  const segments = [];
  const platforms = [];
  const traps = [];
  const carrots = [];
  const checkpoints = [];
  const pending = []; // carrots and platforms placed relative to the ground under them
  let x = 0;
  let top = 0;
  let material = def.material;
  let goalX = null;

  const ground = (tiles) => {
    const x1 = x + tiles * TILE;
    const last = segments[segments.length - 1];
    if (last && last.x1 === x && last.top === top && last.material === material) last.x1 = x1;
    else segments.push({ x0: x, x1, top, material });
    x = x1;
  };
  const gap = (tiles) => {
    x += tiles * TILE;
  };

  for (const token of def.layout.trim().split(/\s+/)) {
    let match;
    if ((match = /^r(\d+)$/.exec(token))) ground(Number(match[1]));
    else if ((match = /^([ud])(\d+)$/.exec(token))) top += (match[1] === 'u' ? -1 : 1) * Number(match[2]) * UNIT;
    else if ((match = /^([hw])(\d+)@(\d+)$/.exec(token))) {
      const [, kind, width, from] = match;
      const tiles = Number(width);
      if (step < Number(from)) ground(tiles);
      else if (kind === 'h') gap(tiles);
      else {
        const middle = x + (tiles * TILE) / 2;
        platforms.push({ x0: middle - (CLOUD_WIDTH * TILE) / 2, x1: middle + (CLOUD_WIDTH * TILE) / 2, top, kind: 'cloud', bob: { amp: 4, period: 2.6, phase: phaseOf(platforms.length) * 6 } });
        gap(tiles);
      }
    } else if ((match = /^c(\d+)(?:\^(\d+))?$/.exec(token))) {
      const count = Number(match[1]);
      const lift = Number(match[2] ?? 0) * UNIT;
      for (let i = 0; i < count; i++) pending.push({ kind: 'carrot', x: x + (i + 0.5) * TILE, lift });
    } else if ((match = /^a(\d+)(?:\/(\d+))?\^(\d+)$/.exec(token))) {
      const count = Number(match[1]);
      const span = Number(match[2] ?? count) * TILE;
      const peak = Number(match[3]) * UNIT;
      for (let i = 0; i < count; i++) {
        const u = (i + 0.5) / count;
        pending.push({ kind: 'carrot', x: x + u * span, lift: Math.round(peak * Math.sin(Math.PI * u)), from: x });
      }
    } else if ((match = /^p(\d+)\^(\d+)$/.exec(token))) {
      platforms.push({ x0: x, x1: x + Number(match[1]) * TILE, top: top - Number(match[2]) * UNIT, kind: 'ledge', bob: null });
    } else if ((match = /^m:(\w+)$/.exec(token))) material = match[1];
    else if (token === '|') checkpoints.push({ x: x + TILE / 2, y: top });
    else if (token === 'G') {
      goalX = x + TILE;
      ground(RUN_OUT_TILES);
    } else if ((match = /^(\+?)([a-z]+)@(\d+)$/.exec(token)) && TRAP_KINDS[match[2]]) {
      const [, hover, kind, from] = match;
      const spec = TRAP_KINDS[kind];
      const center = x + (spec.tiles * TILE) / 2;
      if (step >= Number(from)) traps.push({ kind, ...spec, x: center, top, phase: phaseOf(traps.length + 1) });
      if (!hover) ground(spec.tiles);
    } else throw new Error(`Course ${number}: unknown token "${token}"`);
  }
  if (goalX === null) throw new Error(`Course ${number} has no goal`);

  // Carrots float above the ground where they are, or above the start of their arc
  // (so an arc over a hole keeps its height).
  for (const item of pending) {
    const base = groundTop(segments, item.from ?? item.x) ?? groundTop(segments, item.x) ?? 0;
    carrots.push({ x: item.x, y: base - CARROT_LIFT - item.lift });
  }

  return {
    number,
    theme: def.theme,
    segments,
    platforms,
    traps,
    carrots,
    checkpoints,
    start: { x: 3 * TILE, y: segments[0].top },
    goalX,
    endX: x,
  };
}

function groundTop(segments, x) {
  const segment = segments.find((s) => s.x0 <= x && x < s.x1);
  return segment ? segment.top : null;
}
