// The rabbit's movement: it runs right by itself, jumps when asked, and jumps higher
// while the jump is held (lower gravity while rising, up to JUMP.maxHold).
// Pure functions on plain data, stepped at a fixed rate, so tests can replay a run.
//
// Coordinates are pixels, x to the right and y downwards; y = 0 is the usual ground
// level. The body's (x, y) is the middle of its feet.

export const TILE = 16;
export const DT = 1 / 120;

export const BODY = { halfWidth: 5, height: 14 };

export const JUMP = {
  speed: 250, // upward speed when the jump starts
  gravity: 1050,
  holdGravity: 420, // while rising and held
  maxHold: 0.26, // the longest a hold makes the jump higher, in seconds
  maxFall: 460,
  coyote: 0.1, // a jump still works this long after running off an edge
  buffer: 0.15, // a tap this long before landing jumps on landing
};

// Ledges up to this height are walked up; higher ones block until the rabbit jumps.
export const STEP_UP = 6;
// Below this the rabbit has fallen into a hole.
export const FALL_DEPTH = 150;

export function createBody(x, y) {
  return { x, y, vy: 0, onGround: true, platform: -1, holding: false, holdTime: 0, coyote: 0, buffer: 0, blocked: false };
}

// The first index whose segment ends after x (segments are sorted and do not overlap).
function firstEndingAfter(segments, x) {
  let lo = 0;
  let hi = segments.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (segments[mid].x1 <= x) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

// Calls `visit` for each ground segment overlapping [a, b].
export function forSegmentsIn(segments, a, b, visit) {
  for (let i = firstEndingAfter(segments, a); i < segments.length && segments[i].x0 < b; i++) visit(segments[i], i);
}

// The ground top under x, or null over a hole.
export function groundTopAt(segments, x) {
  const i = firstEndingAfter(segments, x);
  const segment = segments[i];
  return segment && segment.x0 <= x ? segment.top : null;
}

// Wobbly clouds bob up and down; other platforms stand still.
export function platformTop(platform, t) {
  if (!platform.bob) return platform.top;
  const { amp, period, phase } = platform.bob;
  return platform.top + amp * Math.sin((2 * Math.PI * t) / period + phase);
}

const overlapsX = (x0, x1, a, b) => x1 > a && x0 < b;

// The feet of the body span [x - halfWidth + 1, x + halfWidth - 1]: it stands as long
// as any of that is over ground, which forgives a late jump at an edge.
const feet = (x) => [x - BODY.halfWidth + 1, x + BODY.halfWidth - 1];

// Moves the body by one step. `input` is { pressed, held }: `pressed` is true in the
// step a jump was asked for. Returns what happened: { jumped, landed }.
export function stepBody(body, world, input, speed, t, dt = DT) {
  const { segments, platforms } = world;
  const events = { jumped: false, landed: false };

  body.buffer = input.pressed ? JUMP.buffer : Math.max(0, body.buffer - dt);
  body.coyote = body.onGround ? JUMP.coyote : Math.max(0, body.coyote - dt);
  if (!input.held) body.holding = false;

  // Standing on a wobbly cloud: move with it.
  if (body.onGround && body.platform >= 0) {
    const platform = platforms[body.platform];
    const [a, b] = feet(body.x);
    if (overlapsX(platform.x0, platform.x1, a, b)) body.y = platformTop(platform, t);
    else {
      body.onGround = false;
      body.platform = -1;
    }
  }

  if (body.buffer > 0 && body.coyote > 0) {
    body.vy = -JUMP.speed;
    body.onGround = false;
    body.platform = -1;
    body.holding = Boolean(input.held);
    body.holdTime = 0;
    body.buffer = 0;
    body.coyote = 0;
    events.jumped = true;
  }

  // Across: run on, unless a ledge higher than STEP_UP is in the way.
  let nx = body.x + speed * dt;
  body.blocked = false;
  forSegmentsIn(segments, nx - BODY.halfWidth, nx + BODY.halfWidth, (segment) => {
    if (segment.top < body.y - STEP_UP && segment.x0 >= body.x + BODY.halfWidth - 0.001) {
      nx = Math.min(nx, segment.x0 - BODY.halfWidth);
      body.blocked = true;
    }
  });
  body.x = Math.max(body.x, nx);

  // Small ledges are walked up.
  if (body.onGround && body.platform < 0) {
    const [a, b] = feet(body.x);
    forSegmentsIn(segments, a, b, (segment) => {
      if (segment.top < body.y && segment.top >= body.y - STEP_UP) body.y = segment.top;
    });
  }

  // Up and down.
  const rising = body.vy < 0;
  const held = rising && body.holding && body.holdTime < JUMP.maxHold;
  if (body.holding) body.holdTime += dt;
  body.vy = Math.min(JUMP.maxFall, body.vy + (held ? JUMP.holdGravity : JUMP.gravity) * dt);
  const ny = body.y + body.vy * dt;

  const wasOnGround = body.onGround;
  body.onGround = false;
  if (body.vy >= 0) {
    const [a, b] = feet(body.x);
    let top = Infinity;
    let platformIndex = -1;
    forSegmentsIn(segments, a, b, (segment) => {
      if (segment.top >= body.y - STEP_UP && segment.top < top) top = segment.top;
    });
    platforms.forEach((platform, i) => {
      if (!overlapsX(platform.x0, platform.x1, a, b)) return;
      const pt = platformTop(platform, t);
      // One-way: only from above.
      if (body.y <= pt + 3 && pt < top) {
        top = pt;
        platformIndex = i;
      }
    });
    if (ny >= top) {
      body.y = top;
      body.vy = 0;
      body.onGround = true;
      body.platform = platformIndex;
      body.holding = false;
      events.landed = !wasOnGround;
      return events;
    }
  }
  body.platform = -1;
  body.y = ny;
  return events;
}

// The flight of one jump on endless flat ground, holding for `hold` seconds: how far
// it goes, how high, and how long it takes. Used to check that courses can be done.
export function jumpProfile(speed, hold) {
  const world = { segments: [{ x0: -1e6, x1: 1e6, top: 0 }], platforms: [] };
  const body = createBody(0, 0);
  let t = 0;
  let peak = 0;
  stepBody(body, world, { pressed: true, held: hold > 0 }, speed, t);
  while (!body.onGround) {
    t += DT;
    stepBody(body, world, { pressed: false, held: t < hold }, speed, t);
    peak = Math.max(peak, -body.y);
  }
  return { distance: body.x, peak, airtime: t + DT };
}
