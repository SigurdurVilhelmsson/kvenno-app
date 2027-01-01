import { useCallback, useEffect, useRef } from 'react';

import { ErrorBoundary, Header } from '@shared/components';
import { useScreen } from '@shared/hooks';
import { useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { BladScreen } from './components/BladScreen';
import { FormerkiScreen } from './components/FormerkiScreen';
import { GameScreen } from './components/GameScreen';
import { GibbsKScreen } from './components/GibbsKScreen';
import { KonnunScreen } from './components/KonnunScreen';
import { MenuScreen, startKey, type MenuTarget } from './components/MenuScreen';
import { SjalfgengiScreen } from './components/SjalfgengiScreen';
import { isBetter, type ThermoProgress } from './levels';
import type { Difficulty } from './types';

/**
 * Gibbs-orka: ΔG° = ΔH° − TΔS°, and whether a reaction is spontaneous.
 *
 * The game is a menu and its sections (`docs/game-ux-standard.md`): "Gerist það af sjálfu sér?",
 * Formerki ΔS, ΔG° og hitastig, the four parts, and a timed Keppnishamur on parts 1 to 3. The
 * game's header is the menu's; every section opens with its own bar and at the top of its page.
 */

type Screen = { name: 'menu' } | MenuTarget;

const LEVELS: readonly Difficulty[] = ['beginner', 'intermediate', 'advanced'];
/** Every section, by the name its address carries: `startKey` of what the menu opens. */
const TARGETS = new Map<string, MenuTarget>(
  (
    [
      { name: 'sjalfgengi' },
      { name: 'discover' },
      { name: 'formerki' },
      { name: 'gibbsK' },
      { name: 'blad' },
      ...LEVELS.map((level) => ({ name: 'learning' as const, level })),
      ...LEVELS.map((level) => ({ name: 'challenge' as const, level })),
    ] satisfies MenuTarget[]
  ).map((target) => [startKey(target), target])
);
const SCREENS: readonly string[] = ['menu', ...TARGETS.keys()];

const DEFAULT_PROGRESS: ThermoProgress = {};

function App() {
  const [key, setKey] = useScreen<string>('menu', SCREENS);
  const screen: Screen = TARGETS.get(key) ?? { name: 'menu' };
  const open = (target: MenuTarget) => setKey(startKey(target));
  const { progress, updateProgress, resetProgress } = useGameProgress<ThermoProgress>(
    'thermodynamics-predictor-progress',
    DEFAULT_PROGRESS
  );
  // The card or button that opened the section just left, which the menu brings back.
  const left = useRef<string | null>(null);
  useEffect(() => {
    if (key !== 'menu') left.current = key;
  }, [key]);

  const backToMenu = useCallback(() => setKey('menu'), [setKey]);

  // Nothing in the opening is right or wrong, so the menu says `Lokið` once it has been gone
  // through.
  const recordSjalfgengi = useCallback(() => {
    updateProgress({ sjalfgengi: true });
    backToMenu();
  }, [backToMenu, updateProgress]);

  const recordEntropySign = useCallback(
    (correct: number, total: number) => {
      const next = { correct, total };
      if (isBetter(progress.entropySign, next)) updateProgress({ entropySign: next });
    },
    [progress.entropySign, updateProgress]
  );

  // A level ends in its own result screen, which stays up: the count is recorded as it opens,
  // and the best one is kept for the menu.
  const recordLevel = useCallback(
    (level: Difficulty, correct: number, total: number) => {
      const next = { correct, total };
      if (isBetter(progress.practice?.[level], next)) {
        updateProgress({ practice: { ...progress.practice, [level]: next } });
      }
    },
    [progress.practice, updateProgress]
  );

  const recordGibbsK = useCallback(
    (correct: number, total: number) => {
      const next = { correct, total };
      if (isBetter(progress.gibbsK, next)) updateProgress({ gibbsK: next });
    },
    [progress.gibbsK, updateProgress]
  );

  // Keppnishamur keeps its best run at each level, and the longest streak of any run.
  const recordChallenge = useCallback(
    (level: Difficulty, score: number, bestStreak: number) => {
      updateProgress({
        challengeBest: {
          ...progress.challengeBest,
          [level]: Math.max(progress.challengeBest?.[level] ?? 0, score),
        },
        challengeBestStreak: Math.max(progress.challengeBestStreak ?? 0, bestStreak),
      });
    },
    [progress.challengeBest, progress.challengeBestStreak, updateProgress]
  );

  // Each screen swap starts the new screen at its top with its heading focused: the page
  // would otherwise stay at the old offset, and focus would fall to <body> with the button
  // that caused the swap. At every width, since the menu is taller than a laptop screen and a
  // section opened from its lower cards would start with its bar above the screen. Back on the
  // menu, the card that opened the section just left is focused, and on a phone revealed.
  useScreenTop(key, {
    anyWidth: true,
    target: () =>
      screen.name === 'menu' && left.current
        ? document.querySelector(
            `[data-mode-start="${left.current}"], [data-level-card="${left.current}"]`
          )
        : null,
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100">
      {/* The game's header is the menu's. A section opens with its own bar. */}
      {screen.name === 'menu' && (
        <Header variant="game" backHref="/efnafraedi/3-ar/games/" gameTitle="Gibbs-orka" />
      )}

      <a href="#main-content" className="skip-link">
        Fara beint í efnið
      </a>

      <main id="main-content" className="container mx-auto px-4 py-4 sm:py-8 phone:px-3 phone:py-3">
        {screen.name === 'menu' && (
          <MenuScreen progress={progress} onOpen={open} onReset={resetProgress} />
        )}

        {screen.name === 'sjalfgengi' && (
          <SjalfgengiScreen onComplete={recordSjalfgengi} onBack={backToMenu} />
        )}

        {screen.name === 'discover' && (
          <KonnunScreen
            onStart={() => open({ name: 'learning', level: 'beginner' })}
            onBack={backToMenu}
          />
        )}

        {screen.name === 'formerki' && (
          <FormerkiScreen onComplete={recordEntropySign} onBack={backToMenu} />
        )}

        {screen.name === 'gibbsK' && <GibbsKScreen onComplete={recordGibbsK} onBack={backToMenu} />}

        {screen.name === 'blad' && <BladScreen onBack={backToMenu} />}

        {(screen.name === 'learning' || screen.name === 'challenge') && (
          <GameScreen
            key={startKey(screen)}
            mode={screen.name}
            difficulty={screen.level}
            onComplete={(correct, total) => recordLevel(screen.level, correct, total)}
            onChallengeAnswer={(score, streak) => recordChallenge(screen.level, score, streak)}
            onBack={backToMenu}
          />
        )}
      </main>
    </div>
  );
}

function AppWithErrorBoundary() {
  return (
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}

export default AppWithErrorBoundary;
