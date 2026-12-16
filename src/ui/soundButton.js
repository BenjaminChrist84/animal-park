// The one mute button for sound effects and music (src/sound.js), used on the
// island and on the start screens. `onToggle` switches the sound and returns
// the new muted state; the button then updates itself.
import { el } from './dom.js';

export function createSoundButton({ t, muted, onToggle }) {
  const button = el('button', { className: 'hud-sound', attrs: { type: 'button', 'aria-label': t('hud.sound') } });
  const render = (isMuted) => {
    button.textContent = isMuted ? '🔇' : '🔊';
    button.setAttribute('aria-pressed', String(!isMuted));
  };
  button.addEventListener('click', () => {
    const next = onToggle();
    if (typeof next === 'boolean') render(next);
  });
  render(muted);
  return button;
}
