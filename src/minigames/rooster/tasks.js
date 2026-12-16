// Generates one task of a variant of the rooster's mini-game (see steps.js).
// Tasks hold only data: times as minutes after twelve (time.js) and ids of pictures.
// The texts are made in prompts.js, the pictures are drawn in src/ui/rooster.js.
import { normalize, timeOf } from './time.js';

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

// --- The day ----------------------------------------------------------------

// The rooster's day in order. `part` is the time of day, where it is clear.
export const DAY = [
  { id: 'wakeUp', part: 'morning' },
  { id: 'breakfast', part: 'morning' },
  { id: 'kindergarten', part: null },
  { id: 'lunch', part: 'noon' },
  { id: 'play', part: null },
  { id: 'dinner', part: 'evening' },
  { id: 'bath', part: 'evening' },
  { id: 'sleep', part: 'night' },
];
export const PARTS = ['morning', 'noon', 'evening', 'night'];

const ids = DAY.map((a) => a.id);
const positionOf = (id) => ids.indexOf(id);

// Pictures in a mixed-up row; the child taps them from morning to night.
function order(random, { cards }) {
  const chosen = shuffle(random, ids).slice(0, cards).sort((a, b) => positionOf(a) - positionOf(b));
  let cardsShown = shuffle(random, chosen);
  while (cardsShown.join() === chosen.join()) cardsShown = shuffle(random, chosen);
  return { kind: 'order', promptKey: 'rooster.day.order', params: { cards: cardsShown }, cards: cardsShown, answer: chosen.join(',') };
}

// Morning or night? (two choices) / morning, noon, evening or night? (four)
function when(random, parts) {
  const activity = pick(random, DAY.filter((a) => parts.includes(a.part)));
  return {
    kind: 'when',
    promptKey: parts.length === 2 ? 'rooster.day.when2' : 'rooster.day.when4',
    params: { activity: activity.id },
    activity: activity.id,
    options: parts,
    answer: activity.part,
  };
}

// What comes right after (or before) this picture?
function neighbour(random, kind) {
  const offset = kind === 'after' ? 1 : -1;
  const index = kind === 'after' ? Math.floor(random() * (ids.length - 1)) : 1 + Math.floor(random() * (ids.length - 1));
  const answer = ids[index + offset];
  const others = ids.filter((id) => id !== answer && id !== ids[index]);
  return {
    kind,
    promptKey: `rooster.day.${kind}`,
    params: { activity: ids[index] },
    activity: ids[index],
    options: shuffle(random, [answer, ...take(random, 2, others)]),
    answer,
  };
}

// Which of two pictures comes earlier (or later) in the day?
function earlierOrLater(random, kind) {
  const [a, b] = shuffle(random, ids).slice(0, 2);
  const [first, last] = positionOf(a) < positionOf(b) ? [a, b] : [b, a];
  return { kind, promptKey: `rooster.day.${kind}`, params: { a, b }, options: [a, b], answer: kind === 'earlier' ? first : last };
}

export function createDayTask({ cards, kinds }, random = Math.random) {
  const kind = pick(random, kinds);
  if (kind === 'order') return order(random, { cards });
  if (kind === 'when2') return when(random, ['morning', 'night']);
  if (kind === 'when4') return when(random, PARTS);
  if (kind === 'after' || kind === 'before') return neighbour(random, kind);
  return earlierOrLater(random, kind);
}

// --- Times ------------------------------------------------------------------

const FIVES = Array.from({ length: 12 }, (_, i) => i * 5);
const ANY_MINUTE = Array.from({ length: 57 }, (_, i) => i + 2); // 2 … 58

// The minutes a time may have per precision. The new kind of time comes more often.
export const MINUTES = {
  hour: [0],
  half: [0, 30, 30],
  quarter: [0, 15, 30, 45, 15, 45],
  five: FIVES,
  minute: ANY_MINUTE.filter((m) => m % 5 !== 0),
};

export function randomTime(random, precision) {
  return timeOf(1 + Math.floor(random() * 12), pick(random, MINUTES[precision]));
}

// Any minute fits the 'minute' precision; the others only their own minutes.
const fits = (total, precision) => precision === 'minute' || MINUTES[precision].includes(normalize(total) % 60);

// Wrong answers that are easy to mix up with `total`: the hour before and after
// ("halb drei" is 2:30, not 3:30), the hands swapped, nearby minutes.
export function distractors(random, total, precision, count) {
  const hour = Math.floor(total / 60) % 12;
  const minute = total % 60;
  const tricky = [total + 60, total - 60];
  if (minute % 5 === 0 && minute !== 0) tricky.push(timeOf(minute / 5, hour * 5));
  if (precision === 'five' || precision === 'minute') tricky.push(total + 5, total - 5, total + 10, total - 10);
  if (precision === 'minute') tricky.push(timeOf(hour, 60 - minute));

  const rest = [];
  for (let h = 0; h < 12; h++) for (const m of MINUTES[precision]) rest.push(timeOf(h, m));
  // On the first step the hours are far apart.
  const far = (t) => precision !== 'hour' || Math.min(normalize(t - total), normalize(total - t)) >= 120;

  const clean = (list) => [...new Set(list.map(normalize))].filter((t) => t !== normalize(total) && fits(t, precision) && far(t));
  return take(random, count, clean(tricky), clean(rest));
}

function withOptions(random, answer, precision, count) {
  return shuffle(random, [normalize(answer), ...distractors(random, normalize(answer), precision, count - 1)]);
}

export function createReadTask({ precision, kinds, options }, random = Math.random) {
  const kind = pick(random, kinds);
  const time = randomTime(random, precision);
  if (kind === 'hourLater') {
    const answer = normalize(time + 60);
    const wrong = take(random, options - 1, [time, normalize(time - 60), normalize(time + 120)].filter((t) => t !== answer));
    return { kind, promptKey: 'rooster.read.hourLater', params: { clock: time }, clock: time, labels: 'digital', options: shuffle(random, [answer, ...wrong]), answer };
  }
  const choices = withOptions(random, time, precision, options);
  if (kind === 'findClock') return { kind, promptKey: 'rooster.read.findClock', params: { time }, time, options: choices, answer: time };
  if (kind === 'findDigital') return { kind, promptKey: 'rooster.read.findDigital', params: { time }, time, options: choices, answer: time };
  const labels = kind === 'nameTime' ? 'phrase' : 'digital';
  return { kind, promptKey: 'rooster.read.nameTime', params: { clock: time }, clock: time, labels, options: choices, answer: time };
}

// The clock starts at twelve; "set later" starts at the time the rooster names.
export function createSetTask({ precision, stepMinutes, kinds }, random = Math.random) {
  const kind = pick(random, kinds);
  if (kind === 'setLater') {
    const from = randomTime(random, precision);
    return { kind, promptKey: 'rooster.set.later', params: { time: from }, time: from, start: from, stepMinutes, answer: normalize(from + 60) };
  }
  let time = randomTime(random, precision);
  while (time === 0) time = randomTime(random, precision);
  return { kind, promptKey: 'rooster.set.time', params: { time }, time, start: 0, stepMinutes, answer: time };
}

export function createTask(variant, settings, random = Math.random) {
  if (variant === 'day') return { variant, ...createDayTask(settings.day, random) };
  if (variant === 'read') return { variant, ...createReadTask(settings.read, random) };
  return { variant, ...createSetTask(settings.set, random) };
}
