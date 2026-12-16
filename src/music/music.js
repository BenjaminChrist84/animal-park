// Background music on the island. It shares the AudioContext and the mute
// switch with the sound effects, starts only after a first tap or key press
// (browser autoplay rules), fades out during mini-games and in hidden tabs,
// and gets quieter while the read-aloud voice speaks.

import { createMusicGraph } from './instruments.js';
import { planBar } from './score.js';
import { createTransport } from './transport.js';
import { fadeConstant, musicTarget, resumeBar } from './level.js';

// How often the scheduler looks ahead (ms). The transport schedules 0.2 s ahead.
const TICK_MS = 40;

export function createMusic({ sound, isSpeaking = () => false, isNight = () => false }) {
  const state = { unlocked: false, active: false, visible: true, speaking: false };
  const transport = createTransport();
  let graph = null;
  let level = 0;
  let timer = null;
  let stopAt = Infinity;
  let nextBar = 0;

  function ensureGraph() {
    if (graph) return graph;
    const ctx = sound.context();
    if (ctx) graph = createMusicGraph(ctx);
    return graph;
  }

  function tick() {
    const ctx = graph.context;
    const speaking = Boolean(isSpeaking());
    if (speaking !== state.speaking) {
      state.speaking = speaking;
      refresh();
    }
    if (ctx.currentTime >= stopAt) {
      // Faded out: stop scheduling until the music is wanted again.
      nextBar = resumeBar(transport.bar);
      transport.stop();
      clearInterval(timer);
      timer = null;
      stopAt = Infinity;
      return;
    }
    const night = Boolean(isNight());
    for (const step of transport.advance(ctx.currentTime, (bar) => planBar(bar, { night }))) graph.playStep(step);
  }

  function refresh() {
    const muted = sound.muted;
    const target = musicTarget({ ...state, muted });
    if (target === level) return;
    if (target > 0 && !ensureGraph()) return;
    const from = level;
    level = target;
    if (!graph) return;

    const ctx = graph.context;
    if (ctx.state === 'suspended') ctx.resume();
    const timeConstant = fadeConstant(from, target, { muted });
    graph.fadeTo(target, timeConstant);
    if (target === 0) {
      stopAt = ctx.currentTime + timeConstant * 5;
      return;
    }
    stopAt = Infinity;
    if (!transport.running) transport.start(ctx.currentTime + 0.1, nextBar);
    timer ??= setInterval(tick, TICK_MS);
    tick();
  }

  sound.onMutedChange(refresh);

  return {
    // Call from a user gesture: only then may browsers start audio.
    unlock() {
      state.unlocked = true;
      refresh();
    },
    // True while the child is on the island (not in a mini-game or a menu).
    setActive(active) {
      state.active = active;
      refresh();
    },
    setVisible(visible) {
      state.visible = visible;
      // A tablet may have suspended the audio while the app was in the background.
      if (visible && graph?.context.state === 'suspended') graph.context.resume();
      refresh();
    },
    get playing() {
      return level > 0;
    },
  };
}
