// The camera behind the start screens: it circles the whole island slowly,
// high above the sea, like a picture postcard of the park. Plain numbers, no 3D.

// One full circle takes this long (s): slow enough to stay calm.
const ORBIT_SECONDS = 150;
// Distance from the centre and height in landscape; portrait screens are
// narrower, so the camera moves further out to keep the island in view.
const ORBIT_RADIUS = 31;
const ORBIT_HEIGHT = 15;
const PORTRAIT_EXTRA = 12;
// The camera looks a little below the centre, so the island sits in the lower
// half and the sky stays free above it for the title sign.
const LOOK_HEIGHT = -3;

export function nextOrbitAngle(angle, dt) {
  return (angle + (dt / ORBIT_SECONDS) * Math.PI * 2) % (Math.PI * 2);
}

// Camera position and look target at `angle` for a screen with `aspect` (width / height).
export function orbitPose(angle, aspect) {
  const extra = aspect < 1 ? PORTRAIT_EXTRA * Math.min(1, (1 - aspect) * 3) : 0;
  const radius = ORBIT_RADIUS + extra;
  const height = ORBIT_HEIGHT + extra * 0.45;
  return {
    position: { x: Math.sin(angle) * radius, y: height, z: Math.cos(angle) * radius },
    target: { x: 0, y: LOOK_HEIGHT, z: 0 },
  };
}
