import { describe, expect, it } from 'vitest';
import { tourArc, tourBlend, TOUR_ARC_HEIGHT, TOUR_FLY, TOUR_LENGTH, TOUR_STAY } from './cameraRig.js';

describe('look-over to a stand that just opened', () => {
  it('starts and ends at the usual view', () => {
    expect(tourBlend(0)).toBe(0);
    expect(tourBlend(TOUR_LENGTH)).toBe(0);
    expect(tourBlend(TOUR_LENGTH + 1)).toBe(0);
  });

  it('stays at the stand between the two flights', () => {
    expect(tourBlend(TOUR_FLY)).toBe(1);
    expect(tourBlend(TOUR_FLY + TOUR_STAY / 2)).toBe(1);
  });

  it('flies there and back smoothly', () => {
    const there = tourBlend(TOUR_FLY / 2);
    const back = tourBlend(TOUR_LENGTH - TOUR_FLY / 2);
    expect(there).toBeCloseTo(0.5);
    expect(back).toBeCloseTo(0.5);
    expect(tourBlend(TOUR_FLY * 0.25)).toBeLessThan(there);
  });

  it('lasts a few seconds', () => {
    expect(TOUR_LENGTH).toBeGreaterThan(5);
    expect(TOUR_LENGTH).toBeLessThan(9);
  });
});

describe('the look-over flies over the trees', () => {
  it('climbs on the way and is level at the stand and at home', () => {
    expect(tourArc(0)).toBe(0);
    expect(tourArc(TOUR_FLY / 2)).toBeCloseTo(TOUR_ARC_HEIGHT);
    expect(tourArc(TOUR_FLY + TOUR_STAY / 2)).toBe(0);
    expect(tourArc(TOUR_LENGTH - TOUR_FLY / 2)).toBeCloseTo(TOUR_ARC_HEIGHT);
    expect(tourArc(TOUR_LENGTH)).toBe(0);
  });
});
