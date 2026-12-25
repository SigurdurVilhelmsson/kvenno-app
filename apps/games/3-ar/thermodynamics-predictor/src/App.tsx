import { useCallback, useRef, useState } from 'react';

import { ErrorBoundary, Header } from '@shared/components';
import { useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { FormerkiScreen } from './components/FormerkiScreen';
import { GameScreen } from './components/GameScreen';
import { GibbsKScreen } from './components/GibbsKScreen';
import { KonnunScreen } from './components/KonnunScreen';
import { MenuScreen, startKey, type MenuTarget } from './components/MenuScreen';
import { SjalfgengiScreen } from './components/SjalfgengiScreen';
import { isBetter, type ThermoProgress } from './levels';
import type { Difficulty } from './types';

/**
 * Varmafræði spámaður: ΔG° = ΔH° − TΔS°, and whether a reaction is spontaneous.
 *
 * The game is a menu and its sections (`docs/game-ux-standard.md`): "Gerist það af sjálfu sér?",
 * Könnun, Formerki ΔS, the three levels, ΔG° og K, and a timed Keppnishamur on each level. The
 * game's header is the menu's; every section opens with its own bar and at the top of its page.
 */

type Screen = { name: 'menu' } | MenuTarget;

const DEFAULT_PROGRESS: ThermoProgress = {};

function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'menu' });
  const { progress, updateProgress, resetProgress } = useGameProgress<ThermoProgress>(
    'thermodynamics-predictor-progress',
    DEFAULT_PROGRESS
  );
  // The card or button that opened the section just left, which the menu brings back.
  const left = useRef<string | null>(null);

  const backToMenu = useCallback(() => {
    setScreen((current) => {
      if (current.name !== 'menu') left.current = startKey(current);
      return { name: 'menu' };
    });
  }, []);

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
  const key = screen.name === 'menu' ? 'menu' : startKey(screen);
  useScreenTop(key, {
    anyWidth: true,
    target: () =>
      screen.name === 'menu' && left.current
        ? document.querySelector(`[data-mode-start="${left.current}"]`)
        : null,
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100">
      {/* The game's header is the menu's. A section opens with its own bar. */}
      {screen.name === 'menu' && (
        <Header variant="game" backHref="/efnafraedi/3-ar/games/" gameTitle="Varmafræði spámaður" />
      )}

      <a href="#main-content" className="skip-link">
        Fara beint í efni
      </a>

      <main id="main-content" className="container mx-auto px-4 py-4 sm:py-8 phone:px-3 phone:py-3">
        {screen.name === 'menu' && (
          <MenuScreen progress={progress} onOpen={setScreen} onReset={resetProgress} />
        )}

        {screen.name === 'sjalfgengi' && (
          <SjalfgengiScreen onComplete={recordSjalfgengi} onBack={backToMenu} />
        )}

        {screen.name === 'discover' && (
          <KonnunScreen
            onStart={() => setScreen({ name: 'learning', level: 'beginner' })}
            onBack={backToMenu}
          />
        )}

        {screen.name === 'formerki' && (
          <FormerkiScreen onComplete={recordEntropySign} onBack={backToMenu} />
        )}

        {screen.name === 'gibbsK' && <GibbsKScreen onComplete={recordGibbsK} onBack={backToMenu} />}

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
