# Roadmap

What is planned but not built yet. Settled terms are in [GLOSSARY.md](../GLOSSARY.md), settled decisions in [adr/](adr/).

## Later

- **More animals and mini-games.** The octopus maze, the bear's Connect Four, the chameleon (colours), the bee (shapes), the rooster (telling the time) and the rabbit's jump-and-run over five courses are built. Each mini-game decides what "completed" means and reports `{ completed, mistakes }`.
  - Built, on the outer round path: the elephant (memory: pairs and "what is missing?"), the parrot (words in the practice language), the frog (repeat a growing tune), the squirrel (sorting), the beaver (puzzles), the penguin ("where is ...?" and laying a path with arrows) and the dog (feelings). The last four keep their model, stand decoration and mini-game in files of their own (`src/world/animals/`, `src/world/standDecor/`, `src/minigames/<animal>/`); a further animal should do the same. Every mini-game describes itself in its `index.js` and is loaded only at its stand (`src/minigames/registry.js`).
  - The island has no free place left: a further animal needs a new place first.
  - Ask before inventing other animals.
- **More input.** Keyboard (arrows, WASD, Enter, Escape, Backspace) works. Still to come: gamepad, later hand gestures by camera and spoken answers by microphone. All of them only add translators in `src/input/` (ADR 0001).
- **3D models.** The girl and boy avatars, fox, bear, bee, rabbit, elephant, parrot, beaver, penguin, dog, trees and plants are CC0 models from Kenney (see [ASSETS.md](ASSETS.md)). The owl, the octopus, the chameleon, the rooster, the frog and the squirrel are built in code in the same style, as Cube Pets has none of them; the cat and fox avatars walk upright on the girl's body with heads and tails built in code; maybe own models later. The island follows the device's local time (day, sunset, night with moon and lamps; `src/world/daylight.js`).
- **Accounts.** Progress is stored per browser only. Accounts with sync across devices would need a backend; deliberately postponed.
