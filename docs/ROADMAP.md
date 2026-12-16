# Roadmap

What is planned but not built yet. Settled terms are in [GLOSSARY.md](../GLOSSARY.md), settled decisions in [adr/](adr/).

## Later

- **More animals and mini-games.** The octopus maze is built (`src/minigames/octopus/`). Next: the bear with Connect Four against the child. After them: the chameleon with colours, the bee with shapes, the rooster with telling the time; their games are still open. Ask before inventing other animals too. Like the octopus, the bear is not a quiz: each mini-game decides what "completed" means and reports `{ completed, mistakes }`.
- **More input.** WASD/keyboard and gamepad, later hand gestures by camera and spoken answers by microphone. All of them only add translators in `src/input/` (ADR 0001).
- **3D models.** Avatars, fox, bear, trees and plants are CC0 models from Kenney (see [ASSETS.md](ASSETS.md)). The owl and the octopus are built in code in the same style, as Cube Pets has neither; maybe own models later.
- **Obstacles.** The avatar currently walks through trees.
- **Background music.** Sound effects and a mute button exist already.
- **Accounts.** Progress is stored per browser only. Accounts with sync across devices would need a backend; deliberately postponed.
