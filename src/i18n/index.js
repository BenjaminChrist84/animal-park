// Child-facing texts live in the JSON files next to this module, one per language.
import de from './de.json';
import sv from './sv.json';

export const dictionaries = { de, sv };
export const LANGUAGES = ['de', 'sv'];
export const SPEECH_LOCALES = { de: 'de-DE', sv: 'sv-SE' };

export function detectLanguage(browserLanguage = '') {
  return browserLanguage.toLowerCase().startsWith('sv') ? 'sv' : 'de';
}

export function translate(language, key, params = {}) {
  const text = dictionaries[language]?.[key] ?? dictionaries.de[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (match, name) => params[name] ?? match);
}
