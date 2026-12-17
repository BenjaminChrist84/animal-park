// "Last played" in the parent area in simple words: today, yesterday, 3 days ago,
// and a date after a week.

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

// Calendar days between the two moments in local time (yesterday 23:59 is 1 day ago).
export function daysAgo(timestamp, now) {
  return Math.round((startOfDay(now) - startOfDay(new Date(timestamp))) / DAY_MS);
}

// `t` translates; `locale` (e.g. "de-DE") formats dates older than a week.
export function formatLastPlayed(timestamp, { t, locale, now = new Date() }) {
  if (timestamp === null || timestamp === undefined) return t('parents.never');
  const days = daysAgo(timestamp, now);
  if (days <= 0) return t('parents.today'); // also a clock that was set back
  if (days === 1) return t('parents.yesterday');
  if (days < 7) return t('parents.daysAgo', { days });
  const date = new Date(timestamp);
  const sameYear = date.getFullYear() === now.getFullYear();
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', ...(sameYear ? {} : { year: 'numeric' }) }).format(date);
}
