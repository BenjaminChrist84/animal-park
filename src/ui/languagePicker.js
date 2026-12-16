import { el } from './dom.js';
import { createFlag } from './flags.js';
import { LANGUAGES } from '../i18n/index.js';

const LANGUAGE_NAMES = { de: 'Deutsch', sv: 'Svenska' };

export function createLanguagePicker({ current, onChange, label }) {
  return el(
    'div',
    { className: 'language-picker', attrs: { role: 'group', 'aria-label': label } },
    LANGUAGES.map((language) =>
      el(
        'button',
        {
          className: `flag${language === current ? ' is-active' : ''}`,
          attrs: { type: 'button', 'aria-pressed': String(language === current), title: LANGUAGE_NAMES[language] },
          onClick: () => onChange(language),
        },
        [createFlag(language)],
      ),
    ),
  );
}
