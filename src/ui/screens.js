// Full-screen overlays: the title, choosing and creating a profile, the medal collection,
// switching the avatar and the parent gate.
// The parent area (parentArea.js) builds on the shared parts exported here.
import { el, AVATAR_ICONS, ANIMAL_ICONS } from './dom.js';
import { createLanguagePicker } from './languagePicker.js';
import { createSoundButton } from './soundButton.js';
import { closeButton } from './closeButton.js';
import { readable } from './readAloud.js';
import './start.css';
import { AVATARS, MIN_AGE, MAX_AGE, MEDAL_STARS } from '../storage/store.js';

// --- Shared parts of the start screens --------------------------------------
// The start screens lie over the island, which the camera circles slowly
// behind them (src/world/showcase.js). Their look follows the park: wooden
// signs, striped awnings, pennants and cream cards with wooden frames.

// Animals peeking over the title sign: some of the park's grown-ups.
const PEEKING_ANIMALS = ['🦊', '🐻', '🐰', '🦉', '🐝'];
const PENNANT_COUNT = 13;

// A string of pennants across the top of the screen, like over the stands.
function pennants() {
  return el(
    'div',
    { className: 'start-pennants', attrs: { 'aria-hidden': 'true' } },
    Array.from({ length: PENNANT_COUNT }, (_, i) => {
      const flag = el('span', { className: 'start-pennant' });
      // The string sags in the middle, along the curve drawn in start.css.
      const u = (i / (PENNANT_COUNT - 1)) * 2 - 1;
      const sag = Math.sqrt(1 - u * u * 0.85);
      flag.style.setProperty('--i', String(i));
      flag.style.setProperty('--sag', sag.toFixed(3));
      return flag;
    }),
  );
}

// The park's name on a hanging wooden sign, with animals peeking over it.
function titleSign(text, { big = false } = {}) {
  return el('div', { className: `title-sign${big ? ' is-big' : ''}` }, [
    el(
      'div',
      { className: 'title-peekers', attrs: { 'aria-hidden': 'true' } },
      PEEKING_ANIMALS.map((animal, i) => {
        const peeker = el('span', { className: 'title-peeker', text: animal });
        peeker.style.setProperty('--i', String(i));
        return peeker;
      }),
    ),
    readable(el('h1', { className: 'title-plank', text })),
  ]);
}

// A read-aloud button, like the 🔊 in the stand dialog and the mini-games.
function speakButton(t, text, onSpeak) {
  return el('button', {
    className: 'start-speak',
    text: '🔊',
    attrs: { type: 'button', 'aria-label': t('start.readAloud') },
    onClick: () => onSpeak(text),
  });
}

// A question in a little speech bubble, with its read-aloud button. A tap anywhere
// on the bubble reads it, too.
function promptBubble(t, text, onSpeak, tag = 'h2') {
  return readable(el('div', { className: 'start-prompt' }, [el(tag, { text }), speakButton(t, text, onSpeak)]), () => onSpeak(text));
}

// Sound and language on the right; on the left an optional wooden back button, or
// the round ✕ for an overlay that closes (`onClose`).
// Without `onLanguage` the flags are left out.
export function topBar({ t, language, muted, onToggleSound, onLanguage, onBack, onClose, languageLabel = t('hud.language') }) {
  return el('div', { className: 'start-top' }, [
    onClose
      ? closeButton({ label: t('screen.close'), onClick: onClose })
      : onBack
      ? el('button', { className: 'wood-button start-back', text: t('form.back'), attrs: { type: 'button' }, onClick: onBack })
      : el('span'),
    el('div', { className: 'hud-right' }, [
      createSoundButton({ t, muted, onToggle: onToggleSound }),
      onLanguage && createLanguagePicker({ current: language, onChange: onLanguage, label: languageLabel }),
    ]),
  ]);
}

export function startScreen(className, children) {
  return el('div', { className: `screen start-screen ${className}` }, [pennants(), ...children]);
}

// The avatar on a round badge in its own colour (.avatar-girl, …).
export function avatarBadge(avatar, className = 'avatar-badge') {
  return el('span', { className: `${className} avatar-${avatar}`, attrs: { 'aria-hidden': 'true' } }, [
    el('span', { text: AVATAR_ICONS[avatar] }),
  ]);
}

// --- Title -------------------------------------------------------------------

// The first screen after opening the app. Its big play button is the first
// tap, which browsers need before they allow music and the read-aloud voice.
export function renderTitle({ t, language, muted, onToggleSound, onLanguage, onStart }) {
  const play = el('button', { className: 'title-play', attrs: { type: 'button', 'aria-label': t('title.start') }, onClick: onStart }, [
    el('span', { className: 'title-play-icon', attrs: { 'aria-hidden': 'true' } }),
  ]);
  const screen = startScreen('title-screen', [
    topBar({ t, language, muted, onToggleSound, onLanguage }),
    titleSign(t('app.title'), { big: true }),
    el('div', { className: 'title-middle' }, [play, readable(el('p', { className: 'title-hint', text: t('title.start') }))]),
  ]);
  return { node: screen, focus: () => play.focus({ focusVisible: false }) };
}

// --- Choosing a profile --------------------------------------------------------

// `hasMedals(profile)` decides whether the card offers the medal collection;
// `statsOf(profile)` gives the stars and the worn medal of the current avatar.
// Opened from the island, `currentId` marks the child playing ("Das bist du") and
// `onClose` adds the ✕ back to the island.
export function renderProfileList({ profiles, t, language, muted, hasMedals, statsOf, currentId = null, onClose = null, onToggleSound, onSpeak, onLanguage, onChoose, onNew, onDelete, onMedals, onSwitchAvatar, onParents }) {
  const cards = profiles.map((profile, i) => {
    const { stars, medal } = statsOf(profile);
    const isCurrent = profile.id === currentId;
    const card = el('div', { className: `profile-card${isCurrent ? ' is-current' : ''}` }, [
      isCurrent && readable(el('span', { className: 'avatar-current', text: t('avatars.current') }), () => onSpeak(`${t('avatars.current')}, ${profile.name}!`)),
      el('button', {
        className: 'profile-choose',
        attrs: { type: 'button', ...(isCurrent ? { 'aria-label': `${profile.name}, ${t('avatars.current')}` } : {}) },
        onClick: () => onChoose(profile),
      }, [
        el('span', { className: `ticket-awning avatar-${profile.avatar}`, attrs: { 'aria-hidden': 'true' } }),
        avatarBadge(profile.avatar),
        el('span', { className: 'ticket-name', text: profile.name }),
        el('span', { className: 'ticket-stats' }, [
          medal && el('span', { className: 'ticket-medal', text: ANIMAL_ICONS[medal], attrs: { 'aria-label': t(`medal.${medal}`) } }),
          el('span', { className: 'ticket-stars', text: `⭐ ${stars}`, attrs: { 'aria-label': t('profiles.stars', { stars }) } }),
        ]),
      ]),
      hasMedals(profile) &&
        el('button', {
          className: 'profile-medals',
          text: '🏅',
          attrs: { type: 'button', 'aria-label': `${t('medals.title')}: ${profile.name}` },
          onClick: () => onMedals(profile),
        }),
      el('button', {
        className: 'profile-avatar',
        attrs: { type: 'button', 'aria-label': `${t('profiles.switchAvatar')}: ${profile.name}` },
        onClick: () => onSwitchAvatar(profile),
      }, [el('span', { text: '🔄', attrs: { 'aria-hidden': 'true' } }), el('span', { text: t('profiles.switchAvatar') })]),
      el('button', {
        className: 'profile-delete',
        text: '🗑',
        attrs: { type: 'button', 'aria-label': `${t('profiles.delete')}: ${profile.name}` },
        onClick: () => onDelete(profile),
      }),
    ]);
    card.style.setProperty('--i', String(i));
    return card;
  });

  const newCard = el('button', { className: 'profile-card profile-new', attrs: { type: 'button' }, onClick: onNew }, [
    el('span', { className: 'avatar-badge is-new', attrs: { 'aria-hidden': 'true' } }, [el('span', { text: '➕' })]),
    el('span', { className: 'ticket-name', text: t('profiles.new') }),
  ]);
  newCard.style.setProperty('--i', String(cards.length));

  return startScreen('profiles-screen', [
    topBar({ t, language, muted, onToggleSound, onLanguage, onClose }),
    titleSign(t('app.title')),
    promptBubble(t, t('profiles.whoIsPlaying'), onSpeak),
    el('div', { className: 'profile-list' }, [...cards, newCard]),
    // Small and plain at the bottom, behind the parent gate, so children pass it by.
    el('button', { className: 'parents-entry', text: t('profiles.parents'), attrs: { type: 'button' }, onClick: onParents }),
  ]);
}

// The medal collection of a profile's current avatar (GLOSSARY.md: "Medal").
// Earned medals can be tapped to wear; the others show the stars still missing.
// `isClosed(animal)` tells whether the animal's stand is still closed in challenge
// mode: its medal shows a small lock instead of the missing stars.
export function renderMedalCollection({ t, profile, animals, starsOf, isClosed = () => false, worn, muted, onToggleSound, onSpeak, onWear, onBack }) {
  const medals = animals.map((animal, i) => {
    const stars = Math.min(starsOf(animal), MEDAL_STARS);
    const earned = stars >= MEDAL_STARS;
    const isWorn = earned && animal === worn;
    const locked = !earned && isClosed(animal);
    const card = el(
      'button',
      {
        className: `medal-card${earned ? ' is-earned' : ''}${isWorn ? ' is-worn' : ''}${locked ? ' is-locked' : ''}`,
        attrs: { type: 'button', 'aria-pressed': String(isWorn), ...(earned ? {} : { disabled: '' }) },
        onClick: () => onWear(animal),
      },
      [
        el('span', { className: 'medal-disc', attrs: { 'aria-hidden': 'true' }, text: ANIMAL_ICONS[animal] }),
        el('span', { className: 'medal-name', text: t(`medal.${animal}`) }),
        locked
          ? el('span', { className: 'medal-status medal-lock', text: '🔒', attrs: { role: 'img', 'aria-label': t('medals.closed') } })
          : el('span', {
              className: 'medal-status',
              text: isWorn ? t('medals.worn') : earned ? t('medals.wear') : t('medals.missing', { stars, total: MEDAL_STARS }),
            }),
      ],
    );
    card.style.setProperty('--i', String(i));
    return card;
  });

  return startScreen('medals-screen', [
    topBar({ t, muted, onToggleSound, onClose: onBack }),
    el('div', { className: 'medals-heading' }, [avatarBadge(profile.avatar), readable(el('h1', { className: 'title-plank', text: t('medals.title') }))]),
    promptBubble(t, t('medals.hint', { name: profile.name }), onSpeak, 'p'),
    el('div', { className: 'medal-list' }, medals),
  ]);
}

// Choosing another avatar (GLOSSARY.md: "Avatar"). Each avatar shows what it has
// collected for this profile, `progressOf(avatar)` -> { stars, medals }; the
// current one is marked.
export function renderAvatarChooser({ t, profile, progressOf, muted, onToggleSound, onSpeak, onChoose, onBack }) {
  const prompt = `${t('form.avatar')} ${t('avatars.hint')}`;
  let currentButton = null;
  const cards = AVATARS.map((avatar, i) => {
    const { stars, medals } = progressOf(avatar);
    const isCurrent = avatar === profile.avatar;
    const label = [t(`avatar.${avatar}`), isCurrent && t('avatars.current'), t('avatars.starsLabel', { stars }), t('avatars.medalsLabel', { medals })];
    const card = el(
      'button',
      {
        className: `avatar-card${isCurrent ? ' is-current' : ''}`,
        attrs: { type: 'button', 'aria-pressed': String(isCurrent), 'aria-label': label.filter(Boolean).join(', ') },
        onClick: () => onChoose(avatar),
      },
      [
        avatarBadge(avatar),
        el('span', { className: 'avatar-name', text: t(`avatar.${avatar}`) }),
        el('span', { className: 'ticket-stats' }, [
          el('span', { className: 'ticket-stars', text: `⭐ ${stars}` }),
          el('span', { className: 'ticket-stars avatar-medals', text: `🏅 ${medals}` }),
        ]),
        isCurrent && el('span', { className: 'avatar-current', text: t('avatars.current') }),
      ],
    );
    card.style.setProperty('--i', String(i));
    if (isCurrent) currentButton = card;
    return card;
  });

  const screen = startScreen('avatars-screen', [
    topBar({ t, muted, onToggleSound, onClose: onBack }),
    el('div', { className: 'medals-heading' }, [avatarBadge(profile.avatar), readable(el('h1', { className: 'title-plank', text: profile.name }))]),
    readable(el('div', { className: 'start-prompt' }, [
      el('div', {}, [el('h2', { text: t('form.avatar') }), el('p', { className: 'avatars-hint', text: t('avatars.hint') })]),
      speakButton(t, prompt, onSpeak),
    ]), () => onSpeak(prompt)),
    el('div', { className: 'avatar-list' }, cards),
  ]);
  return { node: screen, prompt, focus: () => currentButton?.focus({ focusVisible: false }) };
}

// Before switching to an avatar that starts at 0 stars: says so, with its picture.
export function renderAvatarConfirm({ t, avatar, text, onSpeak, onConfirm, onCancel }) {
  const yes = el('button', { className: 'primary', text: t('avatars.yes'), attrs: { type: 'button' }, onClick: onConfirm });
  const box = el('div', { className: 'modal avatar-confirm', attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-live': 'polite' } }, [
    avatarBadge(avatar),
    readable(el('p', { className: 'avatar-confirm-text', text }), () => onSpeak(text)),
    el('div', { className: 'actions' }, [
      el('button', { text: '🔊', attrs: { type: 'button', 'aria-label': t('start.readAloud') }, onClick: () => onSpeak(text) }),
      el('button', { text: t('form.back'), attrs: { type: 'button' }, onClick: onCancel }),
      yes,
    ]),
  ]);
  return { node: el('div', { className: 'backdrop' }, [box]), focus: () => yes.focus() };
}

function choiceRow(options, { className, itemClass, selected, render, onSelect }) {
  const buttons = options.map((value, i) => {
    const button = el('button', { className: `choice ${itemClass}`, attrs: { type: 'button', 'aria-pressed': 'false' } }, render(value));
    button.style.setProperty('--i', String(i));
    button.addEventListener('click', () => {
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
      onSelect(value);
    });
    if (value === selected) button.setAttribute('aria-pressed', 'true');
    return button;
  });
  return el('div', { className: `choice-row ${className}` }, buttons);
}

// One question of the form on a cream card with a wooden frame.
function formCard(className, heading, onSpeakHeading, t, content) {
  return el('section', { className: `form-card ${className}` }, [
    readable(el('div', { className: 'form-card-head' }, [heading, speakButton(t, heading.textContent, onSpeakHeading)]), () => onSpeakHeading(heading.textContent)),
    ...content,
  ]);
}

// `initial` keeps what was already entered when the form is re-rendered in another language.
export function renderProfileForm({ t, language, initial = {}, canGoBack, muted, onToggleSound, onSpeak, onLanguage, onCreate, onBack }) {
  const draft = { name: initial.name ?? '', age: initial.age ?? null, avatar: initial.avatar ?? null, language };
  const startButton = el('button', { className: 'primary start-go', text: t('form.start'), attrs: { type: 'submit', disabled: '' } });
  const update = () => {
    startButton.disabled = !(draft.name.trim() && draft.age && draft.avatar);
  };

  const nameInput = el('input', { attrs: { type: 'text', maxlength: '20', autocomplete: 'off', id: 'profile-name' } });
  nameInput.value = draft.name;
  nameInput.addEventListener('input', () => {
    draft.name = nameInput.value;
    update();
  });

  const ages = Array.from({ length: MAX_AGE - MIN_AGE + 1 }, (_, i) => MIN_AGE + i);
  const form = el('form', { className: 'screen start-screen form-screen profile-form' }, [
    pennants(),
    topBar({
      t,
      language,
      muted,
      onToggleSound,
      languageLabel: t('form.language'),
      onLanguage: (next) => onLanguage(next, { ...draft }),
      onBack: canGoBack ? onBack : null,
    }),
    titleSign(t('form.title')),
    el('div', { className: 'form-cards' }, [
      formCard('form-name', el('label', { text: t('form.name'), attrs: { for: 'profile-name' } }), onSpeak, t, [nameInput]),
      formCard('form-age', el('p', { className: 'label', text: t('form.age') }), onSpeak, t, [
        choiceRow(ages, {
          className: 'age-row',
          itemClass: 'age-choice',
          selected: draft.age,
          render: (age) => [el('span', { text: String(age) })],
          onSelect: (age) => {
            draft.age = age;
            onSpeak(String(age));
            update();
          },
        }),
      ]),
      formCard('form-avatar', el('p', { className: 'label', text: t('form.avatar') }), onSpeak, t, [
        choiceRow(AVATARS, {
          className: 'avatar-stage',
          itemClass: 'avatar-choice',
          selected: draft.avatar,
          render: (avatar) => [avatarBadge(avatar), el('span', { className: 'avatar-name', text: t(`avatar.${avatar}`) })],
          onSelect: (avatar) => {
            draft.avatar = avatar;
            onSpeak(t(`avatar.${avatar}`));
            update();
          },
        }),
      ]),
    ]),
    el('div', { className: 'actions' }, [startButton]),
  ]);

  update();
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!startButton.disabled) onCreate({ ...draft, name: draft.name.trim() });
  });
  return form;
}

// A multiplication task that young children cannot solve, guarding what is only for
// grown-ups: deleting a profile and the parent area. `message` says what follows,
// `confirmText` names the button; `danger` paints it red.
export function renderParentGate({ t, message, confirmText, danger = false, onConfirm, onCancel, random = Math.random }) {
  const a = 6 + Math.floor(random() * 4);
  const b = 6 + Math.floor(random() * 4);
  const input = el('input', { attrs: { type: 'number', inputmode: 'numeric', id: 'parent-answer' } });
  const error = el('p', { className: 'error', attrs: { 'aria-live': 'polite' } });

  const form = el('form', { className: 'modal' }, [
    el('h2', { text: t('parentGate.title') }),
    el('p', { text: message }),
    el('label', { text: t('parentGate.question', { a, b }), attrs: { for: 'parent-answer' } }),
    input,
    error,
    el('div', { className: 'actions' }, [
      el('button', { text: t('parentGate.cancel'), attrs: { type: 'button' }, onClick: onCancel }),
      el('button', { className: danger ? 'danger' : 'primary', text: confirmText, attrs: { type: 'submit' } }),
    ]),
  ]);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (Number(input.value) === a * b) {
      onConfirm();
    } else {
      error.textContent = t('parentGate.wrong');
      input.value = '';
      input.focus();
    }
  });
  return { node: el('div', { className: 'backdrop' }, [form]), focus: () => input.focus() };
}
