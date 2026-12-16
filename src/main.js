import './style.css';
import { createStore } from './storage/store.js';
import { detectLanguage, translate } from './i18n/index.js';
import { createSpeech } from './speech.js';
import { COMMANDS, createCommandBus } from './input/commands.js';
import { attachPointerInput } from './input/pointerInput.js';
import { createWorld } from './world/world.js';
import { renderProfileList, renderProfileForm, renderParentGate } from './ui/screens.js';
import { renderHud, renderStandDialog } from './ui/island.js';

const canvas = document.getElementById('scene');
const overlayRoot = document.getElementById('overlay');
const hudRoot = document.getElementById('hud');
const dialogRoot = document.getElementById('dialog');

const store = createStore();
const speech = createSpeech();
const commands = createCommandBus();
const world = createWorld(canvas);

let language = detectLanguage(navigator.language);
let activeProfile = null;
let openStandId = null;

const t = (key, params) => translate(language, key, params);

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
      onLanguage: (next) => {
        setLanguage(next);
        showProfileList();
      },
      onChoose: enterIsland,
      onNew: () => showProfileForm(),
      onDelete: showParentGate,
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
  world.resetPlayer();
  showHud();
}

function showHud() {
  show(
    hudRoot,
    renderHud({
      profile: activeProfile,
      t,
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
      onPlay: () => openStand(id, t('stand.comingSoon')),
      onBye: closeStand,
    }),
  );
  speech.speak(text, language);
}

function closeStand() {
  openStandId = null;
  speech.stop();
  show(dialogRoot, null);
}

commands.subscribe((command) => {
  if (!activeProfile) return;

  if (command.type === COMMANDS.SELECT) {
    closeStand();
    const { target } = command;
    if (target.kind === 'stand') {
      const stand = world.getStand(target.id);
      world.player.walkTo(stand.visitPoint, () => {
        world.player.faceTowards(stand.lookAt);
        openStand(stand.id);
      });
    } else {
      world.player.walkTo(target.point);
    }
  } else if (command.type === COMMANDS.BACK) {
    closeStand();
  }
});

attachPointerInput(canvas, { pick: world.pick, emit: commands.emit });
window.addEventListener('pointerdown', () => speech.unlock(), { once: true });

setLanguage(language);
showProfileList();
