// Moving on after spoken feedback: a new text cuts off the one being read, so a game
// that reads "Right! All the others are fruit." and then the next task must wait
// until the voice is done, not just a fixed time (which is too short for long
// sentences or slow voices).

export const SPEECH_POLL_MS = 150;
// A short breath between the end of the feedback and the next text.
export const SPEECH_BREATH_MS = 350;
// If a browser never reports the end of a text, the game goes on anyway.
export const MAX_SPEECH_WAIT_MS = 12000;

// Calls `fn` once at least `minMs` have passed and the voice is quiet. `later(ms, fn)`
// is the game's own timer, so stopping the game cancels the wait too.
export function afterSpeech({ speech, later }, minMs, fn) {
  let waited = 0;
  let heard = false;
  const check = () => {
    if (speech.speaking && waited < MAX_SPEECH_WAIT_MS) {
      heard = true;
      waited += SPEECH_POLL_MS;
      later(SPEECH_POLL_MS, check);
      return;
    }
    if (heard) later(SPEECH_BREATH_MS, fn);
    else fn();
  };
  later(minMs, check);
}
