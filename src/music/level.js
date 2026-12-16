// When the music plays and how loud: pure rules, so they can be tested.

// Level while the read-aloud voice speaks, relative to the normal level.
export const DUCKED = 0.35;
// Level on the start screens (choosing or creating a profile): softer than on the island.
export const MENU = 0.6;

// Target level from 0 (silent) to 1 (normal background level).
export function musicTarget({ unlocked, muted, active, visible, speaking, menu = false }) {
  if (!unlocked || muted || !active || !visible) return 0;
  if (speaking) return DUCKED;
  return menu ? MENU : 1;
}

// Time constant (s) of the fade from one level to another; a fade is nearly
// done after three time constants.
export function fadeConstant(from, to, { muted = false } = {}) {
  if (muted) return 0.05;
  if (to === 0) return 0.35;
  if (to < from) return 0.12;
  if (from === 0) return 0.8;
  return 0.5;
}

// Bar to continue with after a pause: the start of the next 4-bar phrase,
// so the melody never resumes in the middle of a phrase.
export function resumeBar(stoppedAt) {
  return Math.ceil(stoppedAt / 4) * 4;
}
