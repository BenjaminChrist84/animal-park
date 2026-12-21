// Short sound effects made with the Web Audio API, so no audio files are needed.
// Muting is stored per device, not per profile. The background music
// (src/music/) shares this AudioContext and this mute switch.

const MUTED_KEY = 'animal-park/muted';

export function createSound(storage = globalThis.localStorage) {
  let context = null;
  let muted = storage.getItem(MUTED_KEY) === 'true';
  const listeners = new Set();

  function audio() {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return null;
    context ??= new AudioContext();
    if (context.state === 'suspended') context.resume();
    return context;
  }

  // Plays a sequence of notes: [frequency in Hz, start in s, duration in s].
  function play(notes, type = 'sine', volume = 0.2) {
    if (muted) return;
    const ctx = audio();
    if (!ctx) return;
    for (const [frequency, start, duration] of notes) {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      const at = ctx.currentTime + start;
      gain.gain.setValueAtTime(volume, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + duration);
      oscillator.connect(gain).connect(ctx.destination);
      oscillator.start(at);
      oscillator.stop(at + duration);
    }
  }

  // One soft, wooden tone like a marimba bar: a round fundamental with a quick
  // attack and a short, bright overtone. Used for the frog's tunes.
  function mallet(frequency, duration, volume = 0.28) {
    if (muted) return;
    const ctx = audio();
    if (!ctx) return;
    const at = ctx.currentTime + 0.01;
    for (const [ratio, peak, decay] of [[1, volume, duration], [3.98, volume * 0.18, 0.09], [2, volume * 0.12, duration * 0.5]]) {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency * ratio;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(peak, at + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.006 + decay);
      oscillator.connect(gain).connect(ctx.destination);
      oscillator.start(at);
      oscillator.stop(at + decay + 0.03);
    }
  }

  // A firework rocket: a soft rising "pfff" of filtered noise, then a round
  // "plopp" as it bursts after `rise` seconds (fireworks.js).
  let noise = null;
  function firework(rise = 0.6, volume = 0.12) {
    if (muted) return;
    const ctx = audio();
    if (!ctx) return;
    if (!noise) {
      noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.8), ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const at = ctx.currentTime + 0.01;
    const hiss = ctx.createBufferSource();
    hiss.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(500, at);
    filter.frequency.exponentialRampToValueAtTime(2600, at + rise);
    const hissGain = ctx.createGain();
    hissGain.gain.setValueAtTime(0.0001, at);
    hissGain.gain.exponentialRampToValueAtTime(volume * 0.7, at + rise * 0.6);
    hissGain.gain.exponentialRampToValueAtTime(0.0001, at + rise);
    hiss.connect(filter).connect(hissGain).connect(ctx.destination);
    hiss.start(at);
    hiss.stop(at + rise + 0.02);

    const pop = ctx.createOscillator();
    const popGain = ctx.createGain();
    pop.type = 'sine';
    pop.frequency.setValueAtTime(520, at + rise);
    pop.frequency.exponentialRampToValueAtTime(140, at + rise + 0.14);
    popGain.gain.setValueAtTime(0.0001, at + rise);
    popGain.gain.linearRampToValueAtTime(volume * 2, at + rise + 0.008);
    popGain.gain.exponentialRampToValueAtTime(0.0001, at + rise + 0.22);
    pop.connect(popGain).connect(ctx.destination);
    pop.start(at + rise);
    pop.stop(at + rise + 0.25);
  }

  // A short cheer, "hooray!": a rising swish of filtered noise like a crowd's
  // "yay", over a bright two-chord "ta-daa". For a good round when all stars are
  // already collected, instead of the star sound.
  function cheer(volume = 0.1) {
    if (muted) return;
    const ctx = audio();
    if (!ctx) return;
    const at = ctx.currentTime + 0.01;
    const length = 0.7;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * length), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const yay = ctx.createBufferSource();
    yay.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 3;
    filter.frequency.setValueAtTime(700, at);
    filter.frequency.exponentialRampToValueAtTime(1600, at + 0.25);
    filter.frequency.exponentialRampToValueAtTime(1100, at + length);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume * 1.6, at + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    yay.connect(filter).connect(gain).connect(ctx.destination);
    yay.start(at);
    yay.stop(at + length);
    play([
      [784, 0, 0.12], [988, 0, 0.12], [1175, 0, 0.12],
      [1047, 0.14, 0.5], [1319, 0.14, 0.5], [1568, 0.14, 0.5],
    ], 'triangle', volume);
  }

  return {
    get muted() {
      return muted;
    },
    toggleMuted() {
      muted = !muted;
      storage.setItem(MUTED_KEY, String(muted));
      for (const listener of listeners) listener(muted);
      return muted;
    },
    onMutedChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    // The shared AudioContext, created on first use; null without Web Audio.
    context: audio,
    // Call from a user gesture once, so browsers allow audio later.
    unlock() {
      if (!muted) audio();
    },
    correct: () => play([[660, 0, 0.12], [880, 0.1, 0.2]]),
    wrong: () => play([[330, 0, 0.18], [262, 0.15, 0.25]], 'triangle', 0.15),
    // A soft, short knock: "that does not go", not a mistake.
    blocked: () => play([[196, 0, 0.08], [196, 0.1, 0.08]], 'sine', 0.12),
    star: () => play([[523, 0, 0.15], [659, 0.12, 0.15], [784, 0.24, 0.15], [1047, 0.36, 0.35]]),
    cheer: () => cheer(),
    medal: () => play([[523, 0, 0.2], [659, 0.15, 0.2], [784, 0.3, 0.2], [1047, 0.45, 0.2], [784, 0.6, 0.15], [1047, 0.75, 0.5]]),
    // The rabbit's jump-and-run: short square-wave blips, like an old game console.
    jump: () => play([[392, 0, 0.05], [523, 0.03, 0.05], [698, 0.06, 0.07]], 'square', 0.05),
    carrot: () => play([[988, 0, 0.06], [1319, 0.05, 0.12]], 'square', 0.05),
    checkpoint: () => play([[523, 0, 0.08], [659, 0.07, 0.08], [784, 0.14, 0.08], [1047, 0.21, 0.18]], 'square', 0.05),
    ouch: () => play([[440, 0, 0.08], [330, 0.07, 0.08], [220, 0.14, 0.18]], 'square', 0.06),
    // A tone of the frog's tune game, at `frequency` Hz.
    note: (frequency, duration = 0.6) => mallet(frequency, duration),
    // A small firework rocket going up and bursting.
    firework: () => firework(),
    goal: () => play([[523, 0, 0.1], [659, 0.1, 0.1], [784, 0.2, 0.1], [1047, 0.3, 0.12], [784, 0.42, 0.08], [1047, 0.5, 0.35]], 'square', 0.06),
  };
}
