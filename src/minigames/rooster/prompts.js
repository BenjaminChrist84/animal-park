// The words the rooster says for a task, and the labels of the answers.
import { digitalTime, timePhrase } from './time.js';

const activity = (t, id) => t(`rooster.activity.${id}`);

export function promptOf(t, task) {
  const { params } = task;
  switch (task.kind) {
    case 'when':
    case 'after':
    case 'before':
      return t(task.promptKey, { activity: activity(t, params.activity) });
    case 'findClock':
    case 'set':
    case 'setLater':
      return t(task.promptKey, { time: timePhrase(t, params.time, 'sentence') });
    case 'findDigital':
      return t(task.promptKey, { time: digitalTime(params.time) });
    default:
      return t(task.promptKey);
  }
}

// What the rooster says after a wrong answer: it shows and names the right one.
export function wrongText(t, task) {
  if (task.variant === 'day') return t('rooster.wrong.day');
  return t('rooster.wrong.time', { time: timePhrase(t, task.answer, 'sentence') });
}

// How an answer is written on its button (pictures and clocks are drawn by the view).
export function optionLabel(t, task, value) {
  if (task.variant === 'day') return task.kind === 'when' ? t(`rooster.part.${value}`) : activity(t, value);
  if (task.labels === 'phrase') return timePhrase(t, value, 'label');
  return digitalTime(value);
}
