# Roadmap

What is planned but not built yet. Settled terms are in [GLOSSARY.md](../GLOSSARY.md), settled decisions in [adr/](adr/).

## Later

- **More animals and mini-games.** The octopus maze, the bear's Connect Four, the chameleon (colours), the bee (shapes) and the rooster (telling the time) are built; the last three pick one variant per round. Next: the rabbit with a jump-and-run over five courses (settled in GLOSSARY.md: course, carrots, timer from about 8 years); its stand is built. Ask before inventing other animals too. Each mini-game decides what "completed" means and reports `{ completed, mistakes }`.
- **More input.** Keyboard (arrows, WASD, Enter, Escape) works. Still to come: gamepad, later hand gestures by camera and spoken answers by microphone. All of them only add translators in `src/input/` (ADR 0001).
- **3D models.** Avatars, fox, bear, bee, rabbit, trees and plants are CC0 models from Kenney (see [ASSETS.md](ASSETS.md)). The owl and the octopus are built in code in the same style, as Cube Pets has neither; maybe own models later. The island follows the device's local time (day, sunset, night with moon and lamps; `src/world/daylight.js`).
- **Obstacles.** Tapping a stand walks the avatar along the paths (`src/world/pathfinding.js`), but tapping the ground or the arrow keys still walk straight, through trees and stands.
- **Accounts.** Progress is stored per browser only. Accounts with sync across devices would need a backend; deliberately postponed.
