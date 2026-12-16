// The rabbit's progress over its five courses, per profile and avatar
// (docs/adr/0002-progress-per-avatar-step-per-profile.md): courses open one after
// another, each gives a star at most once, and carrots are a bonus record.
import { stepChange } from './steps.js';

// How many courses are open: the first, and each one after a finished course.
export function openCourses(records, count) {
  let open = 1;
  while (open < count && records[open]?.done) open++;
  return open;
}

// The course to suggest on the map: the first open one not finished yet, or the last.
export function suggestedCourse(records, count) {
  const open = openCourses(records, count);
  for (let n = 1; n <= open; n++) if (!records[n]?.done) return n;
  return open;
}

// What the map shows for one course.
export function courseCard(records, number, count, totalCarrots) {
  const record = records[number];
  const best = record?.bestCarrots ?? 0;
  return {
    number,
    open: number <= openCourses(records, count),
    done: Boolean(record?.done),
    bestCarrots: best,
    totalCarrots,
    golden: best >= totalCarrots && totalCarrots > 0,
  };
}

// The round result for finishRound after a run ended at the goal or by the timer.
// `firstDone` is whether this run finished the course for the first time: only then
// is there a star.
export function courseRoundResult({ completed, mistakes, firstDone }) {
  return {
    completed,
    mistakes,
    total: 1,
    star: completed && firstDone,
    stepChange: stepChange({ completed, mistakes }),
  };
}
