import { describe, expect, it } from 'vitest';
import { detectLanguage, dictionaries, translate } from './index.js';

const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('translations', () => {
  it('has the same keys and placeholders in German and Swedish', () => {
    expect(Object.keys(dictionaries.sv).sort()).toEqual(Object.keys(dictionaries.de).sort());
    for (const key of Object.keys(dictionaries.de)) {
      expect(placeholders(dictionaries.sv[key]), key).toEqual(placeholders(dictionaries.de[key]));
    }
  });

  it('fills in placeholders', () => {
    expect(translate('sv', 'parentGate.question', { a: 7, b: 8 })).toBe('Vad är 7 × 8?');
  });

  it('picks Swedish for Swedish browsers and German otherwise', () => {
    expect(detectLanguage('sv-SE')).toBe('sv');
    expect(detectLanguage('de-DE')).toBe('de');
    expect(detectLanguage('en-US')).toBe('de');
  });
});
