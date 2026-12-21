import { describe, expect, it } from 'vitest';
import { DRAG_START_PX, dropOutcome, movedFarEnough, targetOf } from './dragToTarget.js';

describe('movedFarEnough', () => {
  const start = { x: 100, y: 100 };

  it('keeps a small wobble a tap', () => {
    expect(movedFarEnough(start, { x: 105, y: 104 })).toBe(false);
    expect(movedFarEnough(start, { x: 100 + DRAG_START_PX, y: 100 })).toBe(false);
  });

  it('turns a press into a drag past the threshold, in any direction', () => {
    expect(movedFarEnough(start, { x: 100 + DRAG_START_PX + 1, y: 100 })).toBe(true);
    expect(movedFarEnough(start, { x: 92, y: 92 })).toBe(true);
  });

  it('uses about 8 to 10 pixels', () => {
    expect(DRAG_START_PX).toBeGreaterThanOrEqual(8);
    expect(DRAG_START_PX).toBeLessThanOrEqual(10);
  });
});

describe('targetOf', () => {
  const basket = { name: 'basket', parentNode: null };
  const inside = { name: 'icon', parentNode: { name: 'body', parentNode: basket } };
  const isTarget = (node) => node === basket;

  it('finds the target that holds the node under the finger', () => {
    expect(targetOf(inside, isTarget)).toBe(basket);
    expect(targetOf(basket, isTarget)).toBe(basket);
  });

  it('gives null beside every target', () => {
    expect(targetOf({ name: 'meadow', parentNode: null }, isTarget)).toBe(null);
    expect(targetOf(null, isTarget)).toBe(null);
  });
});

describe('dropOutcome', () => {
  it('leaves a press that never moved far to the tap', () => {
    expect(dropOutcome({ dragging: false, target: null })).toBe('tap');
    expect(dropOutcome({ dragging: false, target: {} })).toBe('tap');
  });

  it('drops on the target under the finger', () => {
    expect(dropOutcome({ dragging: true, target: {} })).toBe('drop');
  });

  it('snaps back beside every target or when the browser cancels', () => {
    expect(dropOutcome({ dragging: true, target: null })).toBe('snapBack');
    expect(dropOutcome({ dragging: true, target: {}, cancelled: true })).toBe('snapBack');
  });
});
