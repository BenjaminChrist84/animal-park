import './style.css';
import { createStore } from './storage/store.js';
import { detectLanguage, translate } from './i18n/index.js';
import { createSpeech } from './speech.js';
import { createSound } from './sound.js';
import { createMusic } from './music/music.js';
import { COMMANDS, createCommandBus } from './input/commands.js';
import { attachPointerInput } from './input/pointerInput.js';
import { attachKeyboardInput } from './input/keyboardInput.js';
import { createWorld } from './world/world.js';
import { renderProfileList, renderProfileForm, renderParentGate, renderMedalCollection } from './ui/screens.js';
import { renderHud, renderStandDialog } from './ui/island.js';
import { MINI_GAMES } from './minigames/registry.js';

const canvas = document.getElementById('scene');
const overlayRoot = document.getElementById('overlay');
const hudRoot = document.getElementById('hud');
const dialogRoot = document.getElementById('dialog');
const gameRoot = document.getElementById('game');

const store = createStore();
const speech = createSpeech();
const sound = createSound();
const commands = createCommandBus();
const world = createWorld(canvas);
const music = createMusic({ sound, isSpeaking: () => speech.speaking, isNight: () => world.isNight() });

let language = detectLanguage(navigator.language);
let activeProfile = null;
let openStandId = null;
let activeGame = null;

const t = (key, params) => translate(language, key, params);

// The music plays on the island only, not in the menus or during a mini-game.
function updateMusic() {
  music.setActive(Boolean(activeProfile) && !activeGame);
}

function setLanguage(next) {
  language = next;
  document.documentElement.lang = next;
  document.title = t('app.title');
}

function show(root, node) {
  root.replaceChildren(...(node ? [node] : []));
  root.hidden = !node;
}

// --- Profiles ---------------------------------------------------------------

function showProfileList() {
  activeProfile = null;
  updateMusic();
  closeStand();
  show(hudRoot, null);

  const profiles = store.listProfiles();
  if (profiles.length === 0) return showProfileForm();

  show(
    overlayRoot,
    renderProfileList({
      profiles,
      t,
      language,
      hasMedals: (profile) => MEDAL_ANIMALS.some((animal) => store.hasMedal(profile.id, animal)),
      onLanguage: (next) => {
        setLanguage(next);
        showProfileList();
      },
      onChoose: enterIsland,
      onNew: () => showProfileForm(),
      onDelete: showParentGate,
      onMedals: showMedalCollection,
    }),
  );
}

// Animals that hand out medals: those with a mini-game.
const MEDAL_ANIMALS = Object.keys(MINI_GAMES);

// The collection speaks the profile's language, like the island does.
function showMedalCollection(profile) {
  setLanguage(profile.language);
  show(
    overlayRoot,
    renderMedalCollection({
      t,
      profile,
      animals: MEDAL_ANIMALS,
      starsOf: (animal) => store.getStars(profile.id, animal),
      worn: store.getWornMedal(profile.id),
      onWear: (animal) => {
        store.setWornMedal(profile.id, animal);
        sound.star();
        speech.speak(t('medals.chosen', { medal: t(`medal.${animal}`) }), language);
        showMedalCollection(profile);
      },
      onBack: showProfileList,
    }),
  );
}

function showProfileForm(initial) {
  show(
    overlayRoot,
    renderProfileForm({
      t,
      language,
      initial,
      canGoBack: store.listProfiles().length > 0,
      onLanguage: (next, draft) => {
        setLanguage(next);
        showProfileForm(draft);
      },
      onCreate: (draft) => enterIsland(store.createProfile(draft)),
      onBack: showProfileList,
    }),
  );
}

function showParentGate(profile) {
  const gate = renderParentGate({
    t,
    profile,
    onConfirm: () => {
      store.deleteProfile(profile.id);
      showProfileList();
    },
    onCancel: () => gate.node.remove(),
  });
  overlayRoot.append(gate.node);
  gate.focus();
}

// --- Island -----------------------------------------------------------------

function enterIsland(profile) {
  activeProfile = profile;
  setLanguage(profile.language);
  show(overlayRoot, null);
  world.player.setAvatar(profile.avatar);
  world.player.setMedal(store.getWornMedal(profile.id));
  world.resetPlayer();
  showHud();
  updateMusic();
}

function showHud() {
  show(
    hudRoot,
    renderHud({
      profile: activeProfile,
      t,
      inGame: Boolean(activeGame),
      muted: sound.muted,
      onToggleSound: () => {
        sound.toggleMuted();
        showHud();
      },
      onSwitchProfile: showProfileList,
      // Switching the language is allowed on the island, not during a mini-game.
      onLanguage: (next) => {
        store.updateProfile(activeProfile.id, { language: next });
        setLanguage(next);
        showHud();
        if (openStandId) openStand(openStandId);
      },
    }),
  );
}

function openStand(id, text = t(`stand.${id}.greeting`, { name: activeProfile.name })) {
  openStandId = id;
  show(
    dialogRoot,
    renderStandDialog({
      animal: id,
      text,
      t,
      onRepeat: () => speech.speak(text, language),
      onPlay: () => (MINI_GAMES[id] ? startGame(id) : openStand(id, t('stand.comingSoon'))),
      onBye: closeStand,
    }),
  );
  speech.speak(text, language);
}

function startGame(animal) {
  closeStand();
  const game = MINI_GAMES[animal];
  world.setPaused(true);
  music.setActive(false);
  activeGame = game.start({
    game,
    animal,
    profile: activeProfile,
    age: store.ageOf(activeProfile),
    store,
    t,
    language,
    speech,
    sound,
    commands,
    show: (node) => show(gameRoot, node),
    onMedal: (medal) => world.player.setMedal(medal),
    onExit: () => {
      world.setPaused(false);
      activeGame = null;
      show(gameRoot, null);
      showHud();
      updateMusic();
    },
  });
  showHud();
}

function closeStand() {
  openStandId = null;
  speech.stop();
  show(dialogRoot, null);
}

commands.subscribe((command) => {
  // A running mini-game handles commands itself.
  if (!activeProfile || activeGame) return;

  if (command.type === COMMANDS.SELECT) {
    closeStand();
    const { target } = command;
    if (target.kind === 'stand') {
      // The avatar walks along the park's paths to the stand.
      world.walkToStand(target.id, () => openStand(target.id));
    } else {
      world.walkToPoint(target.point);
    }
  } else if (command.type === COMMANDS.DIRECTION) {
    closeStand();
    world.walkInDirection(command);
  } else if (command.type === COMMANDS.BACK) {
    closeStand();
  }
});

attachPointerInput(canvas, { pick: world.pick, emit: commands.emit });
attachKeyboardInput(window, { emit: commands.emit });
// Browsers allow speech and audio only after a first tap or key press.
function unlockAudio() {
  speech.unlock();
  sound.unlock();
  music.unlock();
}
window.addEventListener('pointerdown', unlockAudio, { once: true });
window.addEventListener('keydown', unlockAudio, { once: true });
document.addEventListener('visibilitychange', () => music.setVisible(!document.hidden));

setLanguage(language);
showProfileList();
