// The music's instruments, synthesized with the Web Audio API, and the gentle
// mixing chain behind them (room, echo, low-pass, compressor, fade).
// Works with a real AudioContext and with an OfflineAudioContext.

import { midiToFrequency } from './score.js';

// Level into the compressor, and the background level after it: clearly
// below the sound effects and the read-aloud voice.
const DRIVE = 0.5;
const VOLUME = 0.3;
// How quickly the instrument groups follow the day or night mix (s).
const MIX_BLEND = 1.2;

// A small seeded random generator, so the noise and the room sound the same every time.
function seededRandom(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function noiseBuffer(ctx, seconds, random) {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1;
  return buffer;
}

// A soft, warm room: decaying stereo noise for the convolver.
function roomImpulse(ctx, seconds, random) {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      const t = i / length;
      data[i] = (random() * 2 - 1) * (1 - t) ** 3 * 0.5;
    }
  }
  return buffer;
}

export function createMusicGraph(ctx, { destination = ctx.destination } = {}) {
  const random = seededRandom(7);
  const node = (create, params = {}) => Object.assign(create.call(ctx), params);
  const gainNode = (value) => {
    const g = ctx.createGain();
    g.gain.value = value;
    return g;
  };
  const filter = (type, frequency, Q = 0.7) => {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = Q;
    return f;
  };

  // Master chain: mix -> low-pass -> compressor -> level (fades) -> speakers.
  const level = gainNode(0);
  level.connect(gainNode(VOLUME)).connect(destination);
  const compressor = node(ctx.createDynamicsCompressor);
  compressor.threshold.value = -22;
  compressor.knee.value = 12;
  compressor.ratio.value = 3;
  compressor.attack.value = 0.01;
  compressor.release.value = 0.3;
  compressor.connect(level);
  const tone = filter('lowpass', 6500, 0.5);
  tone.connect(compressor);
  const mix = gainNode(DRIVE);
  mix.connect(tone);

  // Room and a soft dotted-8th echo for the melody and the chords.
  const reverb = node(ctx.createConvolver);
  reverb.buffer = roomImpulse(ctx, 2.2, random);
  const reverbSend = gainNode(0.3);
  reverbSend.connect(reverb).connect(mix);
  const delay = ctx.createDelay(2);
  delay.delayTime.value = 0.45;
  const feedback = gainNode(0.28);
  const echoTone = filter('lowpass', 2200);
  delay.connect(echoTone).connect(feedback).connect(delay);
  const echoReturn = gainNode(0.35);
  echoTone.connect(echoReturn).connect(mix);
  const delaySend = gainNode(0.5);
  delaySend.connect(delay);

  // Instrument groups.
  const bus = (send = false) => {
    const g = gainNode(1);
    g.connect(mix);
    if (send) {
      g.connect(reverbSend);
      g.connect(delaySend);
    }
    return g;
  };
  const buses = { lead: bus(true), uke: bus(true), vibes: bus(true), pad: bus(), bass: bus(), perc: bus() };
  buses.pad.gain.value = 0;
  buses.pad.disconnect();
  buses.pad.connect(filter('lowpass', 1100)).connect(mix);
  buses.pad.connect(reverbSend);
  const bassTone = filter('lowpass', 650);
  bassTone.connect(buses.bass);
  const shakerTone = filter('bandpass', 7500, 0.8);
  shakerTone.connect(buses.perc);
  // The vibraphone's gentle tremolo.
  const tremolo = gainNode(0.8);
  tremolo.connect(buses.vibes);
  const lfo = node(ctx.createOscillator);
  lfo.frequency.value = 4.5;
  const lfoDepth = gainNode(0.2);
  lfo.connect(lfoDepth).connect(tremolo.gain);
  lfo.start();

  const noise = noiseBuffer(ctx, 1, random);

  // One oscillator with a percussive envelope: quick attack, exponential decay.
  function partial(out, type, frequency, time, peak, decay, attack = 0.004) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = frequency;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(peak, time + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, time + attack + decay);
    osc.connect(env).connect(out);
    osc.start(time);
    osc.stop(time + attack + decay + 0.02);
    return osc;
  }

  const voices = {
    // Wooden bars: a round fundamental and a short, bright fourth partial.
    marimba(e, time) {
      const f = midiToFrequency(e.midi);
      const decay = Math.min(1, Math.max(0.35, 1.25 - f / 900));
      partial(buses.lead, 'sine', f, time, 0.36 * e.velocity, decay);
      partial(buses.lead, 'sine', f * 3.98, time, 0.08 * e.velocity, 0.08, 0.002);
    },
    // A thumb piano: longer ring and a slightly out-of-tune metallic ping.
    kalimba(e, time) {
      const f = midiToFrequency(e.midi);
      partial(buses.lead, 'sine', f, time, 0.33 * e.velocity, 1.5);
      partial(buses.lead, 'triangle', f, time, 0.1 * e.velocity, 0.25);
      partial(buses.lead, 'sine', f * 5.4, time, 0.035 * e.velocity, 0.1, 0.002);
    },
    // A soft vibraphone: the tremolo sits on its bus.
    vibes(e, time, length) {
      const notes = e.notes ?? [e.midi];
      const peak = (e.notes ? 0.14 : 0.26) * e.velocity;
      for (const midi of notes) {
        const f = midiToFrequency(midi);
        partial(tremolo, 'sine', f, time, peak, Math.max(1.2, Math.min(3, length + 0.8)), 0.006);
        partial(tremolo, 'sine', f * 4, time, peak * 0.12, 0.3, 0.003);
      }
    },
    // A ukulele-like pluck, strummed down on beats and up on offbeats.
    uke(e, time, length) {
      const order = e.up ? [...e.notes].reverse() : e.notes;
      order.forEach((midi, i) => {
        const at = time + i * 0.014;
        const f = midiToFrequency(midi);
        const brightness = filter('lowpass', 2600);
        brightness.frequency.setValueAtTime(2600, at);
        brightness.frequency.exponentialRampToValueAtTime(700, at + 0.3);
        brightness.connect(buses.uke);
        const peak = 0.075 * e.velocity * (e.up ? 0.8 : 1);
        partial(brightness, 'triangle', f, at, peak, Math.min(0.9, length + 0.25));
        partial(brightness, 'sawtooth', f, at, peak * 0.35, 0.15);
      });
    },
    // Warm, slow chords for the night.
    pad(e, time, length) {
      for (const midi of e.notes) {
        for (const detune of [-7, 7]) {
          const osc = ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.value = midiToFrequency(midi);
          osc.detune.value = detune;
          const env = ctx.createGain();
          const peak = 0.035 * e.velocity;
          env.gain.setValueAtTime(0, time);
          env.gain.linearRampToValueAtTime(peak, time + 0.8);
          env.gain.setValueAtTime(peak, time + length);
          env.gain.linearRampToValueAtTime(0, time + length + 1.2);
          osc.connect(env).connect(buses.pad);
          osc.start(time);
          osc.stop(time + length + 1.25);
        }
      }
    },
    // A round, plucked bass.
    bass(e, time, length) {
      const f = midiToFrequency(e.midi);
      const end = time + length + 0.06;
      for (const [type, amount] of [['triangle', 0.16], ['sine', 0.11]]) {
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.value = f;
        const env = ctx.createGain();
        const peak = amount * e.velocity;
        env.gain.setValueAtTime(0, time);
        env.gain.linearRampToValueAtTime(peak, time + 0.008);
        env.gain.setTargetAtTime(peak * 0.4, time + 0.008, 0.15);
        env.gain.setTargetAtTime(0, time + length, 0.025);
        osc.connect(env).connect(bassTone);
        osc.start(time);
        osc.stop(end + 0.1);
      }
    },
    shaker(e, time) {
      const source = ctx.createBufferSource();
      source.buffer = noise;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0, time);
      env.gain.linearRampToValueAtTime(0.16 * e.velocity, time + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.07);
      source.connect(env).connect(shakerTone);
      source.start(time, random() * 0.9, 0.08);
    },
    // A soft thump, felt more than heard.
    kick(e, time) {
      const osc = partial(buses.perc, 'sine', 110, time, 0.35 * e.velocity, 0.28, 0.003);
      osc.frequency.setValueAtTime(110, time);
      osc.frequency.exponentialRampToValueAtTime(48, time + 0.12);
    },
    // Hand drum: a short tone with a little pitch drop.
    conga(e, time) {
      const f = e.pitch === 'high' ? 340 : 245;
      const osc = partial(buses.perc, 'sine', f, time, 0.21 * e.velocity, 0.17, 0.002);
      osc.frequency.setValueAtTime(f * 1.2, time);
      osc.frequency.exponentialRampToValueAtTime(f, time + 0.025);
    },
    // Clave-like wood block.
    block(e, time) {
      partial(buses.perc, 'sine', 1900, time, 0.09 * e.velocity, 0.05, 0.001);
      partial(buses.perc, 'sine', 2950, time, 0.03 * e.velocity, 0.03, 0.001);
    },
  };

  function applyMix(mixLevels, time) {
    for (const name of Object.keys(buses)) buses[name].gain.setTargetAtTime(mixLevels[name], time, MIX_BLEND);
    tone.frequency.setTargetAtTime(mixLevels.tone, time, MIX_BLEND);
  }

  return {
    context: ctx,

    // Plays one step that the transport returned.
    playStep({ step, time, stepDuration, plan }) {
      if (step === 0) applyMix(plan.mix, time);
      for (const event of plan.byStep[step]) voices[event.instrument](event, time, (event.steps ?? 1) * stepDuration);
    },

    // Fades the whole music towards a level (0..1) with the given time constant.
    fadeTo(target, timeConstant) {
      const now = ctx.currentTime;
      level.gain.cancelScheduledValues(now);
      level.gain.setTargetAtTime(target, now, timeConstant);
    },
  };
}
