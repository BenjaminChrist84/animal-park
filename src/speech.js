// Reads texts aloud with the browser's built-in speech synthesis.
import { SPEECH_LOCALES } from './i18n/index.js';

export function createSpeech(win = window) {
  const synth = win.speechSynthesis;
  if (!synth) return { unlock() {}, speak() {}, stop() {}, speaking: false };

  let unlocked = false;

  function pickVoice(locale) {
    const voices = synth.getVoices();
    return (
      voices.find((v) => v.lang === locale) ??
      voices.find((v) => v.lang.toLowerCase().startsWith(locale.slice(0, 2)))
    );
  }

  return {
    // iOS only allows speech that starts inside a user gesture; speaking once
    // there unlocks it for later, e.g. when the avatar arrives at a stand.
    unlock() {
      if (unlocked) return;
      unlocked = true;
      synth.speak(new win.SpeechSynthesisUtterance(''));
    },

    speak(text, language) {
      synth.cancel();
      const utterance = new win.SpeechSynthesisUtterance(text);
      utterance.lang = SPEECH_LOCALES[language];
      const voice = pickVoice(utterance.lang);
      if (voice) utterance.voice = voice;
      utterance.rate = 0.9;
      synth.speak(utterance);
    },

    stop() {
      synth.cancel();
    },

    // True while a text is being read aloud, e.g. to make the music quieter.
    get speaking() {
      return synth.speaking;
    },
  };
}
