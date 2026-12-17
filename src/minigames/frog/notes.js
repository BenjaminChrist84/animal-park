// The tones of the little frogs: notes of the C major pentatonic scale, so any
// tune sounds pleasant. The frogs sit from low (left) to high (right), like the
// bars of a xylophone.
import { midiToFrequency, noteToMidi } from '../../music/score.js';

const NOTES_BY_COUNT = {
  3: ['C5', 'E5', 'G5'],
  4: ['C5', 'E5', 'G5', 'C6'],
  5: ['C5', 'D5', 'E5', 'G5', 'A5'],
  6: ['C5', 'D5', 'E5', 'G5', 'A5', 'C6'],
};

export function frogNotes(count) {
  const notes = NOTES_BY_COUNT[count];
  if (!notes) throw new Error(`No tones for ${count} frogs`);
  return notes;
}

// The frequencies in Hz of `count` frogs, from left to right.
export function frogFrequencies(count) {
  return frogNotes(count).map((note) => midiToFrequency(noteToMidi(note)));
}
