// Where the island camera looks. All stands stand around the plaza and face
// it, so the camera looks outwards from the plaza across the avatar: then every
// stand is seen from the front when the avatar walks up to it. On the plaza
// itself the camera keeps its direction. Turns are slow and damped, so
// nothing spins. Plain numbers, no 3D.
//
// A heading is an angle about the vertical axis, as the avatar uses it:
// the camera looks along (sin heading, cos heading) in x and z.

// Inside this distance from the centre the camera keeps its heading; between it
// and FOLLOW_FULL it follows more and more.
const FOLLOW_START = 4;
const FOLLOW_FULL = 7;
// How quickly the camera turns towards its target heading (per second), and at most (radians per second).
const TURN_RATE = 1.8;
const MAX_TURN_SPEED = 0.9;

export function shortestAngle(from, to) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

function smoothstep(edge0, edge1, value) {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// The heading the camera wants at `position`: outwards from the centre.
export function targetHeading(position) {
  return Math.atan2(position.x, position.z);
}

// How strongly the camera follows the target heading at `position` (0..1).
export function followWeight(position) {
  return smoothstep(FOLLOW_START, FOLLOW_FULL, Math.hypot(position.x, position.z));
}

// The camera's next heading after `dt` seconds.
export function nextHeading(current, position, dt) {
  const weight = followWeight(position);
  if (weight === 0) return current;
  const error = shortestAngle(current, targetHeading(position));
  const step = error * (1 - Math.exp(-TURN_RATE * weight * dt));
  const limit = MAX_TURN_SPEED * dt;
  return current + Math.max(-limit, Math.min(limit, step));
}

// Turns a direction on the screen ({ x: right, z: towards the viewer }, as the
// `direction` command gives it) into a direction on the ground.
export function screenToGround(direction, heading) {
  const forward = { x: Math.sin(heading), z: Math.cos(heading) };
  const right = { x: -forward.z, z: forward.x };
  return {
    x: right.x * direction.x - forward.x * direction.z,
    z: right.z * direction.x - forward.z * direction.z,
  };
}

// A short look over to a stand that just opened (challenge mode): the camera flies
// there, stays while the stand opens with its fireworks, and flies back.
export const TOUR_FLY = 1.4;
export const TOUR_STAY = 4.6;
export const TOUR_LENGTH = TOUR_FLY * 2 + TOUR_STAY;

const ease = (t) => t * t * (3 - 2 * t);

// How far the camera is from its usual place (0) towards the stand (1) at `time`
// seconds into the look-over.
// How high the camera climbs above the straight line on its way, so that it flies
// over the trees: highest halfway, none while it stays at the stand.
export const TOUR_ARC_HEIGHT = 7;
export function tourArc(time) {
  if (time <= 0 || time >= TOUR_LENGTH) return 0;
  const flight = time < TOUR_FLY ? time / TOUR_FLY : time > TOUR_FLY + TOUR_STAY ? (TOUR_LENGTH - time) / TOUR_FLY : null;
  return flight === null ? 0 : Math.sin(Math.PI * flight) * TOUR_ARC_HEIGHT;
}

export function tourBlend(time) {
  if (time <= 0 || time >= TOUR_LENGTH) return 0;
  if (time < TOUR_FLY) return ease(time / TOUR_FLY);
  if (time < TOUR_FLY + TOUR_STAY) return 1;
  return ease((TOUR_LENGTH - time) / TOUR_FLY);
}
