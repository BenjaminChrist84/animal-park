# Animal Park

A 3D learning app for children aged 4–10. Children walk around an island, visit animals at their stands and play mini-games that match each animal, such as maths with the clever fox or words with the owl. The tasks adapt to the child's age.

The app runs entirely in the browser. Profiles and progress are stored in `localStorage`; there is no backend.

## Features so far

- Profiles with name, age, avatar (girl, boy, cat, fox) and language, several per device
- Deleting a profile is guarded by a parent gate (a multiplication task)
- Switching the avatar at any time, from the profile card ("Avatar wechseln"). Tapping the name on the island opens "Wer spielt?" with the playing child's card marked ("Das bist du"): another card switches the child, the own card's "Avatar wechseln" the avatar, ✕ goes back to the island. Each avatar shows its own stars and medals; before switching to one that starts at 0 stars, the child is asked by name and told that the old avatar keeps its stars. Open stands and difficulty steps stay with the child
- A parent area ("Für Eltern" on the profile list, behind the same gate): per child each animal's stars, medal, difficulty step and when it was last played; parents can raise or lower the step with − and +, and choose whether the stands open one by one or are all open
- Challenge mode, on by default for every profile: at first only the chameleon and the bee are open; every 2 stars (of all the child's avatars together) open the next stand, easy games first. A closed stand is covered, roped off and locked, and its animal sleeps. A star that opens a stand says so on the result screen, and back on the island the stand opens with fireworks. Parents can switch it off per profile in the parent area ("Stände: Alle Stände offen"); opening is computed from the stars, so no stand closes again
- German and Swedish, switchable with a flag while on the island; texts are read aloud, and tapping any text that is not a button (a task bubble, a hint, the result) reads it again
- Every mini-game closes with the same big round ✕ in the top left corner. The result screen shows one big star for a round that earned one, with the sum at that animal below it; a good round with all 5 stars already shows the animal's medal and praise instead
- A low-poly island laid out like a small theme park: eight stands around a round path, a plaza with a fountain, signposts and a welcome arch by the jetty. Tap the front of a stand (counter, animal or sign) and the avatar walks there along the paths; a tap on its roof, back or beside it, or on the ground, walks there freely, and so do the arrow keys. Far stands also count a tap close to them. The camera turns slowly so each stand is seen from the front; trees and stands between the camera and the avatar turn see-through
- Fox mini-game: maths in 10 difficulty steps, from counting to division. Rounds have 5, 10 or 15 tasks depending on age; a round without mistakes earns a star, and 5 stars earn the fox medal, which the avatar wears
- The difficulty step goes up after a perfect round and down after a round with mistakes
- Rabbit mini-game: a jump-and-run in a 16-bit pixel look over five courses (meadow, forest, cave, beach, cloud peaks). Tap to jump, hold to jump higher; carrots are a bonus, each course gives one star, and older children race a timer
- Frog mini-game: repeat a growing tune, like "Simon says". The big frog plays its little frogs on lily pads (each with its own pentatonic tone, and each lights up and hops, so it also works muted); the tune grows by one tone after every right repeat until the target length (3 to 17 tones) is reached. Mistakes only mean listening again
- Elephant mini-game: memory games over 8 difficulty steps. Each round is either a memory board (find the pairs; a star with at most 3 mistakes, counting only cards the child had already seen) or "What is missing?" (look at pictures, one disappears, tap the missing one; a star without mistakes)
- Parrot mini-game: words in the other language (German children practise Swedish, Swedish children German). The parrot says a word and the child taps its picture; from 6 the word is also written, from 8 the child also picks the written word for a picture. Without a voice for that language on the device, the word is shown written
- Dog mini-game: feelings. The dog, drawn in code, shows a feeling (happy, sad, angry, scared, surprised; tired at high steps) and the child taps the matching face; from 6 short situations read aloud are mixed in ("The ice cream falls on the ground. How does the rabbit feel?"). Higher steps show subtler faces and more choices
- Penguin mini-game: directions. "Where is …?": tap the thing above, below, left of, right of, in front of or behind the penguin (later a second reference, mixed things and diagonals). From 6 also "Lay a path": lay arrow cards, press go, and the penguin walks them over the ice floes to the fish (first steps into programming). A missed run sends it back to the start with the cards kept; after two misses paw prints show the way
- Beaver mini-game: puzzles. The beaver builds a picture with the child: tap a piece, then its place. 4 to 24 interlocking pieces, a faint preview in the frame at low steps and a small box picture at high ones; a round is 1 to 3 pictures. After two wrong tries with a piece its place glows. The eight scenes are drawn in code
- Squirrel mini-game: sorting. Tap a thing, then the right basket (by kind, later closer groups and colours), put things in order by size (later big to small and by real size: ant, mouse, cat, …), or find the one that does not belong
- Short sound effects and calm island music (softer at night), both generated in code, with one mute button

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
  progress/        challenge mode: which stands the stars open (no DOM)
  storage/         profiles and progress in localStorage
  parentArea/      what the parent area shows and changes (no DOM)
  i18n/            child-facing texts (de.json, sv.json)
  input/           input layer: devices -> generic commands
  world/           Three.js scene, island, stands, models, player
  minigames/       mini-games: fox maths, quiz rounds, stars and steps
  ui/              HTML overlays
  speech.js        read-aloud via the Web Speech API
  sound.js         sound effects via the Web Audio API
  music/           island background music: score, look-ahead scheduler, synthesized instruments
```

## Docs

- [GLOSSARY.md](GLOSSARY.md): the project's terms (profile, avatar, stand, star, medal, …)
- [docs/adr/](docs/adr/): architecture decisions

## Conventions

All code, comments and docs are in English. Only texts that children see are in German or Swedish, and they live in `src/i18n/`.
