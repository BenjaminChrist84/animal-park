// Overlays shown while walking on the island: the HUD and the stand dialog.
import { el, AVATAR_ICONS, ANIMAL_ICONS } from './dom.js';
import { createLanguagePicker } from './languagePicker.js';
import { createSoundButton } from './soundButton.js';
import { readable } from './readAloud.js';

// During a mini-game only the sound button is shown: the language may not change then.
// `next` is the next stand that opens in challenge mode and the stars still missing
// for it ({ animal, stars }), or null when nothing is closed; a tap reads it out.
// A tap on the name badge opens the avatar chooser, which also leads to the profile list.
export function renderHud({ profile, t, inGame, next = null, muted, onSwitchAvatar, onSwitchProfile, onLanguage, onToggleSound, onSpeakNext }) {
  const soundButton = createSoundButton({ t, muted, onToggle: onToggleSound });
  if (inGame) return el('div', { className: 'hud hud-in-game' }, [soundButton]);

  const nextText = next && t('hud.nextStand', { stars: next.stars });
  return el('div', { className: 'hud' }, [
    el('div', { className: 'hud-left' }, [
      el(
        'button',
        { className: 'hud-profile', attrs: { type: 'button', title: t('profiles.switchAvatar'), 'aria-label': `${t('profiles.switchAvatar')}: ${profile.name}` }, onClick: onSwitchAvatar },
        [el('span', { className: 'profile-icon', text: AVATAR_ICONS[profile.avatar] }), el('span', { text: profile.name })],
      ),
      // Back to the list of children, e.g. when a brother or sister takes a turn.
      el('button', {
        className: 'hud-switch-profile',
        text: '👥',
        attrs: { type: 'button', title: t('hud.switchProfile'), 'aria-label': t('hud.switchProfile') },
        onClick: onSwitchProfile,
      }),
      next &&
        el(
          'button',
          {
            className: 'hud-next-stand',
            attrs: { type: 'button', 'aria-label': `${t(`animal.${next.animal}`)}: ${nextText}` },
            onClick: () => onSpeakNext(next),
          },
          [el('span', { className: 'hud-next-animal', text: ANIMAL_ICONS[next.animal], attrs: { 'aria-hidden': 'true' } }), el('span', { text: nextText })],
        ),
    ]),
    el('div', { className: 'hud-right' }, [
      soundButton,
      createLanguagePicker({ current: profile.language, onChange: onLanguage, label: t('hud.language') }),
    ]),
  ]);
}

// At a closed stand (`sleeping`) the animal sleeps and there is no "Play" button
// (`onPlay` is null).
export function renderStandDialog({ animal, text, t, sleeping = false, onRepeat, onPlay, onBye }) {
  return el('div', { className: `dialog${sleeping ? ' is-sleeping' : ''}`, attrs: { role: 'dialog', 'aria-live': 'polite' } }, [
    el('div', { className: 'dialog-animal', text: ANIMAL_ICONS[animal] }, sleeping ? [el('span', { className: 'dialog-zzz', text: 'z z z', attrs: { 'aria-hidden': 'true' } })] : []),
    readable(el('p', { className: 'dialog-text', text }), onRepeat),
    el('div', { className: 'actions' }, [
      el('button', { text: '🔊', attrs: { type: 'button', 'aria-label': t('stand.repeat') }, onClick: onRepeat }),
      el('button', { className: onPlay ? '' : 'primary', text: t('stand.bye'), attrs: { type: 'button' }, onClick: onBye }),
      onPlay && el('button', { className: 'primary', text: t('stand.play'), attrs: { type: 'button' }, onClick: onPlay }),
    ]),
  ]);
}
