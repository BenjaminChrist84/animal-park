# Roadmap

What is planned but not built yet. Settled terms are in [GLOSSARY.md](../GLOSSARY.md), settled decisions in [adr/](adr/).

## Later

- **More animals and mini-games.** The octopus maze and the bear's Connect Four are built. In progress: the chameleon with colours (camouflage, find the colour, paint by instruction), the bee with shapes (fill the honeycomb, shape patterns, build a picture) and the rooster with telling the time (the day, read the clock, set the clock). Each round picks one of the three variants at random among those that suit the child's step. Ask before inventing other animals too. Each mini-game decides what "completed" means and reports `{ completed, mistakes }`.
- **More input.** Keyboard (arrows, WASD, Enter, Escape) works. Still to come: gamepad, later hand gestures by camera and spoken answers by microphone. All of them only add translators in `src/input/` (ADR 0001).
- **3D models.** Avatars, fox, bear, trees and plants are CC0 models from Kenney (see [ASSETS.md](ASSETS.md)). The owl and the octopus are built in code in the same style, as Cube Pets has neither; maybe own models later. The island follows the device's local time (day, sunset, night with moon and lamps; `src/world/daylight.js`).
- **Obstacles.** The avatar currently walks through trees.
- **Background music.** Sound effects and a mute button exist already.
- **Accounts.** Progress is stored per browser only. Accounts with sync across devices would need a backend; deliberately postponed.
