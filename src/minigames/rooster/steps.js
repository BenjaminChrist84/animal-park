// Difficulty steps of the rooster's telling-the-time mini-game (see "Difficulty step"
// in GLOSSARY.md). Every round plays one of three variants, chosen at random among
// those that suit the step (weights below):
//
//   day   the rooster's day in pictures: order them, morning/noon/evening/night,
//         what comes before/after, what is earlier/later
//   read  read an analogue clock: find the clock that shows a time, name the time,
//         match a digital time, say the time one hour later
//   set   set the hands to a spoken time; the minute hand moves in steps of
//         60, 30, 15 or 5 minutes and the hour hand follows
//
//   step  day                          read                                set
//   1     3 pictures, morning/night    full hours, which of 2 clocks?      –
//   2     4 pictures, 4 times of day   full hours, which of 3 clocks?      full hours
//   3     5 pictures, + after          half hours, which clock?            half hours
//   4     6 pictures, + before/earlier quarters, clock or name the time    quarters
//   5     7 pictures, + later          5 minutes, name the time (4)        quarters
//   6     –                            5 minutes, + digital                5 minutes
//   7     –                            any minute, digital ↔ analogue      5 minutes
//   8     –                            any minute, + one hour later        5 minutes, + one hour later
//
// 4- and 5-year-olds start on steps 1 and 2: mostly the day, and full hours.

export const MIN_STEP = 1;
export const MAX_STEP = 8;

// precision: which minutes a time may have (see MINUTES in tasks.js).
export const STEP_SETTINGS = {
  1: {
    weights: { day: 2, read: 1 },
    day: { cards: 3, kinds: ['order', 'when2'] },
    read: { precision: 'hour', kinds: ['findClock'], options: 2, minuteNumbers: false },
  },
  2: {
    weights: { day: 2, read: 1, set: 1 },
    day: { cards: 4, kinds: ['order', 'when4'] },
    read: { precision: 'hour', kinds: ['findClock'], options: 3, minuteNumbers: false },
    set: { precision: 'hour', stepMinutes: 60, kinds: ['set'], minuteNumbers: false },
  },
  3: {
    weights: { day: 1, read: 1, set: 1 },
    day: { cards: 5, kinds: ['order', 'when4', 'after'] },
    read: { precision: 'half', kinds: ['findClock'], options: 3, minuteNumbers: false },
    set: { precision: 'half', stepMinutes: 30, kinds: ['set'], minuteNumbers: false },
  },
  4: {
    weights: { day: 1, read: 1, set: 1 },
    day: { cards: 6, kinds: ['order', 'after', 'before', 'earlier'] },
    read: { precision: 'quarter', kinds: ['findClock', 'nameTime'], options: 3, minuteNumbers: true },
    set: { precision: 'quarter', stepMinutes: 15, kinds: ['set'], minuteNumbers: true },
  },
  5: {
    weights: { day: 1, read: 1, set: 1 },
    day: { cards: 7, kinds: ['order', 'after', 'before', 'earlier', 'later'] },
    read: { precision: 'five', kinds: ['nameTime', 'findClock'], options: 4, minuteNumbers: true },
    set: { precision: 'quarter', stepMinutes: 15, kinds: ['set'], minuteNumbers: true },
  },
  6: {
    weights: { read: 1, set: 1 },
    read: { precision: 'five', kinds: ['nameTime', 'nameDigital', 'findDigital'], options: 4, minuteNumbers: true },
    set: { precision: 'five', stepMinutes: 5, kinds: ['set'], minuteNumbers: true },
  },
  7: {
    weights: { read: 1, set: 1 },
    read: { precision: 'minute', kinds: ['nameDigital', 'findDigital'], options: 4, minuteNumbers: false },
    set: { precision: 'five', stepMinutes: 5, kinds: ['set'], minuteNumbers: false },
  },
  8: {
    weights: { read: 1, set: 1 },
    read: { precision: 'minute', kinds: ['nameDigital', 'findDigital', 'hourLater'], options: 4, minuteNumbers: false },
    set: { precision: 'five', stepMinutes: 5, kinds: ['set', 'setLater'], minuteNumbers: false },
  },
};

export const VARIANTS = ['day', 'read', 'set'];

// Picks this round's variant by the step's weights.
export function pickVariant(step, random = Math.random) {
  const { weights } = STEP_SETTINGS[step];
  const entries = VARIANTS.filter((v) => weights[v]).map((v) => [v, weights[v]]);
  const sum = entries.reduce((total, [, w]) => total + w, 0);
  let roll = random() * sum;
  for (const [variant, weight] of entries) {
    roll -= weight;
    if (roll < 0) return variant;
  }
  return entries[entries.length - 1][0];
}

const START_STEP_BY_AGE = { 4: 1, 5: 2, 6: 3, 7: 4, 8: 5, 9: 6, 10: 7 };

export function startStepForAge(age) {
  const clamped = Math.min(10, Math.max(4, Math.round(age)));
  return START_STEP_BY_AGE[clamped];
}
