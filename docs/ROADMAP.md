# Roadmap

What is planned but not built yet. Settled terms are in [GLOSSARY.md](../GLOSSARY.md), settled decisions in [adr/](adr/).

## Later

- **More animals and mini-games.** The user has ideas for more animals; ask before inventing them. Non-quiz mini-games are planned too, e.g. Connect Four against a grown-up animal and mazes. Each mini-game decides what "completed" means and reports `{ completed, mistakes }`.
- **Medal collection.** Today a new medal is worn automatically. Once there are two medals, add a collection where the child chooses which medal the avatar wears.
- **More input.** WASD/keyboard and gamepad, later hand gestures by camera and spoken answers by microphone. All of them only add translators in `src/input/` (ADR 0001).
- **3D models.** Replace the primitive placeholder models with CC0 low-poly models (Kenney, Quaternius); maybe own models later.
- **Obstacles.** The avatar currently walks through trees.
- **Background music.** Sound effects and a mute button exist already.
- **Accounts.** Progress is stored per browser only. Accounts with sync across devices would need a backend; deliberately postponed.
