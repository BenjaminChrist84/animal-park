import { describe, expect, it } from 'vitest';
import {
  LOOP_BARS, SECTIONS, STEPS_PER_BAR, bassNote, chordSegments, harmonyBelow, noteToMidi, parseChord, parseLine,
  planBar, positionOf, voicing,
} from './score.js';

describe('notes and chords', () => {
  it('turns note names into MIDI numbers', () => {
    expect(noteToMidi('A4')).toBe(69);
    expect(noteToMidi('C4')).toBe(60);
    expect(noteToMidi('F#5')).toBe(78);
    expect(noteToMidi('Bb4')).toBe(70);
    expect(() => noteToMidi('H2')).toThrow();
  });

  it('reads a bar of melody with rests', () => {
    const { notes, steps } = parseLine('r/2 F#5/2 A5/4 r/8');
    expect(steps).toBe(16);
    expect(notes).toEqual([
      { step: 2, midi: 78, steps: 2 },
      { step: 4, midi: 81, steps: 4 },
    ]);
  });

  it('reads jazzy chord symbols', () => {
    expect(parseChord('F#m7')).toMatchObject({ root: 6, intervals: [0, 3, 7, 10] });
    expect(parseChord('Bb7').root).toBe(10);
    expect(() => parseChord('Dfoo')).toThrow();
  });

  it('splits a bar into half-bar chords', () => {
    const [first, second] = chordSegments('Dmaj9 Bm7');
    expect(first).toMatchObject({ from: 0, steps: 8 });
    expect(second).toMatchObject({ from: 8, steps: 8 });
    expect(second.chord.symbol).toBe('Bm7');
  });

  it('voices chords without the root in the middle register', () => {
    for (const section of SECTIONS) {
      for (const bar of section.bars) {
        for (const { chord } of bar.chords) {
          const notes = voicing(chord);
          expect(notes.length).toBeGreaterThanOrEqual(3);
          expect(Math.min(...notes)).toBeGreaterThanOrEqual(52);
          expect(Math.max(...notes)).toBeLessThanOrEqual(74);
        }
      }
    }
    expect(voicing(parseChord('Dmaj9'))).toEqual([54, 57, 61, 64]); // F#3 A3 C#4 E4
  });

  it('keeps the bass between D2 and C#3', () => {
    for (let root = 0; root < 12; root++) {
      expect(bassNote(root) % 12).toBe(root);
      expect(bassNote(root)).toBeGreaterThanOrEqual(38);
      expect(bassNote(root)).toBeLessThan(50);
    }
  });

  it('finds a chord tone a third or so below the melody', () => {
    const g = parseChord('Gmaj9');
    expect(harmonyBelow(noteToMidi('B5'), g)).toBe(noteToMidi('G5'));
    expect(harmonyBelow(noteToMidi('A5'), g)).toBe(noteToMidi('F#5'));
  });
});

describe('the tune', () => {
  it('has four sections of eight full bars, about 77 seconds by day', () => {
    expect(SECTIONS.map((s) => s.name)).toEqual(['A', "A'", 'B', "A''"]);
    expect(LOOP_BARS).toBe(32);
    for (const section of SECTIONS) {
      expect(section.bars).toHaveLength(8);
      for (const bar of section.bars) expect(bar.melody.steps).toBe(STEPS_PER_BAR);
    }
    const seconds = (LOOP_BARS * 4 * 60) / planBar(0).bpm;
    expect(seconds).toBeCloseTo(76.8);
  });

  it('keeps the melody in a friendly range', () => {
    for (const section of SECTIONS) {
      for (const bar of section.bars) {
        for (const note of bar.melody.notes) {
          expect(note.midi).toBeGreaterThanOrEqual(noteToMidi('A4'));
          expect(note.midi).toBeLessThanOrEqual(noteToMidi('C#6'));
        }
      }
    }
  });

  it('loops forever and alternates two passes', () => {
    expect(positionOf(0).section.name).toBe('A');
    expect(positionOf(16).section.name).toBe('B');
    expect(positionOf(LOOP_BARS).pass).toBe(1);
    expect(positionOf(2 * LOOP_BARS).pass).toBe(0);
    expect(positionOf(LOOP_BARS + 5).data).toBe(positionOf(5).data);
  });
});

describe('planBar', () => {
  const instruments = (plan) => new Set(plan.events.map((e) => e.instrument));

  it('groups every event under its step', () => {
    const plan = planBar(3);
    expect(plan.byStep).toHaveLength(16);
    expect(plan.byStep.flat()).toHaveLength(plan.events.length);
    for (const [step, events] of plan.byStep.entries()) for (const e of events) expect(e.step).toBe(step);
  });

  it('changes the lead instrument between the passes', () => {
    const lead = (plan) => plan.events.find((e) => e.instrument === 'marimba' || e.instrument === 'kalimba')?.instrument;
    expect(lead(planBar(0))).toBe('marimba');
    expect(lead(planBar(LOOP_BARS))).toBe('kalimba');
    expect(lead(planBar(16))).toBe('kalimba');
    expect(lead(planBar(LOOP_BARS + 16))).toBe('marimba');
  });

  it('adds the clave only on the second pass through B', () => {
    expect(instruments(planBar(16)).has('block')).toBe(false);
    expect(instruments(planBar(LOOP_BARS + 16)).has('block')).toBe(true);
  });

  it('plays slower and softer at night: pad instead of strums, no drums', () => {
    const day = planBar(4);
    const night = planBar(4, { night: true });
    expect(night.bpm).toBeLessThan(day.bpm);
    expect(instruments(day)).toEqual(new Set(['marimba', 'uke', 'bass', 'shaker', 'kick', 'conga']));
    expect(instruments(night)).toEqual(new Set(['vibes', 'pad', 'bass', 'shaker']));
    expect(night.mix.tone).toBeLessThan(day.mix.tone);
  });

  it('walks the bass up into the next chord', () => {
    // Bar 1 (Gmaj9) leads into F#m7: the last bass note is F, a semitone below F#.
    const last = planBar(1).events.filter((e) => e.instrument === 'bass').at(-1);
    expect(last.step).toBe(14);
    expect(last.midi % 12).toBe(5);
  });
});
