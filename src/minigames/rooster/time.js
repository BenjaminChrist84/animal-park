// Times on a 12-hour clock face, counted as minutes after twelve o'clock (0 … 719),
// and how they are said in German and Swedish. The words and patterns live in the
// translation files (time.*); this module only decides which pattern fits.
//
//   minutes  German                 Swedish
//   3:00     drei Uhr               klockan tre (in a sentence: tre)
//   3:05     fünf nach drei         fem över tre
//   3:15     Viertel nach drei      kvart över tre
//   3:20     zwanzig nach drei      tjugo över tre
//   3:25     fünf vor halb vier     fem i halv fyra
//   3:30     halb vier              halv fyra
//   3:35     fünf nach halb vier    fem över halv fyra
//   3:40     zwanzig vor vier       tjugo i fyra
//   3:45     Viertel vor vier       kvart i fyra
//   3:17     17 Minuten nach drei   17 minuter över tre

export const DIAL_MINUTES = 12 * 60;

export const normalize = (total) => ((total % DIAL_MINUTES) + DIAL_MINUTES) % DIAL_MINUTES;

// 1 … 12; twelve o'clock is 12, not 0.
export const hourOf = (total) => Math.floor(normalize(total) / 60) || 12;
export const minuteOf = (total) => normalize(total) % 60;
export const timeOf = (hour, minute = 0) => normalize((hour % 12) * 60 + minute);

// "2:30", "12:05" – how a digital clock shows it.
export const digitalTime = (total) => `${hourOf(total)}:${String(minuteOf(total)).padStart(2, '0')}`;

// `label` is the form that stands alone, as on an answer button ("klockan tre");
// `sentence` is the form inside a sentence ("Ställ klockan på tre").
export function timePhrase(t, total, form = 'label') {
  const hour = hourOf(total);
  const minute = minuteOf(total);
  const word = (h) => t(`time.hour.${h}`);
  const next = word(hourOf(total + 60));
  const now = word(hour);
  const minutes = (m) => t(`time.minutes.${m}`);

  if (minute === 0) {
    const h = hour === 1 ? t('time.oclockOne') : now;
    return t(form === 'label' ? 'time.oclockLabel' : 'time.oclock', { hour: h });
  }
  if (minute === 30) return t('time.half', { hour: next });
  if (minute === 15) return t('time.quarterPast', { hour: now });
  if (minute === 45) return t('time.quarterTo', { hour: next });
  if (minute === 25) return t('time.beforeHalf', { minutes: minutes(5), hour: next });
  if (minute === 35) return t('time.afterHalf', { minutes: minutes(5), hour: next });
  if ([5, 10, 20].includes(minute)) return t('time.past', { minutes: minutes(minute), hour: now });
  if ([40, 50, 55].includes(minute)) return t('time.to', { minutes: minutes(60 - minute), hour: next });
  if (minute < 30) return t('time.minutesPast', { minutes: minute, hour: now });
  return t('time.minutesTo', { minutes: 60 - minute, hour: next });
}
