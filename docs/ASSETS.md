# Assets

Third-party files in `public/models/`. All of them are CC0 (public domain); crediting is voluntary, and we do it here.
The rabbit's jump-and-run (its sprites, traps, backgrounds and ground) is pixel art painted in code at runtime (`src/minigames/rabbit/art/`), without image files.
Everything else in the 3D world (owl, octopus, chameleon, rooster, frog, squirrel, stands with their signs and decoration, lamp posts, jetty, water, sky, sun, moon, stars, clouds, paths, plaza, fountain, benches, flower beds, signposts, welcome arch) is built in code in `src/world/`. So are the heads and tails of the cat and fox avatars (`src/world/animals/animalChild.js`), which walk upright on the body of the girl's model. Cube Pets has no frog and no squirrel; these six are built from bevelled blocks in the Cube Pets style (`src/world/animals/`). The elephant, the parrot, the beaver, the penguin and the dog are also built in code (`src/world/models.js`, `src/world/animals/`), as placeholders until their Cube Pets model has loaded. Signs, tiles and clock faces are drawn at runtime onto a canvas (`src/world/standDecor.js`), without font files; the animal pictures on the signposts, the welcome arch and the elephant's sign are the system's emoji. The dog's faces in its mini-game are drawn as SVG in code (`src/ui/dog.js`), the beaver's puzzle pictures on a canvas with system emoji (`src/ui/beaverArt.js`).

| File(s) | Used for | Source | Licence |
| --- | --- | --- | --- |
| `pets/animal-fox.glb` | Grown-up fox | [Cube Pets 2.0 by Kenney](https://kenney.nl/assets/cube-pets) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `pets/animal-bee.glb` | Grown-up bee at the shapes stand (wings flap in code) | [Cube Pets 2.0 by Kenney](https://kenney.nl/assets/cube-pets) | CC0 1.0 |
| `pets/animal-bunny.glb` | Grown-up rabbit at the jump-and-run stand (hops in code) | [Cube Pets 2.0 by Kenney](https://kenney.nl/assets/cube-pets) | CC0 1.0 |
| `pets/animal-elephant.glb`, `pets/animal-parrot.glb`, `pets/animal-beaver.glb`, `pets/animal-penguin.glb`, `pets/animal-dog.glb` | Grown-up elephant, parrot, beaver, penguin and dog | [Cube Pets 2.0 by Kenney](https://kenney.nl/assets/cube-pets) | CC0 1.0 |
| `pets/animal-polar.glb` | Grown-up bear (recoloured brown in code by moving its texture coordinates) | [Cube Pets 2.0 by Kenney](https://kenney.nl/assets/cube-pets) | CC0 1.0 |
| `pets/Textures/colormap.png` | Colour atlas of the Cube Pets models | [Cube Pets 2.0 by Kenney](https://kenney.nl/assets/cube-pets) | CC0 1.0 |
| `characters/character-female-b.glb` | Girl avatar, and the body of the cat and fox avatars (repainted in code to fur, paws and their own shirt colour; the human head is hidden) | [Mini Characters by Kenney](https://kenney.nl/assets/mini-characters) | CC0 1.0 |
| `characters/character-male-f.glb` | Boy avatar | [Mini Characters by Kenney](https://kenney.nl/assets/mini-characters) | CC0 1.0 |
| `characters/Textures/colormap.png` | Colour atlas of the Mini Characters models | [Mini Characters by Kenney](https://kenney.nl/assets/mini-characters) | CC0 1.0 |
| `nature/tree_*.glb` (default, oak, fat, detailed, palmDetailedTall, palmShort) | Trees and palms | [Nature Kit 2.1 by Kenney](https://kenney.nl/assets/nature-kit) | CC0 1.0 |
| `nature/plant_bush*.glb`, `flower_*.glb`, `mushroom_redGroup.glb`, `stump_round.glb`, `log.glb`, `stone_*.glb`, `lily_large.glb` | Bushes, flowers, mushrooms, stumps, logs, beach stones, lily pads | [Nature Kit 2.1 by Kenney](https://kenney.nl/assets/nature-kit) | CC0 1.0 |

The Nature Kit colours are replaced in code (`NATURE_COLORS` in `src/world/island.js`) so they fit a sunny island.

## Adding a model

1. Check on the source page that the licence is CC0.
2. Put the `.glb` (and its texture folder, if it has one) under `public/models/`.
3. Load it with `createModelSlot` or `loadModel` from `src/world/assets.js`, with a primitive placeholder.
4. Add a row to the table above.
