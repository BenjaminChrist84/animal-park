// Task generators of the chameleon's colours mini-game, one per variant (see steps.js).
// A task carries ids only; the view draws them and i18n names them.
// `promptKey`, `params` and `answer` let a round avoid asking the same task twice.
import { COLORS, MIXES, NEAR_COLORS, PLACES, THINGS } from './colors.js';
import { settingsForStep, variantsForStep } from './steps.js';

const pick = (list, rng) => list[Math.floor(rng() * list.length)];

function shuffle(list, rng) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const between = ([min, max], rng) => min + Math.floor(rng() * (max - min + 1));

// `count` colours from `pool` without `exclude`; on steps with `near`, colours that are
// easy to mix up with `around` come first.
function distractors({ pool, exclude, around, near, count, rng }) {
  const free = pool.filter((color) => !exclude.includes(color));
  const close = near ? shuffle(free.filter((color) => around.some((a) => NEAR_COLORS[a].includes(color))), rng) : [];
  const rest = shuffle(free.filter((color) => !close.includes(color)), rng);
  // Half of them close at most, so the task never turns into a guessing game.
  const closeCount = Math.min(close.length, Math.ceil(count / 2));
  return [...close.slice(0, closeCount), ...rest, ...close.slice(closeCount)].slice(0, count);
}

export function pickVariant(step, rng = Math.random) {
  return pick(variantsForStep(step), rng);
}

export function createTask(variant, step, rng = Math.random) {
  if (variant === 'camouflage') return createCamouflageTask(step, rng);
  if (variant === 'find') return createFindTask(step, rng);
  if (variant === 'paint') return createPaintTask(step, rng);
  throw new Error(`Unknown variant: ${variant}`);
}

// Hide the chameleon: pick the place's colour, or on harder steps the two paints that mix to it.
export function createCamouflageTask(step, rng = Math.random) {
  const settings = settingsForStep(step);
  const mixable = Object.keys(MIXES).filter((color) => [color, ...MIXES[color]].every((c) => settings.colors.includes(c)));
  const mix = mixable.length > 0 && rng() < settings.mix;

  if (mix) {
    const color = pick(mixable, rng);
    const parts = MIXES[color];
    // The mixed colour itself is not offered: the child has to mix it.
    const others = distractors({ pool: settings.colors, exclude: [color, ...parts], around: parts, near: false, count: settings.choices - 2, rng });
    const place = pick(PLACES[color], rng);
    return {
      variant: 'camouflage',
      mix: true,
      words: settings.words,
      promptKey: 'chameleon.task.mix',
      params: { place },
      place,
      color,
      options: shuffle([...parts, ...others], rng),
      answer: [...parts].sort().join('+'),
    };
  }

  const color = pick(settings.colors, rng);
  const others = distractors({ pool: settings.colors, exclude: [color], around: [color], near: settings.near, count: settings.choices - 1, rng });
  const place = pick(PLACES[color], rng);
  return {
    variant: 'camouflage',
    mix: false,
    words: settings.words,
    promptKey: 'chameleon.task.hide',
    params: { place },
    place,
    color,
    options: shuffle([color, ...others], rng),
    answer: color,
  };
}

// Find all things of the chameleon's colour (or of two colours) in a colourful scene.
export function createFindTask(step, rng = Math.random) {
  const settings = settingsForStep(step);
  const two = rng() < settings.findTwo;
  const targets = shuffle(settings.colors, rng).slice(0, two ? 2 : 1);
  const shade = () => (settings.shades ? Math.floor(rng() * COLORS.red.shades.length) : 0);
  const thing = () => pick(THINGS, rng);

  const items = [];
  for (const color of targets) {
    const count = two ? between([1, settings.findTargets[1]], rng) : between(settings.findTargets, rng);
    for (let i = 0; i < count; i++) items.push({ thing: thing(), color, shade: shade() });
  }
  const otherColors = distractors({ pool: settings.colors, exclude: targets, around: targets, near: settings.near, count: settings.colors.length, rng });
  for (let i = 0; items.length < settings.findItems; i++) {
    items.push({ thing: thing(), color: otherColors[i % Math.min(otherColors.length, 5)], shade: shade() });
  }

  return {
    variant: 'find',
    promptKey: two ? 'chameleon.task.findTwo' : 'chameleon.task.find',
    params: two ? { colorA: targets[0], colorB: targets[1] } : { color: targets[0] },
    colors: targets,
    items: shuffle(items, rng),
    answer: targets.join('+'),
  };
}

// Paint areas of a picture as told: "Paint the ball red" (later two instructions at once).
export function createPaintTask(step, rng = Math.random) {
  const settings = settingsForStep(step);
  const two = rng() < settings.paintTwo;
  const areas = shuffle(THINGS, rng).slice(0, settings.paintAreas);
  const goalColors = shuffle(settings.colors, rng).slice(0, two ? 2 : 1);
  const goals = goalColors.map((color, i) => ({ thing: areas[i], color }));
  const others = distractors({ pool: settings.colors, exclude: goalColors, around: goalColors, near: settings.near, count: settings.palette - goalColors.length, rng });

  return {
    variant: 'paint',
    words: settings.words,
    promptKey: two ? 'chameleon.task.paintTwo' : 'chameleon.task.paint',
    params: two
      ? { thingA: goals[0].thing, colorA: goals[0].color, thingB: goals[1].thing, colorB: goals[1].color }
      : { thing: goals[0].thing, color: goals[0].color },
    areas: shuffle(areas, rng),
    palette: shuffle([...goalColors, ...others], rng),
    goals,
    answer: goals.map((goal) => `${goal.thing}:${goal.color}`).join('+'),
  };
}
