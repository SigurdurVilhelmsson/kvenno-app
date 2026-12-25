import { useState, useEffect, useRef, useCallback } from 'react';

import {
  Header,
  ErrorBoundary,
  FadePresence,
  MenuCard,
  MenuProgress,
  PhoneDisclosure,
  MoreGamesLink,
} from '@shared/components';
import { useProgress, useAccessibility, useGameProgress } from '@shared/hooks';
import { focusTarget, isPhone, revealTop, revealSpan } from '@shared/utils';

import { GameScreen } from './components/GameScreen';
import { Jafnvaegisbekkur } from './components/Jafnvaegisbekkur';
import { JAFNVAEGISBEKKUR_TITLE, items as labItems } from './data/jafnvaegisbekkur';
import type { GameMode } from './types';
import { RUN_LENGTH } from './utils/run';
import './styles.css';

/** How long the outgoing screen fades before it unmounts. */
const SCREEN_FADE_MS = 200;

/** Right answers out of the questions of one Æfingahamur run. */
interface LearningResult {
  correct?: number;
  total?: number;
}

/** The best Æfingahamur run, kept apart from the shared progress record. */
const LEARNING_KEY = 'equilibrium-shifter-laerdomshamur';

/** The best run of Jafnvægistilraunin, kept apart for the same reason. */
const LAB_KEY = 'equilibrium-shifter-tilraun';

/** A screen of the game: the menu, a run in one of the two modes, or the class's lab. */
type Screen = 'menu' | 'game' | 'tilraun';

/** What opened the screen that is being left, so focus can return to it on the menu. */
type Opener = 'learning' | 'challenge' | 'tilraun';

/** Keppnishamur opens after this many counted right answers in Æfingahamur. */
const CHALLENGE_UNLOCK_THRESHOLD = 5;

/**
 * Jafnvægisstjóri: the menu, the two modes it opens and the class's lab. A run in either
 * mode is one `GameScreen`, which owns its questions, verdicts and result
 * (docs/game-ux-standard.md), and Jafnvægistilraunin is one lab run; this file starts
 * them, records what they report and keeps focus and scroll right across each swap of
 * screen.
 */
function App() {
  const { progress, updateProgress, incrementProblems, resetProgress } = useProgress({
    gameId: 'equilibrium-shifter',
    initialProgress: {
      currentLevel: 0,
      problemsCompleted: 0,
      lastPlayedDate: new Date().toISOString(),
      totalTimeSpent: 0,
      levelProgress: {},
    },
  });

  const { settings, toggleHighContrast, setTextSize } = useAccessibility();

  const [screen, setScreen] = useState<Screen>('menu');
  const [gameMode, setGameMode] = useState<GameMode>('learning');
  /** One more for each start, so a mode opened again is a new run. */
  const [runId, setRunId] = useState(0);

  // Æfingahamur scores nothing (mobile-pass decision 1 (b)); it counts. A run is ten
  // questions and ends in `N af 10 rétt`, and the menu keeps the best one. A run left
  // before its result screen records nothing.
  const {
    progress: bestLearning,
    updateProgress: saveLearning,
    resetProgress: resetLearning,
  } = useGameProgress<LearningResult>(LEARNING_KEY, {});

  const recordLearning = (correct: number, total: number) => {
    if (
      bestLearning.total !== total ||
      bestLearning.correct === undefined ||
      correct >= bestLearning.correct
    ) {
      saveLearning({ correct, total });
    }
  };

  // Jafnvægistilraunin counts its own questions and keeps its best run. It is the class's
  // lab and no practice of the modes, so it adds nothing to the problems that open
  // Keppnishamur.
  const {
    progress: bestLab,
    updateProgress: saveLab,
    resetProgress: resetLab,
  } = useGameProgress<LearningResult>(LAB_KEY, {});

  const recordLab = (correct: number, total: number) => {
    if (bestLab.total !== total || bestLab.correct === undefined || correct >= bestLab.correct) {
      saveLab({ correct, total });
    }
  };

  // A Keppnishamur round adds its right answers to the finished problems, as it always has.
  const recordChallenge = (correct: number) => {
    updateProgress({ problemsCompleted: progress.problemsCompleted + correct });
  };

  // The top of each screen. The screens fade in and out (FadePresence), so a new screen
  // mounts a frame after `screen` changes and the old one stays above or below it for
  // SCREEN_FADE_MS.
  const pageTopRef = useRef<HTMLDivElement | null>(null);
  const menuTopRef = useRef<HTMLDivElement | null>(null);
  const gameTopRef = useRef<HTMLDivElement | null>(null);
  const labTopRef = useRef<HTMLDivElement | null>(null);
  const learningCardRef = useRef<HTMLButtonElement | null>(null);
  const challengeStartRef = useRef<HTMLButtonElement | null>(null);
  const labCardRef = useRef<HTMLButtonElement | null>(null);
  const openerRef = useRef<Opener>('learning');

  // Each screen swap. The screens fade (FadePresence), which mounts the new screen a
  // render after `screen` changes, so `useScreenTop`'s layout effect would run before
  // there is a heading to focus. The same steps run instead as the new screen's root
  // attaches, with the same shared helpers: on a phone the new screen starts at the top
  // of the page, or back on the menu with the control that opened the run revealed; at
  // every width focus moves to the equation or to that control, since the button that
  // caused the swap has unmounted. No state is set here, so the swap costs no extra
  // render. Jafnvægistilraunin focuses its own name as it mounts.
  const lastShownRef = useRef<string>(screen);
  const screenShown = (which: Screen) => {
    if (lastShownRef.current === which) return;
    lastShownRef.current = which;
    if (isPhone()) revealTop(pageTopRef.current, { always: true, gap: 0, instant: true });
    if (which === 'menu') {
      const opener = {
        learning: learningCardRef.current,
        challenge: challengeStartRef.current,
        tilraun: labCardRef.current,
      }[openerRef.current];
      revealSpan(opener);
      focusTarget(opener);
    } else if (which === 'game') {
      focusTarget(gameTopRef.current?.querySelector<HTMLElement>('[data-item-start]'));
    }
  };
  const screenShownRef = useRef(screenShown);
  screenShownRef.current = screenShown;
  const menuRoot = useCallback((el: HTMLDivElement | null) => {
    menuTopRef.current = el;
    if (el) screenShownRef.current('menu');
  }, []);
  const gameRoot = useCallback((el: HTMLDivElement | null) => {
    gameTopRef.current = el;
    if (el) screenShownRef.current('game');
  }, []);
  const labRoot = useCallback((el: HTMLDivElement | null) => {
    labTopRef.current = el;
    if (el) screenShownRef.current('tilraun');
  }, []);

  // Off a phone the page moves on a screen swap exactly as it always did: after the old
  // screen has faded out, the menu opens at the very top of the page, and the game comes
  // back into view when its top is above the screen. (On a phone `screenShown` above has
  // done it already.)
  const screenSeenRef = useRef(screen);
  useEffect(() => {
    if (screenSeenRef.current === screen) return;
    screenSeenRef.current = screen;
    const id = window.setTimeout(() => {
      if (isPhone()) return;
      const instant = settings.reducedMotion;
      if (screen === 'menu') {
        const top = menuTopRef.current?.getBoundingClientRect().top ?? 0;
        if (top < 0)
          revealTop(pageTopRef.current, { anyWidth: true, always: true, gap: 0, instant });
      } else {
        const top = screen === 'game' ? gameTopRef.current : labTopRef.current;
        revealTop(top, { anyWidth: true, instant });
      }
    }, SCREEN_FADE_MS + 20);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: only a new screen moves the page
  }, [screen]);

  const startGame = (mode: GameMode) => {
    openerRef.current = mode;
    setGameMode(mode);
    setRunId((n) => n + 1);
    setScreen('game');
  };

  const startLab = () => {
    openerRef.current = 'tilraun';
    setRunId((n) => n + 1);
    setScreen('tilraun');
  };

  const goToMenu = () => setScreen('menu');

  const challengeUnlocked = progress.problemsCompleted >= CHALLENGE_UNLOCK_THRESHOLD;
  const remaining = CHALLENGE_UNLOCK_THRESHOLD - progress.problemsCompleted;
  // A run saved before the runs had ten questions was of any length, so it shows as done.
  const learningResult =
    bestLearning.total === RUN_LENGTH && bestLearning.correct !== undefined
      ? `${bestLearning.correct} af ${bestLearning.total} rétt`
      : bestLearning.total !== undefined
        ? 'Lokið'
        : null;
  // The lab's count is of its own questions; a run saved under another count shows as done.
  const labResult =
    bestLab.total === labItems.length && bestLab.correct !== undefined
      ? `${bestLab.correct} af ${bestLab.total} rétt`
      : bestLab.total !== undefined
        ? 'Lokið'
        : null;

  // Render functions
  const renderMenu = () => (
    <div ref={menuRoot} className="max-w-3xl mx-auto">
      <div className="bg-white rounded-2xl shadow-2xl p-4 sm:p-6 md:p-8 phone:p-3">
        <p className="text-warm-600 mb-4 phone:mb-3">
          Lærðu lögmál Le Chateliers í gegnum gagnvirkar æfingar
        </p>

        {/* Conceptual intro — WHY does Le Chatelier work? */}
        {/* A teaching blurb, read before the modes on purpose (design §5). */}
        <div className="bg-indigo-50 p-4 sm:p-6 rounded-xl mb-8 border border-indigo-200 phone:p-3 phone:mb-4">
          <h2 className="font-bold text-indigo-800 mb-3">Hvað er hliðrun jafnvægis?</h2>
          <p className="text-sm text-indigo-700 mb-3">
            Þegar efnahvörf ná <strong>jafnvægi</strong> er hraði framhvarfsins jafn hraða
            bakhvarfsins. Ef við truflum kerfið (bætum við efni, breytum hitastigi eða þrýstingi) er
            jafnvægið rofið.
          </p>

          <p className="text-xs text-indigo-600">
            <strong>Lögmál Le Chateliers:</strong> Kerfið bregst við álagi þannig að það dragi úr
            áhrifum álagsins — það er afleiðing þess að Q ≠ K eftir truflun.
          </p>
        </div>

        <div className="space-y-4 phone:space-y-3">
          {/* The class sees the shifts in its own lab before it is asked to predict them. */}
          <MenuCard
            ref={labCardRef}
            tone="tilraun"
            eyebrow="Tilraun"
            icon="🧪"
            title={JAFNVAEGISBEKKUR_TITLE}
            subtitle="Verkleg æfing: Jafnvægi í efnahvörfum"
            description="Æfðu þig fyrir tilraunina: járn(III)jónir og þíósýanatjónir í fimm tilraunaglösum. Spáðu fyrir um litinn í hverju glasi og skýrðu hann með Q og K."
            result={labResult}
            data-menu-card="jafnvaegisbekkur"
            onClick={startLab}
          />
          <MenuCard
            ref={learningCardRef}
            tone={1}
            icon="📚"
            title="Æfingahamur"
            subtitle="Taktu þér tíma, notaðu vísbendingar og lærðu á þínum hraða"
            description="Tíu spurningar. Engin tímatakmörkun, ítarlegar útskýringar, vísbendingakerfi og útskýrð svör."
            result={learningResult}
            onClick={() => startGame('learning')}
          />
        </div>

        {/* Keppnishamur: timed and scored, the one place points live (decision 1 (b)). It
            opens after five counted right answers in Æfingahamur (decision 101 (a)). */}
        <section
          aria-labelledby="eq-keppni-heading"
          className="mt-6 rounded-xl border-2 border-orange-200 bg-white p-4 phone:p-3"
        >
          <h2 id="eq-keppni-heading" className="font-bold text-orange-900">
            {challengeUnlocked ? '🏆' : '🔒'} Keppnishamur
          </h2>
          <p className="text-sm text-warm-600 mt-1">
            {challengeUnlocked
              ? 'Tíu tímasettar spurningar, 20 sekúndur á hverja, með stigagjöf og hraðbónus.'
              : `Opnast þegar þú hefur klárað ${CHALLENGE_UNLOCK_THRESHOLD} verkefni í æfingaham (${remaining} eftir).`}
          </p>
          <button
            ref={challengeStartRef}
            type="button"
            aria-label="Byrja Keppnishamur"
            onClick={() => challengeUnlocked && startGame('challenge')}
            disabled={!challengeUnlocked}
            aria-disabled={!challengeUnlocked}
            className="mt-3 w-full rounded-lg bg-kvenno-orange px-3 py-2.5 font-semibold text-white hover:bg-kvenno-orange-600 disabled:cursor-not-allowed disabled:bg-warm-300"
          >
            Byrja
          </button>
        </section>

        {/* Progress: problems done, and the way to start over. */}
        {(progress.problemsCompleted > 0 ||
          bestLearning.total !== undefined ||
          bestLab.total !== undefined) && (
          <MenuProgress
            onReset={() => {
              resetProgress();
              resetLearning();
              resetLab();
            }}
            className="mt-6"
          >
            Verkefni kláruð: {progress.problemsCompleted}
          </MenuProgress>
        )}

        {/* Formula reference: Q against K, the key the whole game turns on. */}
        <div className="mt-6 bg-warm-50 p-4 rounded-xl">
          <h3 className="font-semibold text-warm-700 mb-2">📐 Lykilformúlur</h3>
          <div className="text-sm text-warm-600 space-y-1">
            <p>
              <strong>K</strong> = jafnvægisfastinn (breytist EKKI nema T breytist)
            </p>
            <p>
              <strong>Q</strong> = hvarfstuðullinn (reiknað úr núverandi styrk)
            </p>
            <p className="mt-2">
              • Ef Q &lt; K → framhvarf er hraðara → hliðrun <strong>til hægri →</strong>
            </p>
            <p>
              • Ef Q &gt; K → bakhvarf er hraðara → hliðrun <strong>← til vinstri</strong>
            </p>
            <p>• Ef Q = K → jafnvægi ⇌</p>
          </div>
        </div>

        {/* Why this matters + curriculum */}
        <div className="mt-6 bg-amber-50 p-4 rounded-lg border border-amber-200">
          <h3 className="font-semibold text-amber-800 mb-2">Af hverju efnajafnvægi?</h3>
          <p className="text-sm text-amber-700">
            Haber-ferlið framleiðir ammóníak til áburðargerðar og nærir milljarða manna. Lögmál Le
            Chateliers hjálpar verkfræðingum að hámarka framleiðslu í iðnaði.
          </p>
        </div>
        <div className="mt-3 text-center text-xs text-warm-500">
          <strong>Námsleiðin:</strong> Gaslögmál → Jafnvægisfastinn → <u>Hliðrun jafnvægis</u> →
          Sýrufastinn → Stuðpúðar → pH Títrun → Leysnijafnvægi → Varmafræði
        </div>
        <div className="mt-2 text-center text-xs text-warm-400">Kafli 13 — Efnafræði 2e</div>
        <MoreGamesLink href="/efnafraedi/3-ar/games/" />
      </div>
    </div>
  );

  return (
    <div ref={pageTopRef} className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100">
      {screen === 'menu' && (
        <Header variant="game" backHref="/efnafraedi/3-ar/games/" gameTitle="Jafnvægisstjóri" />
      )}
      <div
        className={`min-h-screen ${settings.highContrast ? 'high-contrast' : ''} ${settings.reducedMotion ? 'reduced-motion' : ''}`}
      >
        {/* Accessibility Skip Link */}
        <a href="#main-content" className="skip-link">
          Fara beint í efni
        </a>

        {/* Main Content */}
        <main id="main-content" className="container mx-auto px-4 py-8 phone:py-3">
          {/* Screen Routing */}
          <FadePresence show={screen === 'menu'} exitDuration={SCREEN_FADE_MS}>
            {renderMenu()}
          </FadePresence>
          <FadePresence show={screen === 'game'} exitDuration={SCREEN_FADE_MS}>
            <GameScreen
              key={runId}
              mode={gameMode}
              active={screen === 'game'}
              onBack={goToMenu}
              onSolved={incrementProblems}
              onComplete={recordLearning}
              onChallengeComplete={recordChallenge}
              rootRef={gameRoot}
            />
          </FadePresence>
          <FadePresence show={screen === 'tilraun'} exitDuration={SCREEN_FADE_MS}>
            <div ref={labRoot}>
              <Jafnvaegisbekkur key={runId} onBack={goToMenu} onComplete={recordLab} />
            </div>
          </FadePresence>

          {/* Accessibility Menu: settings, not part of the game, so it sits below it and on a
              phone it starts closed under its own heading (design P9). */}
          <PhoneDisclosure
            summary="Aðgengisval"
            className="bg-white rounded-lg shadow-xs p-4 mt-6 max-w-3xl mx-auto phone:p-1 phone:mt-3"
            buttonClassName="text-sm text-warm-700 border-transparent"
          >
            <h2 className="text-sm font-semibold text-warm-700 mb-3 phone:sr-only">Aðgengisval</h2>
            <div className="flex flex-wrap gap-x-4 gap-y-1 sm:gap-4">
              {/* On touch the whole label is a 44 px row and the box is 24 px;
                  the pointer-coarse variants leave the desktop panel as it was. */}
              <label className="flex items-center gap-2 pointer-coarse:min-h-11">
                <input
                  type="checkbox"
                  checked={settings.highContrast}
                  onChange={toggleHighContrast}
                  className="rounded shrink-0 pointer-coarse:h-6 pointer-coarse:w-6"
                />
                <span className="text-sm">Há birtuskil</span>
              </label>

              <div className="flex items-center gap-2">
                <span className="text-sm" data-a11y-note>
                  Leturstærð:
                </span>
                <select
                  value={settings.textSize}
                  onChange={(e) => setTextSize(e.target.value as 'small' | 'medium' | 'large')}
                  className="text-sm border rounded px-2 py-1 pointer-coarse:min-h-11"
                >
                  <option value="small">Lítil</option>
                  <option value="medium">Miðlungs</option>
                  <option value="large">Stór</option>
                </select>
              </div>
            </div>
          </PhoneDisclosure>
        </main>
      </div>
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
