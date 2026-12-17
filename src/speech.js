// Reads texts aloud with the browser's built-in speech synthesis.
import { SPEECH_LOCALES } from './i18n/index.js';

// Voices that sound natural for children's texts, best first. Unknown voices of the
// right language still work; these only win the tie.
const PREFERRED_VOICES = {
  sv: ['alva', 'klara', 'oskar'],
  de: ['anna', 'petra', 'helena', 'markus', 'yannick'],
};

// macOS novelty and character voices: they speak the language but sound odd.
const NOVELTY_VOICES = /grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley|bad news|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|albert|fred|junior|kathy|ralph/i;

const QUALITY = /premium|enhanced|siri|neural|natural|förbättrad|erweitert/i;

const normalizeLang = (lang = '') => lang.replace('_', '-').toLowerCase();

// The best voice for a language, or undefined when the device has none for it.
// A voice of another language is never chosen: a Swedish text read with an English
// voice is worse than the text alone.
export function pickVoice(voices, language) {
  const locale = normalizeLang(SPEECH_LOCALES[language]);
  const prefix = locale.slice(0, 2);
  const preferred = PREFERRED_VOICES[language] ?? [];
  const score = (voice) => {
    const lang = normalizeLang(voice.lang);
    const name = voice.name.toLowerCase();
    let points = lang === locale ? 100 : 50;
    if (QUALITY.test(name)) points += 30;
    const rank = preferred.findIndex((wanted) => name.includes(wanted));
    if (rank >= 0) points += 20 - rank;
    if (NOVELTY_VOICES.test(name)) points -= 80;
    if (voice.localService) points += 2;
    return points;
  };
  return voices
    .filter((voice) => normalizeLang(voice.lang).startsWith(prefix))
    .sort((a, b) => score(b) - score(a))[0];
}

const VOICE_POLL_MS = 100;
const MAX_VOICE_WAIT_MS = 1500;

export function createSpeech(win = window) {
  const synth = win.speechSynthesis;
  if (!synth) return { unlock() {}, speak() {}, speakAll() {}, stop() {}, hasVoice: () => false, speaking: false };

  let unlocked = false;
  let pending = null;
  let waited = 0;
  // Browsers load their voices asynchronously; the list may be empty at first.
  let voices = synth.getVoices();
  synth.addEventListener?.('voiceschanged', () => {
    voices = synth.getVoices();
  });
  const currentVoices = () => (voices.length ? voices : (voices = synth.getVoices()));

  return {
    // iOS only allows speech that starts inside a user gesture; speaking once
    // there unlocks it for later, e.g. when the avatar arrives at a stand.
    unlock() {
      if (unlocked) return;
      unlocked = true;
      synth.speak(new win.SpeechSynthesisUtterance(''));
    },

    speak(text, language) {
      this.speakAll([{ text, language }]);
    },

    // Reads several texts one after the other, each in its own language, such as a
    // German question and then a Swedish word. A part in a language the device has no
    // voice for is left out.
    speakAll(parts) {
      synth.cancel();
      clearTimeout(pending);
      pending = null;
      const list = currentVoices();
      // Chrome on macOS has no voices at the first call and would read with its default
      // (English) voice; wait briefly for them instead.
      if (!list.length && waited < MAX_VOICE_WAIT_MS) {
        waited += VOICE_POLL_MS;
        pending = setTimeout(() => {
          pending = null;
          this.speakAll(parts);
        }, VOICE_POLL_MS);
        return;
      }
      for (const { text, language } of parts) {
        const voice = pickVoice(list, language);
        // Voices known but none in this language: stay silent instead of reading the
        // text with a foreign voice.
        if (list.length && !voice) continue;
        const utterance = new win.SpeechSynthesisUtterance(text);
        utterance.lang = SPEECH_LOCALES[language];
        if (voice) utterance.voice = voice;
        utterance.rate = 0.9;
        synth.speak(utterance);
      }
    },

    // Whether the device has a voice for the language (false while voices are loading).
    hasVoice(language) {
      return Boolean(pickVoice(currentVoices(), language));
    },

    stop() {
      clearTimeout(pending);
      pending = null;
      synth.cancel();
    },

    // True while a text is being read aloud or waits to be read (queued, or waiting
    // for the voices), e.g. to make the music quieter or to wait before the next text.
    get speaking() {
      return Boolean(synth.speaking || synth.pending || pending);
    },
  };
}
