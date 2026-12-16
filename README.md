# Animal Park

A 3D learning app for children aged 4–10. Children walk around an island, visit animals at their stands and play mini-games that match each animal, such as maths with the clever fox or words with the owl. The tasks adapt to the child's age.

The app runs entirely in the browser. Profiles and progress are stored in `localStorage`; there is no backend.

## Features so far

- Profiles with name, age, avatar (girl, boy, cat, fox) and language, several per device
- Deleting a profile is guarded by a parent gate (a multiplication task)
- German and Swedish, switchable with a flag while on the island; texts are read aloud
- A low-poly island with two stands (fox and owl); tap or click to walk
- Mini-games are not built yet: the animals greet the child and say the game is coming soon

## Getting started

Requires Node.js 20 or later.

```sh
npm install
npm run dev       # dev server at http://localhost:5173
npm test          # unit tests
npm run build     # production build in dist/
npm run preview   # serve the production build
```

To try it on a tablet in the same network, run `npm run dev -- --host` and open the shown network address.

## Project structure

```
src/
  main.js          app flow: profile screens, island, stand dialogs
  storage/         profiles and progress in localStorage
  i18n/            child-facing texts (de.json, sv.json)
  input/           input layer: devices -> generic commands
  world/           Three.js scene, island, stands, models, player
  ui/              HTML overlays
  speech.js        read-aloud via the Web Speech API
```

## Docs

- [GLOSSARY.md](GLOSSARY.md): the project's terms (profile, avatar, stand, star, medal, …)
- [docs/adr/](docs/adr/): architecture decisions

## Conventions

All code, comments and docs are in English. Only texts that children see are in German or Swedish, and they live in `src/i18n/`.
