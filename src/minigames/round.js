// One round of a quiz mini-game (see "Round" in GLOSSARY.md): one try per task.

export function tasksPerRound(age) {
  if (age <= 5) return 5;
  if (age <= 7) return 10;
  return 15;
}

const MAX_REPEAT_RETRIES = 5;

function sameTask(a, b) {
  return a.promptKey === b.promptKey && JSON.stringify(a.params) === JSON.stringify(b.params);
}

export function createRound({ taskCount, nextTask }) {
  let index = 0;
  let mistakes = 0;
  let task = nextTask();

  function freshTask(previous) {
    let candidate = nextTask();
    for (let i = 0; i < MAX_REPEAT_RETRIES && sameTask(candidate, previous); i++) candidate = nextTask();
    return candidate;
  }

  return {
    get task() { return task; },
    get index() { return index; },
    get taskCount() { return taskCount; },
    get mistakes() { return mistakes; },
    get finished() { return task === null; },

    answer(value) {
      if (task === null) throw new Error('Round is already finished');
      const { answer } = task;
      const correct = value === answer;
      if (!correct) mistakes++;
      index++;
      task = index < taskCount ? freshTask(task) : null;
      return { correct, answer };
    },

    result() {
      if (task !== null) throw new Error('Round is not finished yet');
      return { completed: mistakes === 0, mistakes, total: taskCount };
    },
  };
}
