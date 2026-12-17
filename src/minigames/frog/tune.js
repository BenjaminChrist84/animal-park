// One round of the frog's tune game as plain state, without timers or DOM: the
// big frog plays the first `length` tones of the tune, the child taps them back.
// A right repeat makes the tune one tone longer, until the target length is reached.
// A wrong tap is one mistake; the child then hears the same tones again and starts over.
import { stepChange } from './steps.js';

// A tune of `length` frog numbers (0..frogs-1); the same frog never sings twice in a row,
// so every tone can be seen as well as heard.
export function createTune(length, frogs, random = Math.random) {
  const tune = [];
  for (let i = 0; i < length; i++) {
    const previous = tune[i - 1];
    let frog = Math.floor(random() * (previous === undefined ? frogs : frogs - 1));
    if (previous !== undefined && frog >= previous) frog += 1;
    tune.push(frog);
  }
  return tune;
}

export function createTuneRound({ targetLength, frogs, random = Math.random }) {
  const tune = createTune(targetLength, frogs, random);
  let length = 1; // how many tones the big frog plays now
  let position = 0; // how many of them the child has tapped back
  let mistakes = 0;
  let completed = false;
  let tapped = false; // whether the child has tapped a frog yet

  return {
    get tune() {
      return tune;
    },
    get targetLength() {
      return targetLength;
    },
    // The part of the tune the big frog plays now.
    get played() {
      return tune.slice(0, length);
    },
    get length() {
      return length;
    },
    get position() {
      return position;
    },
    get mistakes() {
      return mistakes;
    },
    get completed() {
      return completed;
    },
    get started() {
      return tapped;
    },

    // The child taps frog `frog`. Returns what happened:
    //   'right'  the right frog, more tones to come
    //   'wrong'  a mistake: listen again and start the same tones from the beginning
    //   'grown'  the whole part was right; the tune is now one tone longer
    //   'done'   the target length was repeated: the round is completed
    tap(frog) {
      if (completed) return 'done';
      tapped = true;
      if (frog !== tune[position]) {
        mistakes += 1;
        position = 0;
        return 'wrong';
      }
      position += 1;
      if (position < length) return 'right';
      position = 0;
      if (length >= targetLength) {
        completed = true;
        return 'done';
      }
      length += 1;
      return 'grown';
    },

    // The child asked to hear the tones again: start them from the beginning, no mistake.
    listenAgain() {
      position = 0;
    },

    // The result for finishRound: a completed round always earns a star.
    result() {
      return {
        completed,
        mistakes,
        total: targetLength,
        stepChange: stepChange({ completed, mistakes }),
        messageKey: completed ? (mistakes === 0 ? 'frog.result.perfect' : 'frog.result.done') : undefined,
      };
    },
  };
}
