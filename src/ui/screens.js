// Full-screen overlays: choosing a profile, creating one, and the parent gate.
import { el, AVATAR_ICONS } from './dom.js';
import { createLanguagePicker } from './languagePicker.js';
import { AVATARS, MIN_AGE, MAX_AGE } from '../storage/store.js';

export function renderProfileList({ profiles, t, language, onLanguage, onChoose, onNew, onDelete }) {
  const cards = profiles.map((profile) =>
    el('div', { className: 'profile-card' }, [
      el(
        'button',
        { className: 'profile-choose', attrs: { type: 'button' }, onClick: () => onChoose(profile) },
        [el('span', { className: 'profile-icon', text: AVATAR_ICONS[profile.avatar] }), el('span', { text: profile.name })],
      ),
      el('button', {
        className: 'profile-delete',
        text: '🗑',
        attrs: { type: 'button', 'aria-label': `${t('profiles.delete')}: ${profile.name}` },
        onClick: () => onDelete(profile),
      }),
    ]),
  );

  return el('div', { className: 'screen' }, [
    createLanguagePicker({ current: language, onChange: onLanguage, label: t('hud.language') }),
    el('h1', { text: t('app.title') }),
    el('h2', { text: t('profiles.whoIsPlaying') }),
    el('div', { className: 'profile-list' }, [
      ...cards,
      el('button', { className: 'profile-card profile-new', attrs: { type: 'button' }, onClick: onNew }, [
        el('span', { className: 'profile-icon', text: '➕' }),
        el('span', { text: t('profiles.new') }),
      ]),
    ]),
  ]);
}

function choiceRow(options, { selected, render, onSelect }) {
  const buttons = options.map((value) => {
    const button = el('button', { className: 'choice', attrs: { type: 'button', 'aria-pressed': 'false' } }, render(value));
    button.addEventListener('click', () => {
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
      onSelect(value);
    });
    if (value === selected) button.setAttribute('aria-pressed', 'true');
    return button;
  });
  return el('div', { className: 'choice-row' }, buttons);
}

// `initial` keeps what was already entered when the form is re-rendered in another language.
export function renderProfileForm({ t, language, initial = {}, canGoBack, onLanguage, onCreate, onBack }) {
  const draft = { name: initial.name ?? '', age: initial.age ?? null, avatar: initial.avatar ?? null, language };
  const startButton = el('button', { className: 'primary', text: t('form.start'), attrs: { type: 'submit', disabled: '' } });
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
  const form = el('form', { className: 'screen profile-form' }, [
    createLanguagePicker({
      current: language,
      label: t('form.language'),
      onChange: (next) => onLanguage(next, { ...draft }),
    }),
    el('h1', { text: t('form.title') }),
    el('label', { text: t('form.name'), attrs: { for: 'profile-name' } }),
    nameInput,
    el('p', { className: 'label', text: t('form.age') }),
    choiceRow(ages, {
      selected: draft.age,
      render: (age) => [el('span', { className: 'choice-big', text: String(age) })],
      onSelect: (age) => {
        draft.age = age;
        update();
      },
    }),
    el('p', { className: 'label', text: t('form.avatar') }),
    choiceRow(AVATARS, {
      selected: draft.avatar,
      render: (avatar) => [el('span', { className: 'choice-big', text: AVATAR_ICONS[avatar] }), el('span', { text: t(`avatar.${avatar}`) })],
      onSelect: (avatar) => {
        draft.avatar = avatar;
        update();
      },
    }),
    el('div', { className: 'actions' }, [
      canGoBack && el('button', { text: t('form.back'), attrs: { type: 'button' }, onClick: onBack }),
      startButton,
    ]),
  ]);

  update();
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!startButton.disabled) onCreate({ ...draft, name: draft.name.trim() });
  });
  return form;
}

// A multiplication task that young children cannot solve, guarding deletion.
export function renderParentGate({ t, profile, onConfirm, onCancel, random = Math.random }) {
  const a = 6 + Math.floor(random() * 4);
  const b = 6 + Math.floor(random() * 4);
  const input = el('input', { attrs: { type: 'number', inputmode: 'numeric', id: 'parent-answer' } });
  const error = el('p', { className: 'error', attrs: { 'aria-live': 'polite' } });

  const form = el('form', { className: 'modal' }, [
    el('h2', { text: t('parentGate.title') }),
    el('p', { text: t('parentGate.deleteProfile', { name: profile.name }) }),
    el('label', { text: t('parentGate.question', { a, b }), attrs: { for: 'parent-answer' } }),
    input,
    error,
    el('div', { className: 'actions' }, [
      el('button', { text: t('parentGate.cancel'), attrs: { type: 'button' }, onClick: onCancel }),
      el('button', { className: 'danger', text: t('parentGate.confirm'), attrs: { type: 'submit' } }),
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
