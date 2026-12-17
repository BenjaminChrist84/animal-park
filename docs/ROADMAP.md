# Roadmap

What is planned but not built yet. Settled terms are in [GLOSSARY.md](../GLOSSARY.md), settled decisions in [adr/](adr/).

## Later

- **More animals and mini-games.** The octopus maze, the bear's Connect Four, the chameleon (colours), the bee (shapes), the rooster (telling the time) and the rabbit's jump-and-run over five courses are built; the chameleon, the bee and the rooster pick one variant per round. Each mini-game decides what "completed" means and reports `{ completed, mistakes }`.
  - Built, on the outer round path: the elephant (memory: pairs and "what is missing?"), the parrot (words in the practice language, using the owl's picture words) and the frog (repeat a growing tune).
  - In progress, on the last free places of the outer round path: the squirrel at 135 degrees (sorting: by kind, by size and "what does not belong?"), the beaver at 180 (puzzles of 4 to 16 pieces), the penguin at 225 ("where is ...?" and, from 6 years, laying a path with arrows) and the dog at 270 (feelings: faces, and from 6 years short situations). Each of them keeps its model, stand decoration and mini-game in files of its own (`src/world/animals/`, `src/world/standDecor/`, `src/minigames/<animal>/`).
  - The island has no free place left: a further animal needs a new place first.
  - Ask before inventing other animals.
- **More input.** Keyboard (arrows, WASD, Enter, Escape) works. Still to come: gamepad, later hand gestures by camera and spoken answers by microphone. All of them only add translators in `src/input/` (ADR 0001).
- **3D models.** Avatars, fox, bear, bee, rabbit, trees and plants are CC0 models from Kenney (see [ASSETS.md](ASSETS.md)). The owl and the octopus are built in code in the same style, as Cube Pets has neither; maybe own models later. The island follows the device's local time (day, sunset, night with moon and lamps; `src/world/daylight.js`).
- **Accounts.** Progress is stored per browser only. Accounts with sync across devices would need a backend; deliberately postponed.
