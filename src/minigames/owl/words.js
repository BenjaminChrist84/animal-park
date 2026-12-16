// The owl's words per language, each with its picture (see pictures.js).
import { PICTURES } from './pictures.js';
import de from '../../i18n/owl/de.json';
import sv from '../../i18n/owl/sv.json';

const WORDS = { de, sv };

export const ALPHABETS = {
  de: [...'ABCDEFGHIJKLMNOPQRSTUVWZÄÖÜ'],
  sv: [...'ABCDEFGHIJKLMNOPRSTUVÅÄÖ'],
};

export function wordsFor(language) {
  const words = WORDS[language] ?? WORDS.de;
  return Object.entries(PICTURES).map(([id, emoji]) => ({ id, emoji, word: words[id] }));
}

export const lettersOf = (word) => Array.from(word);

// Words whose first letter does not sound like that letter on its own
// ("Schaf" starts with S, Swedish "sked" with a soft sk). They are left out
// of the first-letter steps, so children who listen are not misled.
const UNCLEAR_START = {
  de: /^(sch|ch|pf|sp|st|qu|ei|eu|äu)/i,
  sv: /^(sj|skj|stj|sk[eiyäö]|tj|kj|hj|dj|lj|g[eiyäö]|k[eiyäö])/i,
};

export function startsClearly(word, language) {
  return !(UNCLEAR_START[language] ?? UNCLEAR_START.de).test(word);
}
