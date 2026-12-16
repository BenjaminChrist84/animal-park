// Generates one maths task for the fox's mini-game at a given difficulty step (see steps.js).

const EMOJIS = ['🍎', '🍓', '⭐', '🐟', '🌸', '🥕'];

function randInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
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

function counting(random, max) {
  const n = randInt(random, 1, max);
  return { promptKey: 'fox.task.count', params: {}, groups: [n], answer: n };
}

function plus(a, b) {
  return { promptKey: 'fox.task.plus', params: { a, b }, answer: a + b };
}

function minus(a, b) {
  return { promptKey: 'fox.task.minus', params: { a, b }, answer: a - b };
}

function times(a, b) {
  return { promptKey: 'fox.task.times', params: { a, b }, answer: a * b };
}

function plusUpTo(random, maxSum) {
  const a = randInt(random, 1, maxSum - 1);
  return plus(a, randInt(random, 1, maxSum - a));
}

function minusWithin(random, max) {
  const a = randInt(random, 1, max);
  return minus(a, randInt(random, 1, a));
}

// Step 7: either whole tens (30 + 20) or a two-digit number and a single digit (45 + 3).
function withinHundred(random) {
  const isPlus = random() < 0.5;
  if (random() < 0.5) {
    const a = randInt(random, 1, 9);
    const b = isPlus ? randInt(random, 1, 10 - a) : randInt(random, 1, a);
    return isPlus ? plus(a * 10, b * 10) : minus(a * 10, b * 10);
  }
  const b = randInt(random, 1, 9);
  return isPlus ? plus(randInt(random, 10, 100 - b), b) : minus(randInt(random, 10, 99), b);
}

function divide(random) {
  const b = randInt(random, 2, 10);
  const quotient = randInt(random, 1, 10);
  return { promptKey: 'fox.task.divide', params: { a: b * quotient, b }, answer: quotient };
}

function taskForStep(step, random) {
  switch (step) {
    case 1: return counting(random, 5);
    case 2: return counting(random, 10);
    case 3: { const t = plusUpTo(random, 5); return { ...t, groups: [t.params.a, t.params.b] }; }
    case 4: { const t = plusUpTo(random, 10); return { ...t, groups: [t.params.a, t.params.b] }; }
    case 5: return minusWithin(random, 10);
    case 6: return random() < 0.5 ? plusUpTo(random, 20) : minusWithin(random, 20);
    case 7: return withinHundred(random);
    case 8: {
      const table = pick(random, [2, 5, 10]);
      const factor = randInt(random, 1, 10);
      return random() < 0.5 ? times(table, factor) : times(factor, table);
    }
    case 9: return times(randInt(random, 1, 10), randInt(random, 1, 10));
    case 10: return random() < 0.5 ? divide(random) : times(randInt(random, 1, 10), randInt(random, 1, 10));
    default: throw new Error(`Unknown fox step: ${step}`);
  }
}

// Wrong answers close to the right one; for multiplication also the neighbouring table rows.
function makeOptions(random, task, count) {
  const { answer, params, promptKey } = task;
  const min = promptKey === 'fox.task.count' ? 1 : 0;
  const offsets = [1, -1, 2, -2];
  if (answer >= 10) offsets.push(10, -10);
  if (promptKey === 'fox.task.times') offsets.push(params.a, -params.a, params.b, -params.b);

  const options = new Set([answer]);
  for (const offset of shuffle(random, offsets)) {
    if (options.size === count) break;
    if (answer + offset >= min) options.add(answer + offset);
  }
  for (let next = answer + 1; options.size < count; next++) options.add(next);
  return shuffle(random, [...options]);
}

export function createFoxTask(step, random = Math.random) {
  const { groups, ...task } = taskForStep(step, random);
  const picture = groups ? { emoji: pick(random, EMOJIS), groups } : null;
  const options = makeOptions(random, task, step <= 4 ? 3 : 4);
  return { promptKey: task.promptKey, params: task.params, picture, options, answer: task.answer };
}
