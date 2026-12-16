// Generates one task for the owl's letters-and-words mini-game at a given difficulty step (see steps.js).
import { ALPHABETS, lettersOf, startsClearly, wordsFor } from './words.js';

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

const upper = (letter) => letter.toUpperCase();
// Ä and A, Å and A, Ö and O count as the same letter when they must be told apart by ear.
const base = (letter) => upper(letter).normalize('NFD')[0];
const VOWELS = new Set([...'AEIOUYÄÖÜÅ']);
const isVowel = (letter) => VOWELS.has(upper(letter));

const length = (entry) => lettersOf(entry.word).length;
const withLength = (words, min, max) => words.filter((e) => length(e) >= min && length(e) <= max);

function pictureOptions(random, answer, distractors) {
  const entries = shuffle(random, [answer, ...distractors]);
  return { options: entries.map((e) => e.word), optionLabels: entries.map((e) => e.emoji), optionStyle: 'picture' };
}

// 1: "Which picture starts with B?" Pictures as answers, for children who cannot read yet.
function firstLetterPicture(random, words, language) {
  const pool = withLength(words, 2, 6).filter((e) => startsClearly(e.word, language));
  const answer = pick(random, pool);
  const letter = upper(lettersOf(answer.word)[0]);
  const others = pool.filter((e) => base(e.word[0]) !== base(letter));
  return {
    promptKey: 'owl.task.firstLetterPicture',
    params: { letter },
    text: letter,
    ...pictureOptions(random, answer, take(random, 2, others)),
    answer: answer.word,
  };
}

// 2: a picture and its spoken word; "Which letter does Hund start with?"
function firstLetter(random, words, language) {
  const pool = withLength(words, 2, 6).filter((e) => startsClearly(e.word, language));
  const entry = pick(random, pool);
  const letter = upper(lettersOf(entry.word)[0]);
  const others = ALPHABETS[language].filter((l) => base(l) !== base(letter) && !'CQXY'.includes(l));
  return {
    promptKey: 'owl.task.firstLetter',
    params: { word: entry.word },
    picture: { emoji: entry.emoji, groups: [1] },
    options: shuffle(random, [letter, ...take(random, 2, others)]),
    optionStyle: 'letter',
    answer: letter,
  };
}

// 3: a short written word, not read aloud; the child picks its picture.
function wordToPicture(random, words) {
  const pool = withLength(words, 2, 4);
  const answer = pick(random, pool);
  return {
    promptKey: 'owl.task.wordToPicture',
    params: {},
    text: answer.word,
    ...pictureOptions(random, answer, take(random, 2, words.filter((e) => e !== answer))),
    answer: answer.word,
  };
}

// 4: a picture; the child picks its written word among words that look alike.
function pictureToWord(random, words) {
  const answer = pick(random, withLength(words, 2, 6));
  const rest = words.filter((e) => e !== answer);
  const lookAlike = rest.filter((e) => base(e.word[0]) === base(answer.word[0]) || Math.abs(length(e) - length(answer)) <= 1);
  const sameStart = lookAlike.filter((e) => base(e.word[0]) === base(answer.word[0]));
  const distractors = take(random, 2, sameStart, lookAlike);
  return {
    promptKey: 'owl.task.pictureToWord',
    params: {},
    picture: { emoji: answer.emoji, groups: [1] },
    options: shuffle(random, [answer, ...distractors]).map((e) => e.word),
    optionStyle: 'word',
    answer: answer.word,
  };
}

// 5 and 6: "H_nd". Never the first letter, which steps 1 and 2 practise.
// A wrong letter must not make another word of the list ("M_us" → no "Haus").
function missingLetter(random, words, language, { min, max, optionCount }) {
  const entry = pick(random, withLength(words, min, max));
  const letters = lettersOf(entry.word);
  const position = 1 + Math.floor(random() * (letters.length - 1));
  const answer = letters[position];
  const known = new Set(words.map((e) => e.word.toLowerCase()));
  const makesWord = (l) => known.has(letters.map((x, i) => (i === position ? l : x)).join('').toLowerCase());
  const others = ALPHABETS[language]
    .map((l) => l.toLowerCase())
    .filter((l) => l !== answer.toLowerCase() && !makesWord(l) && !'cqxy'.includes(l));
  const sameKind = others.filter((l) => isVowel(l) === isVowel(answer));
  const distractors = optionCount > 3 ? take(random, optionCount - 1, sameKind, others) : take(random, optionCount - 1, others);
  return {
    promptKey: 'owl.task.missingLetter',
    params: { word: entry.word },
    picture: { emoji: entry.emoji, groups: [1] },
    text: letters.map((l, i) => (i === position ? '_' : l)).join(''),
    options: shuffle(random, [answer, ...distractors]),
    optionStyle: 'letter',
    answer,
  };
}

// 7 and 8: the child taps the letters in order. Options are tile numbers,
// so a word with the same letter twice ("Ball") has two tiles for it.
function spell(random, words, language, { min, max, extra }) {
  const entry = pick(random, withLength(words, min, max));
  const letters = lettersOf(entry.word);
  const extras = take(random, extra, ALPHABETS[language].map((l) => l.toLowerCase()).filter((l) => !'cqxy'.includes(l) && !letters.includes(l)));
  let tiles = shuffle(random, [...letters, ...extras]);
  for (let i = 0; i < 5 && tiles.join('').startsWith(entry.word); i++) tiles = shuffle(random, tiles);
  return {
    promptKey: 'owl.task.spell',
    params: { word: entry.word },
    picture: { emoji: entry.emoji, groups: [1] },
    spell: true,
    options: tiles.map((_, i) => i),
    optionLabels: tiles,
    optionStyle: 'letter',
    answer: entry.word,
  };
}

function taskForStep(step, random, words, language) {
  switch (step) {
    case 1: return firstLetterPicture(random, words, language);
    case 2: return firstLetter(random, words, language);
    case 3: return wordToPicture(random, words);
    case 4: return pictureToWord(random, words);
    case 5: return missingLetter(random, words, language, { min: 3, max: 4, optionCount: 3 });
    case 6: return missingLetter(random, words, language, { min: 5, max: 20, optionCount: 4 });
    case 7: return spell(random, words, language, { min: 3, max: 4, extra: 0 });
    case 8: return spell(random, words, language, { min: 5, max: 8, extra: 2 });
    default: throw new Error(`Unknown owl step: ${step}`);
  }
}

export function createOwlTask(step, language, random = Math.random) {
  const lang = ALPHABETS[language] ? language : 'de';
  return taskForStep(step, random, wordsFor(lang), lang);
}
