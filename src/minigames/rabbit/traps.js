// The traps of the rabbit's courses (see "Course" in GLOSSARY.md). Touching one sends
// the rabbit back to the last checkpoint. Four ways to move:
//   static  sits on the ground (puddle, thorn bush, sea urchin)
//   walker  walks to and fro on the ground (hedgehog, beetle, crab, snowball)
//   faller  hangs high up and drops when the rabbit comes near, then lies on the
//           ground (pine cone, dripstone, coconut, icicle)
//   flyer   hovers high above the ground; only a high jump bumps into it (bat, bird)
// Sizes are pixels; `tiles` is the flat ground a trap needs in a course.

export const TRAP_KINDS = {
  hog: { type: 'walker', w: 14, h: 10, range: 8, speed: 8, tiles: 4 },
  puddle: { type: 'static', w: 22, h: 4, tiles: 4 },
  thorns: { type: 'static', w: 14, h: 12, tiles: 4 },
  cone: { type: 'faller', w: 8, h: 9, hang: 92, tiles: 5 },
  beetle: { type: 'walker', w: 12, h: 8, range: 14, speed: 12, tiles: 5 },
  drip: { type: 'faller', w: 8, h: 10, hang: 96, tiles: 5 },
  bat: { type: 'flyer', w: 12, h: 8, height: 54, bob: 3, range: 8, tiles: 4 },
  crab: { type: 'walker', w: 14, h: 9, range: 18, speed: 16, tiles: 6 },
  urchin: { type: 'static', w: 12, h: 10, tiles: 4 },
  coconut: { type: 'faller', w: 10, h: 10, hang: 96, tiles: 5 },
  snowball: { type: 'walker', w: 12, h: 12, range: 12, speed: 12, tiles: 5 },
  icicle: { type: 'faller', w: 8, h: 12, hang: 96, tiles: 5 },
  bird: { type: 'flyer', w: 14, h: 8, height: 54, bob: 3, range: 12, tiles: 4 },
};

// How long a faller shakes before it drops, and how it falls.
const SHAKE_S = 0.25;
const FALL_GRAVITY = 900;
// A faller drops when the rabbit is this many seconds of running away.
const TRIGGER_S = 1.15;
// Hitboxes are a little smaller than the drawings, so near misses count as misses.
const INSET = 2;

export function createTrapState(trap) {
  return trap.type === 'faller' ? { phase: 'hang', timer: 0, y: trap.top - trap.hang, vy: 0 } : null;
}

// A zigzag between -1 and 1 with period 1.
const triangle = (u) => 4 * Math.abs(u - Math.floor(u + 0.5)) - 1;

// Where a trap is at time t: { x, y } of its bottom middle, and which way it looks.
export function trapPosition(trap, state, t) {
  switch (trap.type) {
    case 'walker': {
      if (!trap.range) return { x: trap.x, y: trap.top, facing: -1 };
      const period = (4 * trap.range) / trap.speed;
      const u = t / period + trap.phase;
      const x = trap.x + trap.range * triangle(u);
      const next = trap.x + trap.range * triangle(u + 0.01);
      return { x, y: trap.top, facing: next >= x ? 1 : -1 };
    }
    case 'flyer':
      return {
        x: trap.x + trap.range * Math.sin((2 * Math.PI * t) / 3.2 + trap.phase * 6),
        y: trap.top - trap.height + trap.bob * Math.sin((2 * Math.PI * t) / 1.1 + trap.phase * 6),
        facing: Math.cos((2 * Math.PI * t) / 3.2 + trap.phase * 6) >= 0 ? 1 : -1,
      };
    case 'faller':
      return { x: trap.x, y: state.y, facing: -1 };
    default:
      return { x: trap.x, y: trap.top, facing: -1 };
  }
}

// Moves fallers on; returns true when one starts to drop (for a sound).
export function updateTrap(trap, state, rabbitX, speed, dt) {
  if (trap.type !== 'faller') return false;
  if (state.phase === 'hang') {
    if (rabbitX >= trap.x - speed * TRIGGER_S) {
      state.phase = 'shake';
      state.timer = SHAKE_S;
    }
  } else if (state.phase === 'shake') {
    state.timer -= dt;
    if (state.timer <= 0) {
      state.phase = 'fall';
      return true;
    }
  } else if (state.phase === 'fall') {
    state.vy += FALL_GRAVITY * dt;
    state.y += state.vy * dt;
    if (state.y >= trap.top) {
      state.y = trap.top;
      state.phase = 'lie';
    }
  }
  return false;
}

// The trap's hitbox { x0, y0, x1, y1 } at time t, or null when it cannot hurt.
export function trapBox(trap, state, t) {
  if (trap.type === 'faller' && (state.phase === 'hang' || state.phase === 'shake')) return null;
  const { x, y } = trapPosition(trap, state, t);
  return { x0: x - trap.w / 2 + INSET, y0: y - trap.h + INSET, x1: x + trap.w / 2 - INSET, y1: y - (trap.type === 'flyer' ? INSET : 0) };
}
