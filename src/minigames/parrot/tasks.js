// Generates one task for the parrot's mini-game: words in the practice language
// (see "Practice language" in GLOSSARY.md), with the owl's picture words.
//
//   listen   the parrot says a word in the practice language; the child taps its picture.
//            From age 6 the word is also shown written.
//   reverse  from age 8, mixed into the round: a picture and its word in the child's own
//            language; the child picks the written word in the practice language.
//
// Without a voice for the practice language on the device the word is always shown
// written, with a short hint for parents.
import { wordsFor } from '../owl/words.js';
import { STEP_SETTINGS } from './steps.js';

export const SHOW_WORD_FROM_AGE = 6;
export const REVERSE_FROM_AGE = 8;
// Share of the reverse tasks in a round, from REVERSE_FROM_AGE on.
const REVERSE_SHARE = 0.5;

// German children practise Swedish, Swedish children German.
export function practiceLanguageOf(language) {
  return language === 'sv' ? 'de' : 'sv';
}

// How the tasks look for a child of `age` on a device with or without a voice
// for the practice language.
export function taskMode({ age, hasVoice }) {
  return {
    showWord: age >= SHOW_WORD_FROM_AGE || !hasVoice,
    reverse: age >= REVERSE_FROM_AGE,
    noVoice: !hasVoice,
  };
}

function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}

function shuffle(random, items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Takes `count` items from the preferred ones first, then from the rest.
function take(random, count, preferred, rest = []) {
  const chosen = shuffle(random, preferred).slice(0, count);
  return chosen.concat(shuffle(random, rest.filter((x) => !chosen.includes(x))).slice(0, count - chosen.length));
}

const plain = (word) => word.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

function editDistance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

// How alike two words look, from 0 (nothing alike) to 1 (the same letters).
export function similarity(a, b) {
  const x = plain(a);
  const y = plain(b);
  return 1 - editDistance(x, y) / Math.max(x.length, y.length);
}

// Easy words look alike in both languages, hard ones do not.
export const EASY_FROM = 0.5;
export const HARD_BELOW = 0.35;

// The picture words with the word in the child's own language (`own`) and in the
// practice language (`word`).
export function wordPairs(language) {
  const own = wordsFor(language);
  const practised = wordsFor(practiceLanguageOf(language));
  return own.map((entry, i) => ({ id: entry.id, emoji: entry.emoji, own: entry.word, word: practised[i].word }));
}

function poolFor(pairs, kind) {
  if (kind === 'easy') return pairs.filter((p) => similarity(p.own, p.word) >= EASY_FROM);
  if (kind === 'hard') return pairs.filter((p) => similarity(p.own, p.word) < HARD_BELOW);
  return pairs;
}

// What the parrot says after an answer: praise, or the right word once more.
function feedback(pair, practice) {
  return {
    correctKey: 'parrot.correct',
    wrongKey: 'parrot.wrong',
    params: { meaning: pair.own },
    word: { text: pair.word, language: practice },
  };
}

// The parrot says the word (twice, as parrots do); the child taps the picture.
function listenTask(random, pairs, { choices, words }, mode, practice) {
  const answer = pick(random, poolFor(pairs, words));
  const distractors = take(random, choices - 1, pairs.filter((p) => p !== answer));
  const options = shuffle(random, [answer, ...distractors]);
  const spoken = { text: answer.word, language: practice };
  return {
    kind: 'listen',
    promptKey: mode.noVoice ? 'parrot.task.read' : 'parrot.task.listen',
    params: {},
    spoken: mode.noVoice ? [] : [spoken, spoken],
    listen: !mode.noVoice,
    text: mode.showWord ? answer.word : undefined,
    noteKey: mode.noVoice ? 'parrot.noVoice' : undefined,
    options: options.map((p) => p.word),
    optionLabels: options.map((p) => p.emoji),
    optionStyle: 'picture',
    answer: answer.word,
    feedback: feedback(answer, practice),
  };
}

// A picture and its word in the child's language; the child picks the written word
// in the practice language. From step 3 on the other words look alike.
function reverseTask(random, pairs, { choices, words }, step, practice) {
  const answer = pick(random, poolFor(pairs, words));
  const rest = pairs.filter((p) => p !== answer);
  const start = (p) => plain(p.word)[0];
  const lookAlike = step >= 3
    ? rest.filter((p) => start(p) === start(answer) || Math.abs(p.word.length - answer.word.length) <= 1)
    : [];
  const distractors = take(random, choices - 1, lookAlike, rest);
  return {
    kind: 'reverse',
    promptKey: 'parrot.task.pictureToWord',
    params: { word: answer.own },
    picture: { emoji: answer.emoji, groups: [1] },
    options: shuffle(random, [answer, ...distractors]).map((p) => p.word),
    optionStyle: 'word',
    answer: answer.word,
    feedback: feedback(answer, practice),
  };
}

// `language` is the child's own language, `hasVoice` whether the device can speak
// the practice language.
export function createParrotTask(step, { language, age, hasVoice = true }, random = Math.random) {
  const settings = STEP_SETTINGS[step];
  if (!settings) throw new Error(`Unknown parrot step: ${step}`);
  const lang = language === 'sv' ? 'sv' : 'de';
  const practice = practiceLanguageOf(lang);
  const pairs = wordPairs(lang);
  const mode = taskMode({ age, hasVoice });
  if (mode.reverse && random() < REVERSE_SHARE) return reverseTask(random, pairs, settings, step, practice);
  return listenTask(random, pairs, settings, mode, practice);
}
