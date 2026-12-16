import { describe, expect, it } from 'vitest';
import { createTransport, swingOffset } from './transport.js';

const straight = () => ({ bpm: 120, swing: 0 }); // a 16th lasts 0.125 s

describe('transport', () => {
  it('returns only the steps inside the look-ahead window, each once', () => {
    const transport = createTransport({ lookAhead: 0.2 });
    transport.start(1);
    expect(transport.advance(0.5, straight)).toEqual([]);
    const first = transport.advance(1, straight);
    expect(first.map((s) => s.time)).toEqual([1, 1.125]);
    expect(transport.advance(1, straight)).toEqual([]);
    const next = transport.advance(1.1, straight);
    expect(next.map((s) => s.step)).toEqual([2]);
    expect(next[0].time).toBeCloseTo(1.25);
  });

  it('counts bars and asks for a plan once per bar', () => {
    const asked = [];
    const transport = createTransport({ lookAhead: 3.9 });
    transport.start(0, 5);
    const steps = transport.advance(0, (bar) => (asked.push(bar), straight()));
    expect(steps).toHaveLength(32); // two bars of 2 s
    expect(asked).toEqual([5, 6]);
    expect(steps[16]).toMatchObject({ bar: 6, step: 0, time: 2 });
    expect(transport.bar).toBe(7);
  });

  it('follows a tempo change at the next bar', () => {
    let bpm = 120;
    const transport = createTransport({ lookAhead: 1.99 });
    transport.start(0);
    transport.advance(0, () => ({ bpm, swing: 0 }));
    bpm = 60;
    const steps = transport.advance(0.51, () => ({ bpm, swing: 0 }));
    expect(steps.map((s) => s.time)).toEqual([2, 2.25]);
  });

  it('swings the offbeats but keeps the beats on time', () => {
    expect(swingOffset(0, 0.4)).toBe(0);
    expect(swingOffset(2, 0.4)).toBe(0.4);
    expect(swingOffset(5, 0.4)).toBe(0.2);
    const transport = createTransport({ lookAhead: 0.4 });
    transport.start(0);
    const times = transport.advance(0, () => ({ bpm: 120, swing: 0.4 })).map((s) => s.time);
    expect(times[0]).toBe(0);
    expect(times[2]).toBeCloseTo(0.25 + 0.05);
  });

  it('skips ahead after a long pause of the timer instead of playing a burst', () => {
    const transport = createTransport({ lookAhead: 0.2 });
    transport.start(0);
    transport.advance(0, straight);
    const late = transport.advance(10, straight);
    expect(late.length).toBeLessThanOrEqual(3);
    expect(late[0].time).toBeGreaterThanOrEqual(10);
  });

  it('schedules nothing when stopped', () => {
    const transport = createTransport();
    transport.start(0);
    transport.stop();
    expect(transport.running).toBe(false);
    expect(transport.advance(1, straight)).toEqual([]);
  });
});
