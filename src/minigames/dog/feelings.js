// The feelings of the dog's mini-game and the short situations (see tasks.js).
// The texts are in the translation files: "dog.feeling.<feeling>" and
// "dog.situation.<id>"; here are only the ids, the answer faces and the pictures.

// In the order the answer faces stand on the screen.
export const FEELINGS = ['happy', 'sad', 'angry', 'scared', 'surprised', 'tired'];

// The answer buttons: one face per feeling.
export const FEELING_EMOJIS = {
  happy: '😄',
  sad: '😢',
  angry: '😠',
  scared: '😨',
  surprised: '😮',
  tired: '😴',
};

// Short everyday situations with one clear feeling, kind and never frightening.
// `scene`: a few pictures shown with the sentence; they never show a face, so
// they do not give the answer away. `hard`: the feeling has to be worked out a
// little more (only at the highest step).
export const SITUATIONS = [
  { id: 'present', feeling: 'happy', scene: ['🐰', '🎁'] },
  { id: 'birthdayCake', feeling: 'happy', scene: ['🐻', '🎂'] },
  { id: 'winsRace', feeling: 'happy', scene: ['🦊', '🏆'] },
  { id: 'iceCreamFalls', feeling: 'sad', scene: ['🐰', '🍦', '⬇️'] },
  { id: 'balloonFliesAway', feeling: 'sad', scene: ['🐻', '🎈', '☁️'] },
  { id: 'rainNoPlaying', feeling: 'sad', scene: ['🦉', '🌧️', '⚽'] },
  { id: 'nutTaken', feeling: 'angry', scene: ['🐿️', '🌰', '✋'] },
  { id: 'towerKnockedOver', feeling: 'angry', scene: ['🦫', '🧱', '💥'] },
  { id: 'queueJumping', feeling: 'angry', scene: ['🐓', '🚶', '🚶'] },
  { id: 'thunder', feeling: 'scared', scene: ['🐰', '⛈️'] },
  { id: 'rustleInTheDark', feeling: 'scared', scene: ['🦔', '🌙', '🌳'] },
  { id: 'bigDogBarks', feeling: 'scared', scene: ['🐱', '🐕', '💬'] },
  { id: 'elephantInGarden', feeling: 'surprised', scene: ['🐰', '🐘', '🌷'] },
  { id: 'snowInSummer', feeling: 'surprised', scene: ['🐸', '☀️', '❄️'] },
  { id: 'frogInBox', feeling: 'surprised', scene: ['🦉', '📦', '🐸'] },
  { id: 'playedAllDay', feeling: 'tired', scene: ['🐻', '🌙'] },
  { id: 'awakeAllNight', feeling: 'tired', scene: ['🐓', '🌙', '⭐'] },
  { id: 'workedAllDay', feeling: 'tired', scene: ['🐿️', '🌰', '🌰', '🌰'] },
  { id: 'grandmaVisits', feeling: 'happy', scene: ['🐰', '👵', '🏡'], hard: true },
  { id: 'friendHasNoTime', feeling: 'sad', scene: ['🐧', '🧸'], hard: true },
  { id: 'scribbledPicture', feeling: 'angry', scene: ['🐻', '🖼️', '🖍️'], hard: true },
  { id: 'kittenInTree', feeling: 'scared', scene: ['🐱', '🌳'], hard: true },
  { id: 'cowCrows', feeling: 'surprised', scene: ['🐓', '🐄', '🎶'], hard: true },
];
