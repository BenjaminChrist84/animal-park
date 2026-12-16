import { describe, expect, it } from 'vitest';
import { computeDaylight, createClock, directionOf, moonPhase } from './daylight.js';

// Central European standard time meridian, so the tests do not depend on the machine's time zone.
const AT_15_EAST = { latitude: 57, longitude: 15 };
const at = (iso) => computeDaylight(new Date(iso), AT_15_EAST);

describe('sun', () => {
  it('stands high at noon at midsummer', () => {
    const noon = at('2026-06-21T11:00:00Z'); // 12:00 standard time
    expect(noon.sunElevation).toBeGreaterThan(55);
    expect(noon.sunElevation).toBeLessThan(57.5);
    expect(noon.sunAzimuth).toBeGreaterThan(170);
    expect(noon.sunAzimuth).toBeLessThan(190);
    expect(noon.phase).toBe('day');
    expect(noon.lightsOn).toBe(0);
    expect(noon.stars).toBe(0);
  });

  it('stays low even at noon in winter', () => {
    const noon = at('2026-12-21T11:00:00Z');
    expect(noon.sunElevation).toBeGreaterThan(8);
    expect(noon.sunElevation).toBeLessThan(11);
  });

  it('is deep below the horizon at midnight in winter', () => {
    const midnight = at('2026-12-21T23:00:00Z');
    expect(midnight.sunElevation).toBeLessThan(-50);
    expect(midnight.phase).toBe('night');
    expect(midnight.lightsOn).toBe(1);
    expect(midnight.stars).toBe(1);
    expect(midnight.sunIntensity).toBe(0);
  });

  it('sets late in the north-west at midsummer, and the lamps come on', () => {
    // Solar sunset at 57°N on 21 June is at about 20:50 solar time.
    const sunset = at('2026-06-21T19:50:00Z');
    expect(Math.abs(sunset.sunElevation)).toBeLessThan(1.5);
    expect(sunset.sunAzimuth).toBeGreaterThan(300);
    expect(sunset.sunAzimuth).toBeLessThan(330);

    const afternoon = at('2026-06-21T16:00:00Z');
    expect(afternoon.phase).toBe('day');
    expect(afternoon.lightsOn).toBe(0);

    const golden = at('2026-06-21T19:15:00Z');
    expect(golden.phase).toBe('golden');

    const dusk = at('2026-06-21T20:45:00Z');
    expect(dusk.phase).toBe('dusk');
    expect(dusk.lightsOn).toBeGreaterThan(0.9);
  });

  it('sets in the afternoon in winter', () => {
    expect(at('2026-12-21T13:00:00Z').lightsOn).toBe(0);
    const evening = at('2026-12-21T14:50:00Z'); // 15:50 standard time
    expect(evening.sunElevation).toBeLessThan(0);
    expect(evening.phase).toBe('dusk');
    expect(evening.lightsOn).toBeGreaterThan(0.5);
  });

  it('calls the morning twilight dawn', () => {
    const morning = at('2026-03-20T05:00:00Z'); // 06:00 standard time, sunrise is near 06:00
    expect(morning.sunElevation).toBeLessThan(0);
    expect(morning.sunElevation).toBeGreaterThan(-8);
    expect(morning.phase).toBe('dawn');
  });
});

describe('moon', () => {
  it('is full on 2024-01-25', () => {
    const full = at('2024-01-25T17:54:00Z');
    expect(full.moonPhase).toBeGreaterThan(0.46);
    expect(full.moonPhase).toBeLessThan(0.54);
    expect(full.moonIllumination).toBeGreaterThan(0.97);
  });

  it('is new on 2024-01-11', () => {
    const phase = moonPhase(new Date('2024-01-11T11:57:00Z'));
    expect(Math.min(phase, 1 - phase)).toBeLessThan(0.04);
    expect(at('2024-01-11T11:57:00Z').moonIllumination).toBeLessThan(0.02);
  });

  it('is half lit at the first quarter on 2024-01-18', () => {
    const quarter = at('2024-01-18T03:53:00Z');
    expect(quarter.moonPhase).toBeGreaterThan(0.21);
    expect(quarter.moonPhase).toBeLessThan(0.29);
    expect(quarter.moonIllumination).toBeGreaterThan(0.35);
    expect(quarter.moonIllumination).toBeLessThan(0.65);
  });

  it('rises at sunset and stands high at midnight when full', () => {
    const midnight = at('2024-01-25T23:00:00Z');
    expect(midnight.moonElevation).toBeGreaterThan(30);
    expect(midnight.moonIntensity).toBeGreaterThan(0.5);
    const noon = at('2024-01-25T11:00:00Z');
    expect(noon.moonElevation).toBeLessThan(0);
  });
});

describe('directionOf', () => {
  it('points south (+z) for the noon sun and up for the zenith', () => {
    const south = directionOf(0, 180);
    expect(south.z).toBeCloseTo(1);
    expect(directionOf(90, 0).y).toBeCloseTo(1);
    expect(directionOf(0, 90).x).toBeCloseTo(1);
  });
});

describe('createClock', () => {
  const fixed = new Date(2026, 0, 10, 8, 15);
  const now = () => fixed;

  it('uses the real time without parameters', () => {
    const clock = createClock('', now);
    expect(clock.overridden).toBe(false);
    expect(clock.now()).toBe(fixed);
  });

  it('overrides the time and the date from the URL', () => {
    const clock = createClock('?time=21:30&date=2026-06-21', now);
    const date = clock.now();
    expect(clock.overridden).toBe(true);
    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes()]).toEqual([2026, 5, 21, 21, 30]);
  });

  it('keeps today when only the time is given and ignores malformed values', () => {
    const date = createClock('?time=7:05&date=tomorrow', now).now();
    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes()]).toEqual([2026, 0, 10, 7, 5]);
  });

  it('runs faster with a speed factor', () => {
    let current = fixed;
    const clock = createClock('?time=12:00&speed=60', () => current);
    current = new Date(fixed.getTime() + 60000);
    expect(clock.now().getHours()).toBe(13);
  });
});
