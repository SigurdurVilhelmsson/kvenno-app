import { useState, useEffect, useRef, useCallback, type ReactNode } from 'react';

import {
  Header,
  CoreParts,
  ErrorBoundary,
  FadePresence,
  InfoBox,
  MenuCard,
  MenuProgress,
  MoreGamesLink,
} from '@shared/components';
import { PaperCard } from '@shared/components/PaperTasks';
import { useScreen } from '@shared/hooks';
import { useProgress, useGameProgress } from '@shared/hooks';
import { focusTarget, isPhone, revealTop, revealSpan } from '@shared/utils';

import { BladScreen } from './components/BladScreen';
import { GameScreen } from './components/GameScreen';
import { Jafnvaegisbekkur } from './components/Jafnvaegisbekkur';
import { JAFNVAEGISBEKKUR_TITLE, items as labItems } from './data/jafnvaegisbekkur';
import type { GameMode } from './types';
import { RUN_LENGTH } from './utils/run';
import './styles.css';

/** How long the outgoing screen fades before it unmounts. */
const SCREEN_FADE_MS = 200;

/** An exponent of the general K: at least 12 px on a touch screen. */
function Small({ children }: { children: ReactNode }) {
  return <sup className="pointer-coarse:text-[12px]">{children}</sup>;
}

/** Right answers out of the questions of one Æfingahamur run. */
interface LearningResult {
  correct?: number;
  total?: number;
}

/** The best Æfingahamur run, kept apart from the shared progress record. */
const LEARNING_KEY = 'equilibrium-shifter-laerdomshamur';

/** The best run of Jafnvægistilraunin, kept apart for the same reason. */
const LAB_KEY = 'equilibrium-shifter-tilraun';

/** Every screen: the menu, and the sections by the names their addresses carry. */
const SCREENS = ['menu', 'aefing', 'keppni', 'tilraun', 'blad'] as const;
/** What stands on the page: a run in either mode is one kind of screen. */
type Screen = 'menu' | 'game' | 'tilraun' | 'blad';

/** What opened the screen that is being left, so focus can return to it on the menu. */
type Opener = 'learning' | 'challenge' | 'tilraun' | 'blad';

/** Keppnishamur opens after this many counted right answers in Æfingahamur. */
const CHALLENGE_UNLOCK_THRESHOLD = 5;

/** The core parts in EFNA3JL05, which Siggi approved on 2027-01-01. */
const CORE = ['Æfingahamur'];

/**
 * Hliðrun jafnvægis: the menu, the two modes it opens and the class's lab. A run in either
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

  const challengeUnlocked = progress.problemsCompleted >= CHALLENGE_UNLOCK_THRESHOLD;
  // An address opens no more than the menu does.
  const [place, setPlace] = useScreen<(typeof SCREENS)[number]>(
    'menu',
    challengeUnlocked ? SCREENS : SCREENS.filter((id) => id !== 'keppni')
  );
  const screen: Screen = place === 'aefing' || place === 'keppni' ? 'game' : place;
  // The mode stays while its screen fades out to the menu.
  const modeRef = useRef<GameMode>('learning');
  if (screen === 'game') modeRef.current = place === 'keppni' ? 'challenge' : 'learning';
  const gameMode = modeRef.current;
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
        blad: menuTopRef.current?.querySelector<HTMLElement>('[data-level-card="blad"]') ?? null,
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
  const bladRoot = useCallback((el: HTMLDivElement | null) => {
    if (el) screenShownRef.current('blad');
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
      if (screen === 'menu') {
        const top = menuTopRef.current?.getBoundingClientRect().top ?? 0;
        if (top < 0) revealTop(pageTopRef.current, { anyWidth: true, always: true, gap: 0 });
      } else {
        const top = screen === 'game' ? gameTopRef.current : labTopRef.current;
        revealTop(top, { anyWidth: true });
      }
    }, SCREEN_FADE_MS + 20);
    return () => window.clearTimeout(id);
  }, [screen]);

  const startGame = (mode: GameMode) => {
    openerRef.current = mode;
    setRunId((n) => n + 1);
    setPlace(mode === 'challenge' ? 'keppni' : 'aefing');
  };

  const startLab = () => {
    openerRef.current = 'tilraun';
    setRunId((n) => n + 1);
    setPlace('tilraun');
  };

  const startBlad = () => {
    openerRef.current = 'blad';
    setPlace('blad');
  };

  const goToMenu = () => setPlace('menu');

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
          Raskaðu jafnvægi og spáðu fyrir um hvert það hliðrast.
        </p>

        {/* A teaching blurb, read before the modes on purpose (design §5). */}
        <InfoBox
          heading="Hvað er hliðrun jafnvægis?"
          level={2}
          className="mb-8 space-y-2 phone:mb-4"
        >
          <p>
            Í <strong>jafnvægi</strong> er hraði framhvarfsins jafn hraða bakhvarfsins.{' '}
            <strong>Álag</strong> er breyting sem raskar því: efni er bætt við eða það fjarlægt, eða
            hitastigi eða þrýstingi er breytt.
          </p>
          <p>
            <strong>Lögmál Le Chateliers:</strong> Þegar álag raskar jafnvægi hliðrast kerfið í þá
            átt sem vinnur að hluta á móti álaginu, þar til nýtt jafnvægi næst.
          </p>
          <p>
            Hliðrun <strong>til hægri</strong> þýðir að meira myndast af myndefnunum. Hliðrun{' '}
            <strong>til vinstri</strong> þýðir að meira myndast af hvarfefnunum.
          </p>
        </InfoBox>

        <CoreParts titles={CORE}>
          <div className="space-y-4 phone:space-y-3">
            {/* The class sees the shifts in its own lab before it is asked to predict them. */}
            <MenuCard
              ref={labCardRef}
              tone="tilraun"
              title={JAFNVAEGISBEKKUR_TITLE}
              subtitle="Verkleg æfing: Jafnvægi í efnahvörfum"
              description="Æfðu þig fyrir tilraunina: járn(III)jónir, Fe³⁺, og þíósýanatjónir, SCN⁻, í fimm tilraunaglösum. Spáðu fyrir um litinn í hverju glasi og skýrðu hann með Q og K."
              result={labResult}
              data-menu-card="jafnvaegisbekkur"
              onClick={startLab}
            />
            <MenuCard
              ref={learningCardRef}
              tone={1}
              icon="📚"
              title="Æfingahamur"
              subtitle="Engin tímamörk og vísbendingar í boði"
              description="Tíu spurningar. Þú velur álagið og segir hvert jafnvægið hliðrast. Á eftir sérðu hvað verður um Q, K og efnin í kerfinu."
              result={learningResult}
              onClick={() => startGame('learning')}
            />
            <PaperCard onClick={startBlad} />
          </div>
        </CoreParts>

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
              ? 'Tíu spurningar, 20 sekúndur á hverja. Erfiðari spurningar, hröð svör og rétt svör í röð gefa fleiri stig.'
              : `Opnast eftir ${CHALLENGE_UNLOCK_THRESHOLD} rétt svör í Æfingaham (${remaining} eftir).`}
          </p>
          <button
            ref={challengeStartRef}
            type="button"
            aria-label="Byrja Keppnisham"
            onClick={() => challengeUnlocked && startGame('challenge')}
            disabled={!challengeUnlocked}
            aria-disabled={!challengeUnlocked}
            className="mt-3 w-full rounded-lg bg-kvenno-orange-600 px-3 py-2.5 font-semibold text-white hover:bg-kvenno-orange-700 disabled:cursor-not-allowed disabled:bg-warm-300"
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
            Rétt svör: {progress.problemsCompleted}
          </MenuProgress>
        )}

        {/* Formula reference: Q against K, the key the whole game turns on. */}
        <div className="mt-6 bg-warm-50 p-4 rounded-xl">
          <h3 className="font-semibold text-warm-700 mb-2">📐 Helstu formúlur</h3>
          <div className="text-sm text-warm-600 space-y-1">
            <p>
              <strong>K</strong> er jafnvægisfastinn. Fyrir{' '}
              <span className="whitespace-nowrap">aA + bB ⇌ cC + dD</span> er{' '}
              <span className="whitespace-nowrap">
                K = [C]<Small>c</Small>[D]<Small>d</Small> / ([A]<Small>a</Small>[B]<Small>b</Small>
                )
              </span>
              . Hann breytist aðeins ef hitastigið breytist.
            </p>
            <p>
              <strong>Q</strong> er hvarfstuðullinn. Hann er reiknaður eins og K, en úr styrk
              efnanna eins og hann er núna.
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>Ef Q &lt; K er framhvarfið hraðara og kerfið hliðrast til hægri.</li>
              <li>Ef Q &gt; K er bakhvarfið hraðara og kerfið hliðrast til vinstri.</li>
              <li>Ef Q = K er kerfið í jafnvægi og engin hliðrun verður.</li>
            </ul>
          </div>
        </div>

        {/* Why this matters + curriculum */}
        <div className="mt-6 bg-amber-50 p-4 rounded-lg border border-amber-200">
          <h3 className="font-semibold text-amber-800 mb-2">Af hverju efnajafnvægi?</h3>
          <p className="text-sm text-amber-700">
            Ammóníak í áburð er framleitt með Haber-Bosch-ferlinu og stór hluti matvæla heimsins er
            ræktaður með þeim áburði. Lögmál Le Chateliers segir til um hvernig hiti og þrýstingur
            hafa áhrif á hve mikið ammóníak fæst.
          </p>
        </div>
        <div className="mt-3 text-center text-xs text-warm-500">
          <strong>Námsleiðin:</strong> Gaslögmál → Jafnvægisfastinn → <u>Hliðrun jafnvægis</u> →
          Sýrufastinn → Stuðpúðar → pH Títrun → Leysnijafnvægi → Gibbs-orka
        </div>
        <div className="mt-2 text-center text-xs text-warm-500">Kafli 13 — Efnafræði 2e</div>
        <MoreGamesLink href="/efnafraedi/3-ar/games/" />
      </div>
    </div>
  );

  return (
    <div ref={pageTopRef} className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100">
      {screen === 'menu' && (
        <Header variant="game" backHref="/efnafraedi/3-ar/games/" gameTitle="Hliðrun jafnvægis" />
      )}
      <div className="min-h-screen">
        {/* Accessibility Skip Link */}
        <a href="#main-content" className="skip-link">
          Fara beint í efnið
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
          <FadePresence show={screen === 'blad'} exitDuration={SCREEN_FADE_MS}>
            <div ref={bladRoot}>
              <BladScreen onBack={goToMenu} />
            </div>
          </FadePresence>
          <FadePresence show={screen === 'tilraun'} exitDuration={SCREEN_FADE_MS}>
            <div ref={labRoot}>
              <Jafnvaegisbekkur key={runId} onBack={goToMenu} onComplete={recordLab} />
            </div>
          </FadePresence>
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
