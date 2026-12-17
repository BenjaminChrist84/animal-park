// The mini-games per animal. An animal without an entry shows "coming soon".
// Each mini-game lives in its own folder and describes itself in its index.js as
// `game = { start, startStepForAge, maxStep, createTask? }` (null while it is not
// built). The files are loaded only when a child comes to the stand, so the island
// opens without the code of fifteen games. `start` runs the game; it receives the
// entry as `game` (see startGame in main.js).
export const MINI_GAMES = {
  fox: () => import('./fox/index.js'),
  owl: () => import('./owl/index.js'),
  octopus: () => import('./octopus/index.js'),
  bear: () => import('./bear/index.js'),
  chameleon: () => import('./chameleon/index.js'),
  bee: () => import('./bee/index.js'),
  rooster: () => import('./rooster/index.js'),
  rabbit: () => import('./rabbit/index.js'),
  frog: () => import('./frog/index.js'),
  elephant: () => import('./elephant/index.js'),
  parrot: () => import('./parrot/index.js'),
  squirrel: () => import('./squirrel/index.js'),
  beaver: () => import('./beaver/index.js'),
  penguin: () => import('./penguin/index.js'),
  dog: () => import('./dog/index.js'),
};

// The mini-game of `animal`, or null when it has none (yet). Loading starts at the
// first call; later calls get the same promise.
const loading = new Map();
export function loadMiniGame(animal) {
  const load = MINI_GAMES[animal];
  if (!load) return Promise.resolve(null);
  if (!loading.has(animal)) {
    loading.set(animal, load().then((module) => module.game ?? null).catch((error) => {
      loading.delete(animal); // a failed download may work next time
      throw error;
    }));
  }
  return loading.get(animal);
}
