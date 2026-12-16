# Roadmap

What is planned but not built yet. Settled terms are in [GLOSSARY.md](../GLOSSARY.md), settled decisions in [adr/](adr/).

## Next: the owl's mini-game (letters and words)

- Content follows the profile's language: German words for German, Swedish words for Swedish.
- 100 words per language, each with an emoji as its picture (e.g. 🐶 Hund / hund).
- The user checks the Swedish list before it ships.
- Answers with pictures for the youngest children, who cannot read yet; everything is read aloud.
- Reuse the quiz flow (`src/minigames/quizGame.js`, `round.js`, `progress.js`): register the owl in `src/minigames/registry.js`.
- Step ideas from easy to hard: recognise a first letter, match picture to word, missing letter, spell a word.

## Later

- **More animals and mini-games.** The user has ideas for more animals; ask before inventing them. Non-quiz mini-games are planned too, e.g. Connect Four against a grown-up animal and mazes. Each mini-game decides what "completed" means and reports `{ completed, mistakes }`.
- **Medal collection.** Today a new medal is worn automatically. Once there are two medals, add a collection where the child chooses which medal the avatar wears.
- **More input.** WASD/keyboard and gamepad, later hand gestures by camera and spoken answers by microphone. All of them only add translators in `src/input/` (ADR 0001).
- **3D models.** Replace the primitive placeholder models with CC0 low-poly models (Kenney, Quaternius); maybe own models later.
- **Obstacles.** The avatar currently walks through trees.
- **Background music.** Sound effects and a mute button exist already.
- **Accounts.** Progress is stored per browser only. Accounts with sync across devices would need a backend; deliberately postponed.
