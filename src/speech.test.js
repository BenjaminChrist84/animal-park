import { describe, expect, it, vi } from 'vitest';
import { createSpeech, pickVoice } from './speech.js';

const voice = (name, lang, localService = true) => ({ name, lang, localService });

const MAC_VOICES = [
  voice('Samantha', 'en-US'),
  voice('Grandma (Deutsch (Deutschland))', 'de-DE'),
  voice('Anna', 'de-DE'),
  voice('Eddy (Deutsch (Deutschland))', 'de-DE'),
  voice('Alva', 'sv-SE'),
  voice('Google Deutsch', 'de-DE', false),
];

describe('pickVoice', () => {
  it('picks a natural voice of the language, not a novelty voice', () => {
    expect(pickVoice(MAC_VOICES, 'de').name).toBe('Anna');
    expect(pickVoice(MAC_VOICES, 'sv').name).toBe('Alva');
  });

  it('prefers enhanced voices', () => {
    const voices = [voice('Alva', 'sv-SE'), voice('Alva (Enhanced)', 'sv-SE')];
    expect(pickVoice(voices, 'sv').name).toBe('Alva (Enhanced)');
  });

  it('accepts other regions and underscores in the language tag', () => {
    expect(pickVoice([voice('Satu', 'fi-FI'), voice('Sara', 'sv_FI')], 'sv').name).toBe('Sara');
  });

  it('never picks a voice of another language', () => {
    expect(pickVoice([voice('Samantha', 'en-US'), voice('Anna', 'de-DE')], 'sv')).toBeUndefined();
  });
});

function fakeWindow(voices) {
  const spoken = [];
  return {
    spoken,
    speechSynthesis: {
      getVoices: () => voices,
      addEventListener() {},
      cancel() {},
      speak: (utterance) => spoken.push(utterance),
      speaking: false,
    },
    SpeechSynthesisUtterance: class {
      constructor(text) {
        this.text = text;
      }
    },
  };
}

describe('createSpeech', () => {
  it('reads Swedish with a Swedish voice', () => {
    const win = fakeWindow(MAC_VOICES);
    createSpeech(win).speak('Hej', 'sv');
    expect(win.spoken[0].voice.name).toBe('Alva');
    expect(win.spoken[0].lang).toBe('sv-SE');
  });

  it('stays silent rather than reading Swedish with an English voice', () => {
    const win = fakeWindow([voice('Samantha', 'en-US')]);
    const speech = createSpeech(win);
    speech.speak('Hej', 'sv');
    expect(win.spoken).toHaveLength(0);
    expect(speech.hasVoice('sv')).toBe(false);
  });

  it('reads several parts one after the other, each with a voice of its language', () => {
    const win = fakeWindow(MAC_VOICES);
    createSpeech(win).speakAll([{ text: 'Hör gut zu!', language: 'de' }, { text: 'hund', language: 'sv' }]);
    expect(win.spoken.map((u) => [u.text, u.voice.name])).toEqual([['Hör gut zu!', 'Anna'], ['hund', 'Alva']]);
  });

  it('leaves out a part in a language without a voice', () => {
    const win = fakeWindow([voice('Anna', 'de-DE')]);
    const speech = createSpeech(win);
    speech.speakAll([{ text: 'Hör gut zu!', language: 'de' }, { text: 'hund', language: 'sv' }]);
    expect(win.spoken.map((u) => u.text)).toEqual(['Hör gut zu!']);
    expect(speech.hasVoice('sv')).toBe(false);
  });

  it('waits for the voices to load instead of using the default voice', () => {
    vi.useFakeTimers();
    const voices = [];
    const win = fakeWindow(voices);
    createSpeech(win).speak('Hej', 'sv');
    expect(win.spoken).toHaveLength(0);
    voices.push(...MAC_VOICES);
    vi.advanceTimersByTime(100);
    expect(win.spoken[0].voice.name).toBe('Alva');
    vi.useRealTimers();
  });

  it('speaks by language alone when no voices ever load', () => {
    vi.useFakeTimers();
    const win = fakeWindow([]);
    createSpeech(win).speak('Hej', 'sv');
    vi.advanceTimersByTime(2000);
    expect(win.spoken[0].lang).toBe('sv-SE');
    vi.useRealTimers();
  });
});
