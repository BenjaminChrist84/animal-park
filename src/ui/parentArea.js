// The parent area (GLOSSARY.md: "Parent area"), reached from the profile list
// through the parent gate. One child at a time: per animal its stars, medal,
// difficulty step (changeable with − and +) and when it was last played. Above the
// list, the choice whether the stands open one by one (challenge mode) or all at once.
import { el, ANIMAL_ICONS } from './dom.js';
import { startScreen, topBar, avatarBadge } from './screens.js';
import { formatLastPlayed } from '../parentArea/lastPlayed.js';
import './parentArea.css';

// `overview` comes from buildOverview (null while the games are loading, false if
// they failed to load). `onChangeStep(row, delta)` stores and returns the new step.
// `stands` is { challengeMode, open, total, isClosed(animal) }; `onChallengeMode(on)`
// stores the choice.
export function renderParentArea({
  t, language, locale, profiles, profile, age, overview, stands, muted, onToggleSound, onLanguage, onChooseProfile, onChangeStep, onChallengeMode, onBack,
}) {
  const when = (timestamp) => formatLastPlayed(timestamp, { t, locale });

  const tabs =
    profiles.length > 1 &&
    el(
      'div',
      { className: 'parents-tabs', attrs: { role: 'group', 'aria-label': t('parents.chooseChild') } },
      profiles.map((other) =>
        el(
          'button',
          {
            className: 'parents-tab',
            attrs: { type: 'button', 'aria-pressed': String(other.id === profile.id) },
            onClick: () => onChooseProfile(other),
          },
          [avatarBadge(other.avatar, 'avatar-badge parents-tab-badge'), el('span', { text: other.name })],
        ),
      ),
    );

  const head = el('div', { className: 'parents-child' }, [
    avatarBadge(profile.avatar),
    el('div', { className: 'parents-child-text' }, [
      el('h2', { text: profile.name }),
      el('p', { text: t('parents.age', { age }) }),
      overview && el('p', { text: t('parents.lastPlayed', { when: when(overview.lastPlayed) }) }),
    ]),
  ]);

  const standChoice = (on, text) =>
    el('button', {
      className: 'parents-choice',
      text,
      attrs: { type: 'button', 'aria-pressed': String(stands.challengeMode === on) },
      onClick: () => {
        if (stands.challengeMode !== on) onChallengeMode(on);
      },
    });
  const standsSection = el('section', { className: 'parents-stands', attrs: { 'aria-labelledby': 'parents-stands-title' } }, [
    el('h3', { text: t('parents.standsTitle'), attrs: { id: 'parents-stands-title' } }),
    el('div', { className: 'parents-choices', attrs: { role: 'group', 'aria-labelledby': 'parents-stands-title' } }, [
      standChoice(true, t('parents.standsGradual')),
      standChoice(false, t('parents.standsAll')),
    ]),
    stands.challengeMode && el('p', { className: 'parents-stands-open', text: t('parents.standsOpen', { open: stands.open, total: stands.total }) }),
    el('p', { className: 'parents-stands-hint', text: t('parents.standsHint') }),
  ]);

  let body;
  if (overview === null) body = el('p', { className: 'parents-message', text: t('parents.loading') });
  else if (overview === false) body = el('p', { className: 'parents-message', text: t('parents.loadFailed') });
  else {
    body = el('ul', { className: 'parents-animals' }, overview.animals.map((row) => animalRow(row)));
  }

  function animalRow(row) {
    const name = t(`animal.${row.animal}`);
    const stepText = el('span', { className: 'parents-step-value' });
    const startNote = el('span', { className: 'parents-step-note', text: t('parents.startStep') });
    const down = el('button', { className: 'parents-step-button', text: '−', attrs: { type: 'button', 'aria-label': t('parents.stepDown', { animal: name }) } });
    const up = el('button', { className: 'parents-step-button', text: '+', attrs: { type: 'button', 'aria-label': t('parents.stepUp', { animal: name }) } });

    // The step changes in place, so the list keeps its scroll position.
    const update = () => {
      stepText.textContent = t('parents.step', { step: row.step, max: row.maxStep });
      startNote.hidden = !row.isStartStep;
      down.disabled = row.step <= 1;
      up.disabled = row.step >= row.maxStep;
    };
    const change = (delta) => {
      const step = onChangeStep(row, delta);
      if (step === row.step) return;
      row.step = step;
      row.isStartStep = false;
      update();
    };
    down.addEventListener('click', () => change(-1));
    up.addEventListener('click', () => change(+1));
    update();

    return el('li', { className: 'parents-row' }, [
      el('span', { className: 'parents-icon', text: ANIMAL_ICONS[row.animal], attrs: { 'aria-hidden': 'true' } }),
      el('div', { className: 'parents-animal' }, [
        el('h3', { text: name }),
        el('p', { className: 'parents-when', text: t('parents.lastPlayed', { when: when(row.lastPlayed) }) }),
        el('p', { className: 'parents-awards' }, [
          el('span', { className: 'parents-stars', text: t('parents.stars', { stars: row.stars }), attrs: { 'aria-label': t('parents.starsLabel', { stars: row.stars }) } }),
          el('span', { className: `parents-medal${row.medal ? ' is-earned' : ''}`, text: row.medal ? `🏅 ${t('parents.medal')}` : t('parents.noMedal') }),
          stands.isClosed(row.animal) && el('span', { className: 'parents-closed', text: t('parents.standClosed') }),
        ]),
      ]),
      el('div', { className: 'parents-stepper' }, [down, el('div', { className: 'parents-step-text' }, [stepText, startNote]), up]),
    ]);
  }

  return startScreen('parents-screen', [
    topBar({ t, language, muted, onToggleSound, onLanguage, onBack }),
    el('h1', { className: 'title-plank parents-title', text: t('parents.title') }),
    tabs,
    el('section', { className: 'parents-panel' }, [
      head,
      standsSection,
      el('p', { className: 'parents-hint', text: t('parents.hint', { avatar: t(`avatar.${profile.avatar}`) }) }),
      body,
    ]),
  ]);
}
