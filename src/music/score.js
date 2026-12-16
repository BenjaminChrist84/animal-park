// The island music as data: an original, relaxed piece in D major with jazzy
// 7th and 9th chords. Pure functions without Web Audio, so they can be tested.
//
// Form: A A' B A'' with 8 bars each (32 bars, about 77 s by day). Every second
// pass through the loop changes the lead instrument, the strumming and the
// percussion, so the music repeats only after about two and a half minutes.
// At night the same tune plays slower and softer, with a pad instead of strums.

export const STEPS_PER_BAR = 16;
export const BARS_PER_SECTION = 8;

const DAY = { bpm: 100, swing: 0.4 };
const NIGHT = { bpm: 80, swing: 0.6 };

// --- Notes and chords -----------------------------------------------------------

const PITCH_CLASS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// 'F#5' -> 78 (MIDI note number; A4 = 69).
export function noteToMidi(name) {
  const match = /^([A-G])([#b]?)(\d)$/.exec(name);
  if (!match) throw new Error(`Unknown note: ${name}`);
  const accidental = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0;
  return (Number(match[3]) + 1) * 12 + PITCH_CLASS[match[1]] + accidental;
}

export const midiToFrequency = (midi) => 440 * 2 ** ((midi - 69) / 12);

// A bar of melody as 'note/length' tokens, lengths in 16th steps; 'r' is a rest.
// Returns the notes with their start step; rests leave a gap.
export function parseLine(line) {
  const notes = [];
  let step = 0;
  for (const token of line.trim().split(/\s+/)) {
    const [name, length] = token.split('/');
    const steps = Number(length);
    if (!(steps > 0)) throw new Error(`Bad length in ${token}`);
    if (name !== 'r') notes.push({ step, midi: noteToMidi(name), steps });
    step += steps;
  }
  return { notes, steps: step };
}

// Chord tones as semitones above the root.
const QUALITIES = {
  maj7: [0, 4, 7, 11],
  maj9: [0, 4, 7, 11, 14],
  m7: [0, 3, 7, 10],
  m9: [0, 3, 7, 10, 14],
  m6: [0, 3, 7, 9],
  7: [0, 4, 7, 10],
  13: [0, 4, 10, 14, 21],
  '7sus4': [0, 5, 7, 10],
  '9sus4': [0, 5, 7, 10, 14],
};

// 'F#m7' -> { root: 6, intervals: [0, 3, 7, 10] }
export function parseChord(symbol) {
  const match = /^([A-G][#b]?)(.*)$/.exec(symbol);
  const intervals = match && QUALITIES[match[2]];
  if (!intervals) throw new Error(`Unknown chord: ${symbol}`);
  return { symbol, root: noteToMidi(`${match[1]}0`) % 12, intervals };
}

// A bar holds one chord, or two chords of half a bar each: 'Dmaj9 Bm7'.
export function chordSegments(bar) {
  const symbols = bar.trim().split(/\s+/);
  const length = STEPS_PER_BAR / symbols.length;
  return symbols.map((symbol, i) => ({ chord: parseChord(symbol), from: i * length, steps: length }));
}

// A close, rootless voicing in the middle register (about F#3 to D5): the bass plays the root.
export function voicing({ root, intervals }) {
  let upper = intervals.filter((i) => i !== 0);
  if (upper.length > 4) upper = upper.filter((i) => i !== 7);
  let base = root;
  while (base + upper[0] < 52) base += 12;
  return upper.map((i) => base + i).map((n) => (n > 74 ? n - 12 : n)).sort((a, b) => a - b);
}

// The root in the bass register, D2 to C#3.
export function bassNote(root) {
  return 38 + ((root - 2 + 12) % 12);
}

// The fifth above the bass note, or the fourth below if that would be too high.
const bassFifth = (note) => (note + 7 <= 50 ? note + 7 : note - 5);

// The highest chord tone at least a minor third below the melody note.
export function harmonyBelow(midi, { root, intervals }) {
  for (let n = midi - 3; n > midi - 12; n--) {
    if (intervals.some((i) => (root + i) % 12 === n % 12)) return n;
  }
  return midi - 3;
}

// --- The tune -------------------------------------------------------------------

const A_START = [
  'r/2 F#5/2 A5/2 F#5/2 E5/3 C#5/3 r/2',
  'D5/2 E5/2 F#5/4 B4/3 A4/3 r/2',
  'r/2 C#5/2 E5/2 C#5/2 A5/3 E5/3 r/2',
  'F#5/4 D5/2 C#5/2 B4/6 r/2',
];
const A_MIDDLE = [
  'r/2 G5/2 F#5/2 E5/2 D5/3 B4/3 r/2',
  'C#5/2 E5/2 F#5/3 G5/3 F#5/2 E5/2 C#5/2',
];

const FORM = [
  {
    name: 'A',
    chords: ['Dmaj9', 'Gmaj9', 'F#m7', 'Bm9', 'Em9', 'A13', 'Dmaj9 Bm7', 'Em9 A7sus4'],
    melody: [...A_START, ...A_MIDDLE, 'D5/3 F#5/3 A5/2 B5/3 A5/3 F#5/2', 'E5/6 r/2 D5/2 E5/2 A4/4'],
  },
  {
    name: "A'",
    chords: ['Dmaj9', 'Gmaj9', 'F#m7', 'Bm9', 'Em9', 'A13', 'F#m7 B7', 'Em9 A7'],
    melody: [
      ...A_START,
      'r/2 B5/2 A5/2 G5/2 F#5/3 E5/3 r/2',
      'F#5/3 E5/3 C#5/2 E5/4 r/4',
      'C#5/3 A4/3 E5/2 D#5/3 F#5/3 A5/2',
      'G5/6 F#5/2 E5/4 C#5/4',
    ],
  },
  {
    name: 'B',
    chords: ['Gmaj9', 'Gm6', 'F#m7', 'B7', 'Em9', 'A9sus4', 'Dmaj9', 'A7sus4 A7'],
    melody: [
      'B5/6 A5/2 F#5/4 D5/4',
      'E5/6 D5/2 Bb4/8',
      'A5/6 F#5/2 E5/4 C#5/4',
      'D#5/4 F#5/4 A5/4 B5/4',
      'B5/6 A5/2 G5/4 F#5/4',
      'E5/6 D5/2 B4/8',
      'F#5/3 A5/3 C#6/2 A5/8',
      'r/4 G5/2 F#5/2 E5/2 C#5/2 A4/4',
    ],
  },
  {
    name: "A''",
    chords: ['Dmaj9', 'Gmaj9', 'F#m7', 'Bm9', 'Em9', 'A13', 'Dmaj9', 'Em9 A7sus4'],
    melody: [...A_START, ...A_MIDDLE, 'D5/3 F#5/3 A5/2 C#6/8', 'B5/4 A5/4 G5/2 E5/2 D5/4'],
  },
];

export const SECTIONS = FORM.map((section) => ({
  name: section.name,
  bars: section.chords.map((chords, i) => ({
    chords: chordSegments(chords),
    melody: parseLine(section.melody[i]),
  })),
}));

export const LOOP_BARS = SECTIONS.length * BARS_PER_SECTION;

// Where a bar of the endless music lies in the form.
export function positionOf(bar) {
  const inLoop = ((bar % LOOP_BARS) + LOOP_BARS) % LOOP_BARS;
  const section = Math.floor(inLoop / BARS_PER_SECTION);
  const index = inLoop % BARS_PER_SECTION;
  return {
    section: SECTIONS[section],
    index,
    pass: Math.floor(bar / LOOP_BARS) % 2,
    data: SECTIONS[section].bars[index],
  };
}

// --- Arrangement ----------------------------------------------------------------

// Strumming patterns: [step, length in steps, velocity]. Offbeats are up-strums.
const STRUM_BOUNCY = [[0, 3, 0.9], [4, 2, 0.55], [6, 2, 0.7], [10, 2, 0.6], [12, 2, 0.75], [14, 2, 0.5]];
const STRUM_LIGHT = [[0, 4, 0.8], [6, 2, 0.6], [10, 4, 0.65]];

// Shaker accents within a beat: the offbeat 8th is the strongest.
const SHAKER_ACCENTS = [0.55, 0.25, 0.85, 0.35];

const CONGA_FIRST = [[6, 'high', 0.6], [7, 'low', 0.35], [10, 'low', 0.6], [14, 'high', 0.5]];
const CONGA_SECOND = [[3, 'high', 0.4], [6, 'high', 0.6], [10, 'low', 0.6], [11, 'low', 0.3], [14, 'high', 0.55], [15, 'high', 0.3]];

// Son clave over two bars (3-2), played only on the second pass through B.
const CLAVE = [[0, 6, 12], [4, 8]];

// Relative loudness of the instrument groups; the graph blends towards these per bar.
const DAY_MIX = { lead: 1, uke: 1, vibes: 1, pad: 0, bass: 1, perc: 1, tone: 6500 };
const NIGHT_MIX = { lead: 0.85, uke: 0, vibes: 1, pad: 1, bass: 0.8, perc: 0.7, tone: 3200 };

const chordAt = (segments, step) => segments.findLast((s) => s.from <= step).chord;

// Everything that sounds in one bar, grouped by 16th step.
export function planBar(bar, { night = false } = {}) {
  const { section, index, pass, data } = positionOf(bar);
  const isB = section.name === 'B';
  const events = [];
  const add = (step, event) => events.push({ step, ...event });

  // Melody.
  const lead = night ? 'vibes' : (isB ? pass === 0 : pass === 1) ? 'kalimba' : 'marimba';
  for (const note of data.melody.notes) {
    add(note.step, { instrument: lead, midi: note.midi, steps: note.steps, velocity: night ? 0.75 : 0.85 });
    // Second pass through B: the kalimba sings a third below the marimba.
    if (!night && isB && pass === 1) {
      const chord = chordAt(data.chords, note.step);
      add(note.step, { instrument: 'kalimba', midi: harmonyBelow(note.midi, chord), steps: note.steps, velocity: 0.45 });
    }
  }

  // Chords.
  for (const segment of data.chords) {
    const notes = voicing(segment.chord);
    if (night) {
      add(segment.from, { instrument: 'pad', notes, steps: segment.steps, velocity: 0.55 });
      continue;
    }
    const pattern = isB === (pass === 0) ? STRUM_LIGHT : STRUM_BOUNCY;
    for (const [step, steps, velocity] of pattern) {
      if (step >= segment.from && step < segment.from + segment.steps) {
        add(step, { instrument: 'uke', notes, steps, velocity, up: step % 4 !== 0 });
      }
    }
    // A soft vibraphone colour every other bar on the second pass through the A parts.
    if (pass === 1 && !isB && index % 2 === 0 && segment.from === 0) {
      add(0, { instrument: 'vibes', notes, steps: 16, velocity: 0.3 });
    }
  }

  // Bass.
  const next = positionOf(bar + 1).data.chords[0].chord;
  const nextRoot = bassNote(next.root);
  for (const segment of data.chords) {
    const root = bassNote(segment.chord.root);
    if (night) {
      add(segment.from, { instrument: 'bass', midi: root, steps: segment.steps - 1, velocity: 0.6 });
      continue;
    }
    const last = segment.from + segment.steps === STEPS_PER_BAR;
    add(segment.from, { instrument: 'bass', midi: root, steps: 3, velocity: 0.9 });
    add(segment.from + 3, { instrument: 'bass', midi: root + 12, steps: 1, velocity: 0.35 });
    if (segment.steps === STEPS_PER_BAR) add(6, { instrument: 'bass', midi: bassFifth(root), steps: 2, velocity: 0.6 });
    if (segment.steps === STEPS_PER_BAR) add(8, { instrument: 'bass', midi: root, steps: 3, velocity: 0.8 });
    if (last) {
      // A chromatic step up into the next chord, or the fifth if the root stays.
      const approach = nextRoot !== root ? nextRoot - 1 : bassFifth(root);
      add(14, { instrument: 'bass', midi: approach, steps: 2, velocity: 0.55 });
    }
  }

  // Percussion.
  if (night) {
    add(4, { instrument: 'shaker', velocity: 0.6 });
    add(12, { instrument: 'shaker', velocity: 0.6 });
  } else {
    for (let step = 0; step < STEPS_PER_BAR; step++) {
      add(step, { instrument: 'shaker', velocity: SHAKER_ACCENTS[step % 4] });
    }
    // The last bar of B leaves out the kick, so the return of A feels lighter.
    if (!(isB && index === BARS_PER_SECTION - 1)) {
      add(0, { instrument: 'kick', velocity: 0.8 });
      add(8, { instrument: 'kick', velocity: 0.6 });
    }
    for (const [step, pitch, velocity] of pass === 0 ? CONGA_FIRST : CONGA_SECOND) {
      add(step, { instrument: 'conga', pitch, velocity });
    }
    if (isB && pass === 1) {
      for (const step of CLAVE[index % 2]) add(step, { instrument: 'block', velocity: 0.5 });
    }
  }

  const byStep = Array.from({ length: STEPS_PER_BAR }, () => []);
  for (const event of events) byStep[event.step].push(event);
  const feel = night ? NIGHT : DAY;
  return { bar, section: section.name, pass, night, bpm: feel.bpm, swing: feel.swing, mix: night ? NIGHT_MIX : DAY_MIX, events, byStep };
}
