import { useCallback, useLayoutEffect, useRef } from 'react';

import {
  CoreParts,
  ErrorBoundary,
  FadePresence,
  Header,
  InfoBox,
  MenuCard,
  MenuProgress,
  MoreGamesLink,
  Powers,
} from '@shared/components';
import { PaperCard } from '@shared/components/PaperTasks';
import { useScreen } from '@shared/hooks';
import { useGameProgress } from '@shared/hooks';
import { focusTarget, revealSpan, revealTop } from '@shared/utils';

import { AefingScreen, type Practice } from './components/AefingScreen';
import { BladScreen } from './components/BladScreen';
import Level1 from './components/Level1';
import Level2 from './components/Level2';
import Level3 from './components/Level3';
import { Naermynd } from './components/Naermynd';
import { ORDER_SUBTITLE, ORDER_TITLE, SORT_SUBTITLE, SORT_TITLE } from './data/aefingar';
import './styles.css';

type ActiveLevel = 'menu' | 'naermynd' | 'level1' | 'level2' | 'level3' | Practice | 'blad';
/** Every screen: the menu, and the sections by the names their addresses carry. */
const SCREENS: readonly ActiveLevel[] = [
  'menu',
  'naermynd',
  'level1',
  'level2',
  'level3',
  'sort',
  'order',
  'blad',
];

/** The two levels that end in a count. */
type Counted = 'level2' | 'level3';

/**
 * What the game remembers: which levels are done, and the best count of the two
 * that are counted. There is no score: points were dropped from every level
 * (mobile-pass decision 1 (b)), and a hint costs nothing (decision 2 (b)).
 *
 * Part 1 is a page to try things on, so it cannot end wrong and shows "Lokið".
 * Parts 2 and 3 end "N af M rétt" since 2026-12-22, when a second wrong try began
 * to print the answer and move on (`docs/game-ux-standard.md`); until then
 * "Næsta" waited for a right answer and every run would have read "N af N".
 * Progress saved before the counts has only the booleans and shows "Lokið";
 * older saves also carry `levelNScore` and `totalGamesPlayed`, which are ignored.
 *
 * The two practices beside the levels (`sort`, `order`) are no stig: each keeps its
 * best count under `results` and nothing else, so `N af 3 stigum lokið` counts the
 * three stig alone.
 */
interface Progress {
  level1Completed: boolean;
  level2Completed: boolean;
  level3Completed: boolean;
  results?: Partial<Record<Counted | Practice, { correct: number; total: number }>>;
}

/** How long a screen takes to fade out (each FadePresence's exitDuration below). */
const SCREEN_FADE_MS = 200;

const DEFAULT_PROGRESS: Progress = {
  level1Completed: false,
  level2Completed: false,
  level3Completed: false,
};

/** The core parts in EFNA3JL05, which Siggi approved on 2027-01-01. */
const CORE = ['Er þetta stuðpúði?', '2. Henderson-Hasselbalch-jafnan'];

/**
 * Stuðpúðasmíði.
 *
 * Nærmynd: a buffer and water side by side, scene by scene.
 * Er þetta stuðpúði?: eight glasses, each a buffer or not (a practice, counted).
 * Part 1: the ratio and the pH, by adding and removing molecules (nothing graded).
 * Part 2: Henderson-Hasselbalch to grams, three steps a puzzle.
 * Part 3: the same from stock solutions, to millilitres.
 * Stuðpúði eftir pöntun: what a buffer takes, then two buffers made to order and
 * tested (a practice, counted).
 */
function App() {
  const [activeLevel, setActiveLevel] = useScreen<ActiveLevel>('menu', SCREENS);
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'buffer-recipe-creator-progress',
    DEFAULT_PROGRESS
  );

  // A level card is tapped from wherever the menu was scrolled to. Without this the level
  // opens at that same offset, which on a phone lands deep inside it (part 1 opened on its
  // footer), so start every screen switch at the top, at every width, as the game always
  // has. The first render is skipped. Each level focuses its own heading as it mounts (the
  // screens fade, so a level mounts a render after this runs).
  const pageTopRef = useRef<HTMLDivElement>(null);
  const previousLevel = useRef(activeLevel);
  const returningToMenu = useRef(false);
  useLayoutEffect(() => {
    if (previousLevel.current === activeLevel) return;
    previousLevel.current = activeLevel;
    returningToMenu.current = activeLevel === 'menu';
    revealTop(pageTopRef.current, { anyWidth: true, always: true, gap: 0, instant: true });
  }, [activeLevel]);

  // Back on the menu, the next level not yet done is focused and, on a phone, revealed once
  // the level has faded out; with every level done, the menu's heading is focused.
  const nextLevel = !progress.level1Completed
    ? 'level1'
    : !progress.level2Completed
      ? 'level2'
      : !progress.level3Completed
        ? 'level3'
        : null;
  // A practice is no stig. Left without a count, it is the card the menu returns to; once
  // it has one, the menu goes on to the next stig as from any other screen.
  const leftFrom = useRef<ActiveLevel>('menu');
  const open = (level: ActiveLevel) => {
    leftFrom.current = level;
    setActiveLevel(level);
  };
  const left = leftFrom.current;
  const returnTo =
    left === 'blad' || ((left === 'sort' || left === 'order') && !progress.results?.[left])
      ? left
      : nextLevel;
  const nextLevelRef = useRef(returnTo);
  nextLevelRef.current = returnTo;
  const menuRoot = useCallback((el: HTMLDivElement | null) => {
    if (!el || !returningToMenu.current) return;
    returningToMenu.current = false;
    const card = nextLevelRef.current
      ? el.querySelector<HTMLElement>(`[data-level-card="${nextLevelRef.current}"]`)
      : null;
    focusTarget(card ?? el.querySelector<HTMLElement>('h2'));
    if (card) window.setTimeout(() => revealSpan(card), SCREEN_FADE_MS + 20);
  }, []);

  // A level ends on its own result screen, which stays up: the result is
  // recorded as that screen opens, and the best count is kept for the menu.
  const recordResult = (level: Counted, correct: number, total: number) => {
    const best = progress.results?.[level];
    const better = !best || best.total !== total || correct >= best.correct;
    updateProgress({
      [`${level}Completed`]: true,
      ...(better ? { results: { ...progress.results, [level]: { correct, total } } } : {}),
    } as Partial<Progress>);
  };

  /** A practice saves its best count and completes no stig. */
  const recordPractice = (practice: Practice, correct: number, total: number) => {
    const best = progress.results?.[practice];
    if (best && best.total === total && correct < best.correct) return;
    updateProgress({ results: { ...progress.results, [practice]: { correct, total } } });
  };

  /** What a practice's menu card says: its best count, once it has one. */
  const practiceResult = (practice: Practice): string | null => {
    const counted = progress.results?.[practice];
    return counted ? `${counted.correct} af ${counted.total} rétt` : null;
  };

  /** What a level's menu card says: its best count, or "Lokið" where it has none. */
  const resultOf = (level: 'level1' | Counted): string | null => {
    const counted = level === 'level1' ? undefined : progress.results?.[level];
    if (counted) return `${counted.correct} af ${counted.total} rétt`;
    return progress[`${level}Completed`] ? 'Lokið' : null;
  };

  const toMenu = () => setActiveLevel('menu');

  // Main Menu computed values
  const levelsCompleted = [
    progress.level1Completed,
    progress.level2Completed,
    progress.level3Completed,
  ].filter(Boolean).length;
  // A practice's count is saved too, so the way to clear it shows with nothing else done.
  const anythingSaved =
    levelsCompleted > 0 || Boolean(progress.results?.sort) || Boolean(progress.results?.order);

  return (
    <div ref={pageTopRef}>
      {/* The game's header is the menu's. A section opens with its own bar. */}
      <FadePresence show={activeLevel === 'naermynd'} exitDuration={SCREEN_FADE_MS}>
        <Naermynd onBack={toMenu} />
      </FadePresence>

      <FadePresence show={activeLevel === 'level1'} exitDuration={SCREEN_FADE_MS}>
        <Level1 onComplete={() => updateProgress({ level1Completed: true })} onBack={toMenu} />
      </FadePresence>

      <FadePresence show={activeLevel === 'level2'} exitDuration={SCREEN_FADE_MS}>
        <Level2
          onComplete={(correct, total) => recordResult('level2', correct, total)}
          onBack={toMenu}
        />
      </FadePresence>

      <FadePresence show={activeLevel === 'level3'} exitDuration={SCREEN_FADE_MS}>
        <Level3
          onComplete={(correct, total) => recordResult('level3', correct, total)}
          onBack={toMenu}
        />
      </FadePresence>

      <FadePresence show={activeLevel === 'blad'} exitDuration={SCREEN_FADE_MS}>
        <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100 p-4 md:p-8 phone:p-3">
          <BladScreen onBack={toMenu} />
        </div>
      </FadePresence>

      {(['sort', 'order'] as const).map((practice) => (
        <FadePresence key={practice} show={activeLevel === practice} exitDuration={SCREEN_FADE_MS}>
          <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100 p-4 md:p-8 phone:p-3">
            <AefingScreen
              practice={practice}
              onComplete={(correct, total) => recordPractice(practice, correct, total)}
              onBack={toMenu}
            />
          </div>
        </FadePresence>
      ))}

      <FadePresence show={activeLevel === 'menu'} exitDuration={SCREEN_FADE_MS}>
        <div ref={menuRoot} className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100">
          <Header variant="game" backHref="/efnafraedi/3-ar/games/" gameTitle="Stuðpúðasmíði" />
          <div className="min-h-screen p-4 md:p-8 phone:p-3">
            <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-2xl p-4 sm:p-6 md:p-8 phone:p-3">
              <p className="text-warm-600 mb-4 phone:mb-2">
                Lærðu að búa til stuðpúða með því pH sem þú þarft
              </p>

              {/* What a buffer is, before any section says the word. */}
              <InfoBox kind="plain" heading="Hvað er stuðpúði?" className="mb-8 phone:mb-3">
                <p>
                  <strong>Stuðpúði</strong> er lausn sem heldur pH nærri óbreyttu þótt svolitlu af
                  sterkri sýru eða sterkum basa sé bætt út í hana. Í honum er bæði veik sýra, HA, og
                  samoka basi hennar, A⁻. Sýran eyðir OH⁻ og basinn tekur við H⁺.
                </p>
              </InfoBox>

              {/* Level selection */}
              <CoreParts titles={CORE}>
                <div className="space-y-4 phone:space-y-2">
                  {/* Nærmynd: the Explore phase, before any level. Nothing is graded or stored. */}
                  <MenuCard
                    tone="naermynd"
                    title="Nærmynd"
                    subtitle="Stuðpúði og vatn, skref fyrir skref"
                    description="Sama sýra fer í stuðpúða og í hreint vatn. Sjáðu hvers vegna pH stuðpúðans haggast varla og hvenær hann er búinn."
                    onClick={() => open('naermynd')}
                  />
                  {/* Er þetta stuðpúði?: what a buffer is made of, before the levels work
                    with one. A practice with a count of its own, and none of the three parts. */}
                  <MenuCard
                    tone="aefing"
                    icon="❓"
                    title={SORT_TITLE}
                    subtitle={SORT_SUBTITLE}
                    result={practiceResult('sort')}
                    data-level-card="sort"
                    onClick={() => open('sort')}
                  />
                  <MenuCard
                    tone={1}
                    icon="⚖️"
                    title="1. Hugmyndin"
                    subtitle="Hlutfall sýru og basa ræður pH"
                    description="Bættu sýru og basa í lausn þar til pH er rétt, án þess að reikna. Prófaðu svo hvað stuðpúðinn þinn þolir."
                    result={resultOf('level1')}
                    data-level-card="level1"
                    onClick={() => open('level1')}
                  />
                  <MenuCard
                    tone={2}
                    icon="📐"
                    title="2. Henderson-Hasselbalch-jafnan"
                    subtitle="Fyrst hlutfallið, svo massinn"
                    description="Reiknaðu úr pH og pKa hve mörg grömm þarf af sýrunni og af basanum."
                    result={resultOf('level2')}
                    data-level-card="level2"
                    onClick={() => open('level2')}
                  />
                  <MenuCard
                    tone={3}
                    icon="🏭"
                    title="3. Stuðpúði úr stofnlausnum"
                    subtitle="Rúmmál í stað massa"
                    description="Stofnlausn er tilbúin lausn með þekktan styrk. Reiknaðu hve marga millilítra þarf af hvorri."
                    result={resultOf('level3')}
                    data-level-card="level3"
                    onClick={() => open('level3')}
                  />
                  {/* Stuðpúði eftir pöntun: the levels' arithmetic put to use, so it stands
                    last. A practice with a count of its own. */}
                  <MenuCard
                    tone="aefing"
                    icon="📋"
                    title={ORDER_TITLE}
                    subtitle={ORDER_SUBTITLE}
                    result={practiceResult('order')}
                    data-level-card="order"
                    onClick={() => open('order')}
                  />
                  <PaperCard onClick={() => open('blad')} />
                </div>
              </CoreParts>

              {/* Progress: which levels are done, and the way to start over. */}
              {anythingSaved && (
                <MenuProgress onReset={resetProgress}>
                  {levelsCompleted} af 3 hlutum lokið
                </MenuProgress>
              )}

              {/* Formula reference */}
              <div className="mt-6 bg-warm-50 p-4 rounded-xl">
                <h3 className="font-semibold text-warm-700 mb-2">Helstu formúlur</h3>
                <div className="text-sm space-y-2 text-warm-700">
                  <p>
                    <strong>Henderson-Hasselbalch-jafnan:</strong> pH = pK<sub>a</sub> +
                    log([Basi]/[Sýra])
                  </p>
                  <p>
                    <strong>Hlutfallið:</strong> <Powers text="[Basi]/[Sýra] = 10^(pH − pKa)" />
                  </p>
                  <p>
                    <strong>Massi:</strong> m = n × M (mól × mólmassi)
                  </p>
                  <p>
                    <strong>Rúmmál stofnlausnar:</strong> V = n ÷ C (mól ÷ styrkur)
                  </p>
                  <p>
                    [Sýra] er styrkur veiku sýrunnar, oft skrifaður [HA], og [Basi] er styrkur
                    samoka basans, [A⁻]. Stuðpúði virkar vel þegar pH er innan við 1 frá pK
                    <sub>a</sub>.
                  </p>
                </div>
              </div>

              {/* Why this matters + curriculum */}
              <div className="mt-6 bg-amber-50 p-4 rounded-lg border border-amber-200">
                <h3 className="font-semibold text-amber-800 mb-2">Af hverju stuðpúðar?</h3>
                <p className="text-sm text-amber-700">
                  Stuðpúðar halda pH blóðsins nálægt 7,4. Ef það breytist um meira en 0,3 er
                  lífshætta. Stuðpúðar eru líka notaðir í umhverfisefnafræði og líftækni.
                </p>
              </div>
              <div className="mt-3 text-center text-xs text-warm-500">
                <strong>Námsleiðin:</strong> Gaslögmál → Jafnvægisfastinn → Hliðrun jafnvægis →
                Sýrufastinn → <u>Stuðpúðar</u> → pH Títrun → Leysnijafnvægi → Gibbs-orka
              </div>
              <div className="mt-2 text-center text-xs text-warm-500">Kafli 14 — Efnafræði 2e</div>
              <MoreGamesLink href="/efnafraedi/3-ar/games/" />
            </div>
          </div>
        </div>
      </FadePresence>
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
