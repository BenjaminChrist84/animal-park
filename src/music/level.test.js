import { describe, expect, it } from 'vitest';
import { DUCKED, MENU, fadeConstant, musicTarget, resumeBar } from './level.js';

const playing = { unlocked: true, muted: false, active: true, visible: true, speaking: false };

describe('musicTarget', () => {
  it('plays at full background level on the island', () => {
    expect(musicTarget(playing)).toBe(1);
  });

  it('stays silent before the first tap, when muted, off the island and in a hidden tab', () => {
    expect(musicTarget({ ...playing, unlocked: false })).toBe(0);
    expect(musicTarget({ ...playing, muted: true })).toBe(0);
    expect(musicTarget({ ...playing, active: false })).toBe(0);
    expect(musicTarget({ ...playing, visible: false })).toBe(0);
  });

  it('plays more softly on the start screens', () => {
    expect(musicTarget({ ...playing, menu: true })).toBe(MENU);
    expect(MENU).toBeLessThan(1);
    expect(MENU).toBeGreaterThan(DUCKED);
    expect(musicTarget({ ...playing, menu: true, speaking: true })).toBe(DUCKED);
    expect(musicTarget({ ...playing, menu: true, muted: true })).toBe(0);
  });

  it('gets quieter while the voice speaks', () => {
    expect(musicTarget({ ...playing, speaking: true })).toBe(DUCKED);
    expect(musicTarget({ ...playing, speaking: true, muted: true })).toBe(0);
  });
});

describe('fadeConstant', () => {
  it('mutes almost at once', () => {
    expect(fadeConstant(1, 0, { muted: true })).toBeLessThan(0.1);
  });

  it('fades in slowly, ducks quickly and fades out gently', () => {
    expect(fadeConstant(0, 1)).toBeGreaterThan(fadeConstant(DUCKED, 1));
    expect(fadeConstant(1, DUCKED)).toBeLessThan(fadeConstant(1, 0));
    expect(fadeConstant(1, 0)).toBeGreaterThan(0.2);
  });
});

describe('resumeBar', () => {
  it('continues at the next 4-bar phrase', () => {
    expect(resumeBar(0)).toBe(0);
    expect(resumeBar(1)).toBe(4);
    expect(resumeBar(4)).toBe(4);
    expect(resumeBar(30)).toBe(32);
  });
});
