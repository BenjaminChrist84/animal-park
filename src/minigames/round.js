// One round of a quiz mini-game (see "Round" in GLOSSARY.md): one try per task,
// except for slips inside a task that goes on (see miss()).

export function tasksPerRound(age) {
  if (age <= 5) return 5;
  if (age <= 7) return 10;
  return 15;
}

const MAX_REPEAT_RETRIES = 5;

// Two tasks are the same when they ask the same and expect the same answer.
const taskKey = (task) => JSON.stringify([task.promptKey, task.params, task.answer]);

export function createRound({ taskCount, nextTask }) {
  let index = 0;
  let mistakes = 0;
  let missedIndex = -1; // the task that already has a mistake counted
  const seen = new Set();
  let task = freshTask();

  // Avoids tasks the round already had, as far as the generator allows.
  function freshTask() {
    let candidate = nextTask();
    for (let i = 0; i < MAX_REPEAT_RETRIES && seen.has(taskKey(candidate)); i++) candidate = nextTask();
    seen.add(taskKey(candidate));
    return candidate;
  }

  return {
    get task() { return task; },
    get index() { return index; },
    get taskCount() { return taskCount; },
    get mistakes() { return mistakes; },
    get finished() { return task === null; },

    // A slip inside a task that goes on, such as a wrong letter while spelling.
    // Counts as the task's mistake, at most once per task.
    miss() {
      if (task === null) throw new Error('Round is already finished');
      if (missedIndex !== index) mistakes++;
      missedIndex = index;
    },

    answer(value) {
      if (task === null) throw new Error('Round is already finished');
      const { answer } = task;
      const correct = value === answer;
      if (!correct && missedIndex !== index) mistakes++;
      index++;
      task = index < taskCount ? freshTask() : null;
      return { correct, answer };
    },

    result() {
      if (task !== null) throw new Error('Round is not finished yet');
      return { completed: mistakes === 0, mistakes, total: taskCount };
    },
  };
}
