import { describe, expect, it } from 'vitest';
import { translate } from '../i18n/index.js';
import { daysAgo, formatLastPlayed } from './lastPlayed.js';

const now = new Date('2026-12-17T08:00:00');
const de = { t: (key, params) => translate('de', key, params), locale: 'de-DE', now };
const sv = { t: (key, params) => translate('sv', key, params), locale: 'sv-SE', now };
const at = (text) => new Date(text).getTime();

describe('daysAgo', () => {
  it('counts calendar days, not hours', () => {
    expect(daysAgo(at('2026-12-16T23:59:00'), now)).toBe(1);
    expect(daysAgo(at('2026-12-17T00:01:00'), now)).toBe(0);
  });
});

describe('formatLastPlayed', () => {
  it('says never when nothing is stored', () => {
    expect(formatLastPlayed(null, de)).toBe('noch nie');
    expect(formatLastPlayed(undefined, sv)).toBe('aldrig');
  });

  it('says today, yesterday and some days ago', () => {
    expect(formatLastPlayed(at('2026-12-17T07:00:00'), de)).toBe('heute');
    expect(formatLastPlayed(at('2026-12-16T20:00:00'), de)).toBe('gestern');
    expect(formatLastPlayed(at('2026-12-14T20:00:00'), de)).toBe('vor 3 Tagen');
    expect(formatLastPlayed(at('2026-12-14T20:00:00'), sv)).toBe('för 3 dagar sedan');
  });

  it('treats a time in the future (a clock set back) as today', () => {
    expect(formatLastPlayed(at('2026-12-18T10:00:00'), de)).toBe('heute');
  });

  it('gives the date after a week, with the year only for another year', () => {
    expect(formatLastPlayed(at('2026-12-01T10:00:00'), de)).toBe('1. Dezember');
    expect(formatLastPlayed(at('2025-11-03T10:00:00'), sv)).toBe('3 november 2025');
  });
});
