import './style.css';
import { createStore } from './storage/store.js';
import { detectLanguage, translate, SPEECH_LOCALES } from './i18n/index.js';
import { createSpeech } from './speech.js';
import { createSound } from './sound.js';
import { createMusic } from './music/music.js';
import { COMMANDS, createCommandBus } from './input/commands.js';
import { attachPointerInput } from './input/pointerInput.js';
import { attachKeyboardInput } from './input/keyboardInput.js';
import { createWorld } from './world/world.js';
import { medalStands } from './world/standMedal.js';
import { renderTitle, renderProfileList, renderProfileForm, renderParentGate, renderMedalCollection, renderAvatarChooser, renderAvatarConfirm } from './ui/screens.js';
import { renderParentArea } from './ui/parentArea.js';
import { buildOverview, changeStep } from './parentArea/overview.js';
import { renderHud, renderStandDialog } from './ui/island.js';
import { attachReadAloud } from './ui/readAloud.js';
import { MINI_GAMES, loadMiniGame } from './minigames/registry.js';
import { STAND_ORDER, nextStand, openStands, starsMissing } from './progress/stands.js';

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
// While an overlay with a ✕ is open (the medal collection, the avatar chooser):
// closes its topmost part, as Escape (`back`) does.
let overlayBack = null;

const t = (key, params) => translate(language, key, params);

// --- Challenge mode (GLOSSARY.md) ---------------------------------------------
// Which stands are open is computed from the stars every time, never stored.

const ALL_STANDS = new Set(STAND_ORDER);

function standsOf(profile) {
  return { challengeMode: store.isChallengeMode(profile.id), totalStars: store.getTotalStars(profile.id) };
}

function isClosed(id) {
  return Boolean(activeProfile) && starsMissing(id, standsOf(activeProfile)) > 0;
}

// The animals whose medal the profile's current avatar has: it hangs at their stands.
function medalsOf(profile) {
  return profile ? medalStands(STAND_ORDER, (animal) => store.hasMedal(profile.id, animal)) : new Set();
}

// Shows the island's stands open or closed for the active profile, with the
// current avatar's medals; behind the start screens all are open, without medals.
// The stands in `celebrate` open with fireworks, the medals in `newMedals` pop on.
function showOpenStands(celebrate = [], newMedals = []) {
  world.setOpenStands(activeProfile ? openStands(standsOf(activeProfile)) : ALL_STANDS, { celebrate });
  world.setStandMedals(medalsOf(activeProfile), { celebrate: newMedals });
}
world.onFirework(() => sound.firework());

// The music plays on the island and, more softly, on the start screens; not during a mini-game.
function updateMusic() {
  music.setActive(!activeGame, { menu: !activeProfile });
}

// The start screens share the mute button with the island HUD.
const toggleSound = () => sound.toggleMuted();
const say = (text) => speech.speak(text, language);

function setLanguage(next) {
  language = next;
  document.documentElement.lang = next;
  document.title = t('app.title');
}

function show(root, node) {
  if (root === overlayRoot) overlayBack = null;
  root.replaceChildren(...(node ? [node] : []));
  root.hidden = !node;
}

// --- Start screens ------------------------------------------------------------
// Behind them the camera circles the island (world.setShowcase).

// The first screen. Its play button is the first tap, which unlocks the music
// and the voice (see unlockAudio below); then the park greets the child.
function showTitle() {
  world.setShowcase(true);
  showOpenStands();
  updateMusic();
  const title = renderTitle({
    t,
    language,
    muted: sound.muted,
    onToggleSound: toggleSound,
    onLanguage: (next) => {
      setLanguage(next);
      showTitle();
    },
    onStart: () => {
      const hasProfiles = store.listProfiles().length > 0;
      showProfileList();
      say(hasProfiles ? `${t('title.welcome')} ${t('profiles.whoIsPlaying')}` : `${t('title.welcome')} ${t('form.name')}`);
    },
  });
  show(overlayRoot, title.node);
  title.focus();
}

// "Wer spielt?" (GLOSSARY.md: "Avatar"). From the island (`fromIsland`, a tap on
// the name badge) the child stays on the island behind the list: its own card is
// marked, and ✕, back or a tap on that card return there unchanged.
function showProfileList({ fromIsland = false } = {}) {
  const current = fromIsland ? activeProfile : null;
  closeStand();
  show(hudRoot, null);
  if (current) {
    world.player.stop();
  } else {
    activeProfile = null;
    updateMusic();
    world.setShowcase(true);
    showOpenStands();
  }

  const profiles = store.listProfiles();
  if (profiles.length === 0) return showProfileForm();
  const again = () => showProfileList({ fromIsland: Boolean(current) });
  const backToIsland = () => {
    overlayBack = null;
    returnToIsland();
  };

  show(
    overlayRoot,
    renderProfileList({
      profiles,
      t,
      language,
      muted: sound.muted,
      hasMedals: (profile) => MEDAL_ANIMALS.some((animal) => store.hasMedal(profile.id, animal)),
      statsOf: (profile) => ({
        stars: MEDAL_ANIMALS.reduce((sum, animal) => sum + store.getStars(profile.id, animal), 0),
        medal: store.getWornMedal(profile.id),
      }),
      onToggleSound: toggleSound,
      onSpeak: say,
      currentId: current?.id ?? null,
      onClose: current ? backToIsland : null,
      onLanguage: (next) => {
        setLanguage(next);
        again();
      },
      onChoose: (profile) => (profile === current ? backToIsland() : enterIsland(profile)),
      onNew: () => showProfileForm(),
      onDelete: (profile) =>
        showParentGate({
          message: t('parentGate.deleteProfile', { name: profile.name }),
          confirmText: t('parentGate.confirm'),
          danger: true,
          onConfirm: () => {
            store.deleteProfile(profile.id);
            if (profile === current) showProfileList();
            else again();
          },
        }),
      onMedals: (profile) => showMedalCollection(profile, again),
      onSwitchAvatar: (profile) => showAvatarChooser(profile, again),
      onParents: () =>
        showParentGate({
          message: t('parentGate.openParents'),
          confirmText: t('parentGate.open'),
          onConfirm: () => showParentArea(profiles[0]),
        }),
    }),
  );
  if (current) overlayBack = backToIsland;
}

// Animals that hand out medals: those with a mini-game.
const MEDAL_ANIMALS = Object.keys(MINI_GAMES);

// The collection speaks the profile's language, like the island does.
function showMedalCollection(profile, back = showProfileList) {
  setLanguage(profile.language);
  show(
    overlayRoot,
    renderMedalCollection({
      t,
      profile,
      animals: MEDAL_ANIMALS,
      starsOf: (animal) => store.getStars(profile.id, animal),
      isClosed: (animal) => starsMissing(animal, standsOf(profile)) > 0,
      worn: store.getWornMedal(profile.id),
      muted: sound.muted,
      onToggleSound: toggleSound,
      onSpeak: say,
      onWear: (animal) => {
        store.setWornMedal(profile.id, animal);
        sound.star();
        speech.speak(t('medals.chosen', { medal: t(`medal.${animal}`) }), language);
        showMedalCollection(profile, back);
      },
      onBack: back,
    }),
  );
  overlayBack = back;
}

// Choosing another avatar (docs/adr/0002): stars and medals stay with each avatar,
// so a new one starts at 0 and the chooser says so first. The open stands and the
// difficulty steps belong to the profile and stay. It is opened from a card of the
// profile list: ✕ goes `back` there, a chosen figure goes straight to the island,
// to the same spot when it is the child already playing.
function showAvatarChooser(profile, back) {
  setLanguage(profile.language);
  let confirm = null;

  const leave = () => {
    overlayBack = null;
    if (profile === activeProfile) returnToIsland();
    else enterIsland(profile);
  };
  const cancel = () => {
    overlayBack = null;
    back();
  };
  const closeConfirm = () => {
    confirm.node.remove();
    confirm = null;
    speech.stop();
    chooser.focus();
  };
  const switchTo = (avatar, line) => {
    store.setAvatar(profile.id, avatar);
    sound.star();
    leave();
    say(line);
  };
  const choose = (avatar) => {
    if (avatar === profile.avatar) return leave();
    const { stars } = store.getAvatarProgress(profile.id, avatar);
    if (stars > 0) {
      return switchTo(avatar, stars === 1 ? t('avatars.welcomeBackOne') : t('avatars.welcomeBack', { stars }));
    }
    const fresh = t(`avatars.startFresh.${avatar}`);
    const rest = store.getAvatarProgress(profile.id, profile.avatar).stars > 0
      ? t('avatars.confirm', { fresh, keeps: t(`avatars.keeps.${profile.avatar}`) })
      : t('avatars.confirmNoStars', { fresh });
    const text = `${t(`avatars.ask.${avatar}`, { name: profile.name })} ${rest}`;
    confirm = renderAvatarConfirm({ t, avatar, text, onSpeak: say, onConfirm: () => switchTo(avatar, t('avatars.newStart')), onCancel: closeConfirm });
    overlayRoot.append(confirm.node);
    confirm.focus();
    say(text);
  };

  const chooser = renderAvatarChooser({
    t,
    profile,
    progressOf: (avatar) => store.getAvatarProgress(profile.id, avatar),
    muted: sound.muted,
    onToggleSound: toggleSound,
    onSpeak: say,
    onChoose: choose,
    onBack: cancel,
  });
  show(overlayRoot, chooser.node);
  overlayBack = () => (confirm ? closeConfirm() : cancel());
  chooser.focus();
  say(chooser.prompt);
}

function showProfileForm(initial) {
  show(
    overlayRoot,
    renderProfileForm({
      t,
      language,
      initial,
      canGoBack: store.listProfiles().length > 0,
      muted: sound.muted,
      onToggleSound: toggleSound,
      onSpeak: say,
      onLanguage: (next, draft) => {
        setLanguage(next);
        showProfileForm(draft);
      },
      onCreate: (draft) => enterIsland(store.createProfile(draft)),
      onBack: showProfileList,
    }),
  );
}

function showParentGate({ message, confirmText, danger, onConfirm }) {
  const gate = renderParentGate({ t, message, confirmText, danger, onConfirm, onCancel: () => gate.node.remove() });
  overlayRoot.append(gate.node);
  gate.focus();
}

// The parent area (GLOSSARY.md), one child at a time. It needs every mini-game's
// steps, so it loads their code first; `games` keeps them for switching children.
let parentGames = null;

async function showParentArea(profile) {
  const render = (overview) =>
    show(
      overlayRoot,
      renderParentArea({
        t,
        language,
        locale: SPEECH_LOCALES[language],
        profiles: store.listProfiles(),
        profile,
        age: store.ageOf(profile),
        overview,
        stands: {
          challengeMode: store.isChallengeMode(profile.id),
          open: openStands(standsOf(profile)).size,
          total: STAND_ORDER.length,
          isClosed: (animal) => starsMissing(animal, standsOf(profile)) > 0,
        },
        muted: sound.muted,
        onToggleSound: toggleSound,
        onLanguage: (next) => {
          setLanguage(next);
          showParentArea(profile);
        },
        onChooseProfile: showParentArea,
        onChangeStep: (row, delta) => changeStep(store, profile.id, row, delta),
        // Switching keeps every stand the stars have opened: nothing is stored about them.
        onChallengeMode: (on) => {
          store.setChallengeMode(profile.id, on);
          render(parentGames ? buildOverview(store, profile, parentGames) : overview);
        },
        onBack: showProfileList,
      }),
    );

  if (!parentGames) {
    render(null);
    try {
      const animals = Object.keys(MINI_GAMES);
      const loaded = await Promise.all(animals.map((animal) => loadMiniGame(animal)));
      parentGames = Object.fromEntries(animals.map((animal, i) => [animal, loaded[i]]));
    } catch {
      render(false);
      return;
    }
    // The parent may have gone back while the games were loading.
    if (!overlayRoot.querySelector('.parents-screen')) return;
  }
  render(buildOverview(store, profile, parentGames));
}

// --- Island -----------------------------------------------------------------

function enterIsland(profile) {
  activeProfile = profile;
  setLanguage(profile.language);
  show(overlayRoot, null);
  world.setShowcase(false);
  world.player.setAvatar(profile.avatar);
  world.player.setMedal(store.getWornMedal(profile.id));
  world.resetPlayer();
  // Stands opened by stars from before (or while challenge mode was off) open
  // at once, without a celebration.
  showOpenStands();
  showHud();
  updateMusic();
}

// Back from "Wer spielt?" or the avatar chooser to where the avatar stood, now perhaps another one
// with its own worn medal.
function returnToIsland() {
  setLanguage(activeProfile.language);
  show(overlayRoot, null);
  world.player.setAvatar(activeProfile.avatar);
  world.player.setMedal(store.getWornMedal(activeProfile.id));
  world.setStandMedals(medalsOf(activeProfile));
  showHud();
}

function showHud() {
  show(
    hudRoot,
    renderHud({
      profile: activeProfile,
      t,
      inGame: Boolean(activeGame),
      next: nextStand(standsOf(activeProfile)),
      onSpeakNext: (next) =>
        say(
          next.stars === 1
            ? t('hud.nextStandSayOne', { animal: t(`animal.definite.${next.animal}`) })
            : t('hud.nextStandSay', { stars: next.stars, animal: t(`animal.definite.${next.animal}`) }),
        ),
      muted: sound.muted,
      onToggleSound: () => {
        sound.toggleMuted();
        showHud();
      },
      onSwitchProfile: () => showProfileList({ fromIsland: true }),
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

// What the animal says when the avatar arrives: hello, or at a closed stand that
// it still sleeps and how many stars are missing.
function standGreeting(id) {
  const missing = starsMissing(id, standsOf(activeProfile));
  if (missing === 1) return t('stand.closedOne');
  if (missing > 1) return t('stand.closed', { stars: missing });
  return t(`stand.${id}.greeting`, { name: activeProfile.name });
}

function openStand(id, text = standGreeting(id)) {
  openStandId = id;
  const closed = isClosed(id);
  // Fetch the game's code while the animal says hello, so "Play" starts at once.
  if (!closed) loadMiniGame(id).catch(() => {});
  show(
    dialogRoot,
    renderStandDialog({
      animal: id,
      text,
      t,
      sleeping: closed,
      onRepeat: () => speech.speak(text, language),
      // A closed stand has no "Play" button.
      onPlay: closed ? null : () => playAt(id),
      onBye: closeStand,
    }),
  );
  speech.speak(text, language);
}

async function playAt(id) {
  if (isClosed(id)) return;
  let game;
  try {
    game = await loadMiniGame(id);
  } catch {
    // Offline or a broken download: say so kindly; "Play" tries again.
    if (openStandId === id) openStand(id, t('stand.loadFailed'));
    return;
  }
  // The child may have walked away or tapped twice while the code was loading.
  if (openStandId !== id || activeGame) return;
  if (game) startGame(id, game);
  else openStand(id, t('stand.comingSoon'));
}

function startGame(animal, game) {
  closeStand();
  // A star earned in the game may open stands: they open with fireworks when the
  // child is back on the island.
  const openBefore = openStands(standsOf(activeProfile));
  const medalsBefore = medalsOf(activeProfile);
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
      const openNow = openStands(standsOf(activeProfile));
      const newMedals = [...medalsOf(activeProfile)].filter((id) => !medalsBefore.has(id));
      showOpenStands([...openNow].filter((id) => !openBefore.has(id)), newMedals);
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

// Direction keys held down right now, newest last: the avatar keeps walking
// while one is held, in the direction of the newest.
let heldDirections = [];

function walkWhileHeld() {
  const direction = heldDirections.at(-1);
  if (!direction || !activeProfile || activeGame) return;
  world.walkInDirection(direction, walkWhileHeld);
}

commands.subscribe((command) => {
  if (command.type === COMMANDS.DIRECTION) heldDirections.push({ x: command.x, z: command.z });
  if (command.type === COMMANDS.RELEASE && command.of === COMMANDS.DIRECTION) {
    heldDirections = heldDirections.filter((held) => held.x !== command.x || held.z !== command.z);
  }
  // The medal collection and the avatar chooser lie over everything: Escape (`back`) closes them.
  if (overlayBack) {
    heldDirections = [];
    if (command.type === COMMANDS.BACK) overlayBack();
    return;
  }
  // A running mini-game handles commands itself.
  if (!activeProfile || activeGame) {
    heldDirections = [];
    return;
  }

  if (command.type === COMMANDS.SELECT) {
    closeStand();
    const { target } = command;
    if (target.kind === 'stand') {
      // A tapped picture on a signpost wiggles and leads to its stand.
      if (target.signpost !== undefined) world.wiggleSign(target.signpost);
      // The avatar walks along the park's paths to the stand.
      world.walkToStand(target.id, () => openStand(target.id));
    } else {
      world.walkToPoint(target.point);
    }
  } else if (command.type === COMMANDS.DIRECTION) {
    closeStand();
    walkWhileHeld();
  } else if (command.type === COMMANDS.BACK) {
    closeStand();
  }
});

attachPointerInput(canvas, { pick: world.pick, emit: commands.emit });
attachKeyboardInput(window, { emit: commands.emit });
// A tap on a child-facing text reads it aloud (src/ui/readAloud.js); never a command.
attachReadAloud(document, say);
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
showTitle();
