# Roadmap

What is planned but not built yet. Settled terms are in [GLOSSARY.md](../GLOSSARY.md), settled decisions in [adr/](adr/).

## Later

- **More animals and mini-games.** The octopus maze and the bear's Connect Four are built. Next animals: the chameleon with colours, the bee with shapes, the rooster with telling the time; their games are still open. Ask before inventing other animals too. Each mini-game decides what "completed" means and reports `{ completed, mistakes }`.
- **More input.** Keyboard (arrows, WASD, Enter, Escape) works. Still to come: gamepad, later hand gestures by camera and spoken answers by microphone. All of them only add translators in `src/input/` (ADR 0001).
- **3D models.** Avatars, fox, bear, trees and plants are CC0 models from Kenney (see [ASSETS.md](ASSETS.md)). The owl and the octopus are built in code in the same style, as Cube Pets has neither; maybe own models later.
- **Obstacles.** The avatar currently walks through trees.
- **Background music.** Sound effects and a mute button exist already.
- **Accounts.** Progress is stored per browser only. Accounts with sync across devices would need a backend; deliberately postponed.
