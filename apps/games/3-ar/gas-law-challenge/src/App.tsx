import { useState, useLayoutEffect, useRef, useCallback } from 'react';

import { ErrorBoundary, FadePresence } from '@shared/components';
import { useScreen } from '@shared/hooks';
import { useGameProgress } from '@shared/hooks';
import { focusTarget, revealSpan, revealTop } from '@shared/utils';

import { BladScreen } from './components/BladScreen';
import { Blodrubekkur } from './components/Blodrubekkur';
import { BlondurScreen } from './components/BlondurScreen';
import { GameScreen } from './components/GameScreen';
import { KannaScreen } from './components/KannaScreen';
import { Magnesiumbekkur } from './components/Magnesiumbekkur';
import { MenuScreen } from './components/MenuScreen';
import { NaermyndScreen } from './components/NaermyndScreen';
import type { Level } from './data';
import { GasLawProgress, GameMode } from './types';

const DEFAULT_PROGRESS: GasLawProgress = {};

type Section = 'blad' | 'kanna' | 'naermynd' | 'blondur' | 'magnesiumbekkur' | 'blodrubekkur';
type Screen = 'menu' | 'game' | Section;

/** A level in a mode, by the name its address carries. */
type Run = `${'hluti' | 'keppni'}${Level}`;
const runOf = (mode: GameMode, level: Level): Run =>
  `${mode === 'practice' ? 'hluti' : 'keppni'}${level}`;
const RUNS: readonly { mode: GameMode; level: Level }[] = ([1, 2, 3] as const).flatMap((level) => [
  { mode: 'practice' as const, level },
  { mode: 'challenge' as const, level },
]);
type Place = 'menu' | Section | Run;
const PLACES: readonly Place[] = [
  'menu',
  'blad',
  'kanna',
  'naermynd',
  'blondur',
  'magnesiumbekkur',
  'blodrubekkur',
  ...RUNS.map(({ mode, level }) => runOf(mode, level)),
];

/**
 * Gaslögmál: the menu and the six kinds of section it opens. A level played in either
 * mode is one `GameScreen`, which owns its questions, verdicts and result
 * (docs/game-ux-standard.md); this file starts the sections, records what they report
 * and keeps focus and scroll right across each swap of screen.
 */
function App() {
  const [place, setPlace] = useScreen<Place>('menu', PLACES);
  const played = RUNS.find(({ mode, level }) => runOf(mode, level) === place);
  const screen: Screen = played ? 'game' : (place as Exclude<Place, Run>);
  // The run stays while its screen fades out to the menu.
  const runRef = useRef(RUNS[0]);
  if (played) runRef.current = played;
  const { mode, level } = runRef.current;
  /** One more for each start, so a level opened again is a new run. */
  const [runId, setRunId] = useState(0);
  /** The menu control that opened the section on screen: where focus returns to. */
  const [opener, setOpener] = useState('');

  const { progress, updateProgress, resetProgress } = useGameProgress<GasLawProgress>(
    'gas-law-challenge-progress',
    DEFAULT_PROGRESS
  );

  /** Start a mode on a level, from a level card or a Keppnishamur button on the menu. */
  const startRun = (nextMode: GameMode, nextLevel: Level) => {
    setRunId((n) => n + 1);
    setOpener(
      nextMode === 'practice'
        ? `[data-level-card="${nextLevel}"]`
        : `[data-challenge-start="${nextLevel}"]`
    );
    setPlace(runOf(nextMode, nextLevel));
  };

  const open = (which: Section) => {
    setOpener(which === 'blad' ? '[data-level-card="blad"]' : `[data-menu-card="${which}"]`);
    setPlace(which);
  };

  // The best round is kept, as a count of right answers out of the level's questions.
  const recordRound = (correct: number, total: number) => {
    const best = progress.practice?.[level];
    if (!best || best.total !== total || correct >= best.correct) {
      updateProgress({ practice: { ...progress.practice, [level]: { correct, total } } });
    }
  };

  // Nothing in Kanna is right or wrong, so the menu says `Lokið` once it has been gone through.
  const recordKanna = () => {
    updateProgress({ kanna: true });
    setPlace('menu');
  };

  const recordBlondur = (correct: number, total: number) => {
    const best = progress.blondur;
    if (!best || best.total !== total || correct >= best.correct) {
      updateProgress({ blondur: { correct, total } });
    }
  };

  const recordMagnesiumbekkur = (correct: number, total: number) => {
    const best = progress.magnesiumbekkur;
    if (!best || best.total !== total || correct >= best.correct) {
      updateProgress({ magnesiumbekkur: { correct, total } });
    }
  };

  const recordBlodrubekkur = (correct: number, total: number) => {
    const best = progress.blodrubekkur;
    if (!best || best.total !== total || correct >= best.correct) {
      updateProgress({ blodrubekkur: { correct, total } });
    }
  };

  // Keppnishamur keeps its points and streak, and only the best of each is saved.
  const recordChallenge = (score: number, bestStreak: number) => {
    updateProgress({
      challengeBest: {
        ...progress.challengeBest,
        [level]: Math.max(progress.challengeBest?.[level] ?? 0, score),
      },
      challengeBestStreak: Math.max(progress.challengeBestStreak ?? 0, bestStreak),
    });
  };

  // Each screen opens at its top, at every width, as it always has: the button that leaves
  // a screen can sit far down a long page, and the next one must not open at that offset.
  useLayoutEffect(() => {
    revealTop(document.documentElement, { anyWidth: true, always: true, gap: 0, instant: true });
  }, [screen]);

  // Focus follows each screen swap, since the button that caused it has gone with the old
  // screen and focus would otherwise fall to <body>: a level focuses its first question,
  // and back on the menu the card (or Keppnishamur button) that opened the section left,
  // brought on screen on a phone. Nothing on the initial load.
  //
  // The screens fade (FadePresence), which mounts the new one a render after `screen`
  // changes, so this usually runs as the new screen's root attaches. A screen shown again
  // before its fade-out ended never unmounted, so the swap itself runs it for that one.
  const lastShown = useRef<Screen>(screen);
  const shownScreen = useRef<Screen>(screen);
  shownScreen.current = screen;
  const roots = useRef<Partial<Record<Screen, HTMLElement>>>({});
  const shownRef = useRef<(which: Screen, root: HTMLElement) => void>(() => {});
  shownRef.current = (which, root) => {
    if (lastShown.current === which) return;
    lastShown.current = which;
    if (which === 'menu') {
      const start = opener ? root.querySelector<HTMLElement>(opener) : null;
      revealSpan(start, []);
      focusTarget(start);
    } else if (which === 'game') {
      focusTarget(root.querySelector<HTMLElement>('[data-item-start]'));
    }
    // Every other section focuses its own heading on mount.
  };
  const attach = useCallback((which: Screen, el: HTMLDivElement | null) => {
    if (!el) {
      delete roots.current[which];
      return;
    }
    roots.current[which] = el;
    if (shownScreen.current === which) shownRef.current(which, el);
  }, []);
  const menuRoot = useCallback((el: HTMLDivElement | null) => attach('menu', el), [attach]);
  const gameRoot = useCallback((el: HTMLDivElement | null) => attach('game', el), [attach]);
  useLayoutEffect(() => {
    const root = roots.current[screen];
    if (root) shownRef.current(screen, root);
    // The other sections attach no root; they still count as the screen last shown, or the
    // menu would not take focus back from them.
    else if (screen !== 'menu' && screen !== 'game') lastShown.current = screen;
  }, [screen]);

  const toMenu = () => setPlace('menu');

  return (
    <>
      <FadePresence show={screen === 'menu'} exitDuration={200}>
        <MenuScreen
          progress={progress}
          resetProgress={resetProgress}
          onStart={startRun}
          onKanna={() => open('kanna')}
          onNaermynd={() => open('naermynd')}
          onBlondur={() => open('blondur')}
          onBlad={() => open('blad')}
          onMagnesiumbekkur={() => open('magnesiumbekkur')}
          onBlodrubekkur={() => open('blodrubekkur')}
          rootRef={menuRoot}
        />
      </FadePresence>
      <FadePresence show={screen === 'kanna'} exitDuration={200}>
        <KannaScreen onBack={toMenu} onComplete={recordKanna} />
      </FadePresence>
      <FadePresence show={screen === 'naermynd'} exitDuration={200}>
        <NaermyndScreen onBack={toMenu} />
      </FadePresence>
      <FadePresence show={screen === 'blondur'} exitDuration={200}>
        <BlondurScreen onBack={toMenu} onComplete={recordBlondur} />
      </FadePresence>
      <FadePresence show={screen === 'blad'} exitDuration={200}>
        <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100 p-4 md:p-8 phone:p-3">
          <BladScreen onBack={toMenu} />
        </div>
      </FadePresence>
      <FadePresence show={screen === 'magnesiumbekkur'} exitDuration={200}>
        <Magnesiumbekkur onBack={toMenu} onComplete={recordMagnesiumbekkur} />
      </FadePresence>
      <FadePresence show={screen === 'blodrubekkur'} exitDuration={200}>
        <Blodrubekkur onBack={toMenu} onComplete={recordBlodrubekkur} />
      </FadePresence>
      <FadePresence show={screen === 'game'} exitDuration={200}>
        <GameScreen
          key={runId}
          mode={mode}
          level={level}
          active={screen === 'game'}
          onBack={toMenu}
          onComplete={recordRound}
          onChallengeAnswer={recordChallenge}
          rootRef={gameRoot}
        />
      </FadePresence>
    </>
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
