import { describe, expect, it } from 'vitest';
import { STAND_ORDER, isStandOpen, nextStand, openCount, openStands, standOpenedBy, starsMissing, starsToOpen } from './stands.js';

const on = (totalStars) => ({ challengeMode: true, totalStars });

describe('challenge mode stands', () => {
  it('has all fifteen stands in the fixed order, easy ones first', () => {
    expect(STAND_ORDER).toEqual([
      'chameleon', 'bee', 'fox', 'owl', 'elephant', 'frog', 'octopus', 'dog',
      'squirrel', 'bear', 'rabbit', 'penguin', 'beaver', 'rooster', 'parrot',
    ]);
  });

  it('opens two stands plus one per two stars, up to all fifteen', () => {
    expect(openCount(0)).toBe(2);
    expect(openCount(1)).toBe(2);
    expect(openCount(2)).toBe(3);
    expect(openCount(25)).toBe(14);
    expect(openCount(26)).toBe(15);
    expect(openCount(40)).toBe(15);
  });

  it('treats missing or broken star counts as none', () => {
    expect(openCount(undefined)).toBe(2);
    expect(openCount(-3)).toBe(2);
    expect(openCount(NaN)).toBe(2);
  });

  it('knows how many stars each stand needs', () => {
    expect(starsToOpen('chameleon')).toBe(0);
    expect(starsToOpen('bee')).toBe(0);
    expect(starsToOpen('fox')).toBe(2);
    expect(starsToOpen('owl')).toBe(4);
    expect(starsToOpen('parrot')).toBe(26);
  });

  it('opens only the chameleon and the bee at first', () => {
    expect([...openStands(on(0))]).toEqual(['chameleon', 'bee']);
    expect(isStandOpen('fox', on(1))).toBe(false);
    expect(isStandOpen('fox', on(2))).toBe(true);
    expect(isStandOpen('parrot', on(25))).toBe(false);
    expect(openStands(on(26)).size).toBe(15);
    expect(openStands(on(40)).size).toBe(15);
  });

  it('opens everything when challenge mode is off', () => {
    const off = { challengeMode: false, totalStars: 0 };
    expect(openStands(off).size).toBe(15);
    expect(starsMissing('parrot', off)).toBe(0);
    expect(nextStand(off)).toBeNull();
  });

  it('tells the stars missing for a stand and for the next one', () => {
    expect(starsMissing('fox', on(0))).toBe(2);
    expect(starsMissing('fox', on(1))).toBe(1);
    expect(starsMissing('owl', on(1))).toBe(3);
    expect(starsMissing('bee', on(0))).toBe(0);
    expect(nextStand(on(0))).toEqual({ animal: 'fox', stars: 2 });
    expect(nextStand(on(1))).toEqual({ animal: 'fox', stars: 1 });
    expect(nextStand(on(2))).toEqual({ animal: 'owl', stars: 2 });
    expect(nextStand(on(25))).toEqual({ animal: 'parrot', stars: 1 });
    expect(nextStand(on(26))).toBeNull();
  });

  it('names the stand a new star opens', () => {
    expect(standOpenedBy(0, 1)).toBeNull();
    expect(standOpenedBy(1, 2)).toBe('fox');
    expect(standOpenedBy(2, 3)).toBeNull();
    expect(standOpenedBy(3, 4)).toBe('owl');
    expect(standOpenedBy(25, 26)).toBe('parrot');
    expect(standOpenedBy(26, 27)).toBeNull();
    expect(standOpenedBy(40, 41)).toBeNull();
  });
});
