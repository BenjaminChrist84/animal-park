// Overlays shown while walking on the island: the HUD and the stand dialog.
import { el, AVATAR_ICONS, ANIMAL_ICONS } from './dom.js';
import { createLanguagePicker } from './languagePicker.js';

// During a mini-game only the sound button is shown: the language may not change then.
export function renderHud({ profile, t, inGame, muted, onSwitchProfile, onLanguage, onToggleSound }) {
  const soundButton = el('button', {
    className: 'hud-sound',
    text: muted ? '🔇' : '🔊',
    attrs: { type: 'button', 'aria-label': t('hud.sound'), 'aria-pressed': String(!muted) },
    onClick: onToggleSound,
  });
  if (inGame) return el('div', { className: 'hud hud-in-game' }, [soundButton]);

  return el('div', { className: 'hud' }, [
    el(
      'button',
      { className: 'hud-profile', attrs: { type: 'button', title: t('hud.switchProfile') }, onClick: onSwitchProfile },
      [el('span', { className: 'profile-icon', text: AVATAR_ICONS[profile.avatar] }), el('span', { text: profile.name })],
    ),
    el('div', { className: 'hud-right' }, [
      soundButton,
      createLanguagePicker({ current: profile.language, onChange: onLanguage, label: t('hud.language') }),
    ]),
  ]);
}

export function renderStandDialog({ animal, text, t, onRepeat, onPlay, onBye }) {
  return el('div', { className: 'dialog', attrs: { role: 'dialog', 'aria-live': 'polite' } }, [
    el('div', { className: 'dialog-animal', text: ANIMAL_ICONS[animal] }),
    el('p', { className: 'dialog-text', text }),
    el('div', { className: 'actions' }, [
      el('button', { text: '🔊', attrs: { type: 'button', 'aria-label': t('stand.repeat') }, onClick: onRepeat }),
      el('button', { text: t('stand.bye'), attrs: { type: 'button' }, onClick: onBye }),
      el('button', { className: 'primary', text: t('stand.play'), attrs: { type: 'button' }, onClick: onPlay }),
    ]),
  ]);
}
