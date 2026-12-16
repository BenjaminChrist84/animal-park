import { describe, expect, it } from 'vitest';
import { nextOrbitAngle, orbitPose } from './showcase.js';

describe('showcase camera', () => {
  it('circles the island slowly and keeps the angle within one turn', () => {
    const step = nextOrbitAngle(0, 1);
    expect(step).toBeGreaterThan(0);
    expect(step).toBeLessThan(0.1);
    expect(nextOrbitAngle(Math.PI * 2 - 0.001, 1)).toBeLessThan(0.1);
  });

  it('looks at the island from above, from further away on portrait screens', () => {
    const landscape = orbitPose(1, 4 / 3);
    const portrait = orbitPose(1, 0.7);
    const distance = ({ position }) => Math.hypot(position.x, position.z);
    expect(landscape.position.y).toBeGreaterThan(5);
    expect(landscape.target).toMatchObject({ x: 0, z: 0 });
    expect(distance(portrait)).toBeGreaterThan(distance(landscape));
  });
});
