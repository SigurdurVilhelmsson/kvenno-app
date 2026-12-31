import { Fragment } from 'react';

import {
  CoreParts,
  ErrorBoundary,
  Header,
  MenuCard,
  MenuReset,
  MoreGamesLink,
  resultLabel,
} from '@shared/components';
import { PaperCard } from '@shared/components/PaperTasks';
import { useScreen } from '@shared/hooks';
import { useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { AL_OG_KOPAR_TITLE, AlOgKopar } from './components/AlOgKopar';
import { BladScreen } from './components/BladScreen';
import { BlodrurScreen } from './components/BlodrurScreen';
import { Level1 } from './components/Level1';
import { Level2 } from './components/Level2';
import { Level3 } from './components/Level3';
import { Moltafla } from './components/Moltafla';
import { BLODRUR_CARD, BLODRUR_TITLE } from './data/blodrur';
import { MOLTAFLA_CARD, MOLTAFLA_TITLE } from './data/moltafla';

import './styles.css';

/** Every screen: the menu, and the sections by the names their addresses carry. */
const SCREENS = [
  'menu',
  'blodrur',
  'level1',
  'level2',
  'moltafla',
  'level3',
  'alOgKopar',
  'blad',
] as const;
type Screen = (typeof SCREENS)[number];

type Level = 1 | 2 | 3;

const LEVELS: readonly Level[] = [1, 2, 3];

/** A section's one name: on its menu card and on its own bar. */
const LEVEL_TITLES: Record<Level, string> = {
  1: '1. Hvort klárast fyrst?',
  2: '2. Hve mikið myndast?',
  3: '3. Heimtur í grömmum',
};

const LEVEL_DESCRIPTIONS: Record<Level, string> = {
  1: 'Teldu eindirnar á myndunum og finndu takmarkandi hvarfefnið.',
  2: 'Reiknaðu hve oft hvarfið getur gerst og hve mikið myndast. Aðferðin er sýnd.',
  3: 'Reiknaðu í grömmum: hvort efnið klárast fyrst, hve mikið getur myndast og hve stór hluti af því fékkst.',
};

const LEVEL_ICONS: Record<Level, string> = { 1: '💡', 2: '🧮', 3: '⚖️' };

/**
 * What the game remembers: which levels are done, and the best count of right
 * answers in each. There is no score — every level paid points, and part 3 paid
 * a step put right after its answer was shown the same as one right at once
 * (mobile-pass decisions 1 (b) and 54 (a)).
 *
 * Progress saved before the change carries points and no `levelNCorrect`; those
 * levels show as done with no count, rather than reading old points as a
 * number of right answers.
 */
interface Progress {
  /** The opening ends `Lokið`: nothing in it is counted. */
  blodrurCompleted?: boolean;
  level1Completed: boolean;
  level1Correct?: number;
  level1Total?: number;
  level2Completed: boolean;
  level2Correct?: number;
  level2Total?: number;
  /** Optional: progress saved before it existed lacks it. */
  level3Completed?: boolean;
  level3Correct?: number;
  level3Total?: number;
  /**
   * The old format's part 3 points, read only to tell that the level was
   * played before `level3Completed` existed. Never shown.
   */
  level3BestScore?: number;
  /** The best run of the mole-table practice after part 2. */
  moltaflaCorrect?: number;
  moltaflaTotal?: number;
  /** The best run at the bench Ál og kopar, the class lab. Not one of the three levels. */
  alOgKoparCorrect?: number;
  alOgKoparTotal?: number;
}

const DEFAULT_PROGRESS: Progress = {
  level1Completed: false,
  level2Completed: false,
  level3Completed: false,
};

/** The parts to take first in EFNA2MH03, from the list Siggi approved (2026-12-31). */
const CORE = ['1. Hvort klárast fyrst?', 'Byrjun, breyting, lok', '3. Heimtur í grömmum'];

function App() {
  const [screen, setScreen] = useScreen<Screen>('menu', SCREENS);
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'takmarkandi-levels-progress',
    DEFAULT_PROGRESS
  );

  // Finishing part 3 counts even with nothing right; old points alone stand in
  // for progress saved before the flag.
  const level3Done = Boolean(progress.level3Completed) || (progress.level3BestScore ?? 0) > 0;
  const done: Record<Level, boolean> = {
    1: progress.level1Completed,
    2: progress.level2Completed,
    3: level3Done,
  };

  // Each screen swap starts the new screen at its top. Back on the menu, the
  // first level not yet done is revealed and focused instead, or part 1 once
  // all are done: the button that caused the swap has unmounted, and focus
  // would otherwise fall to <body>. The opening comes before them, but not for
  // a student who has a level behind them.
  const nextCard =
    !progress.blodrurCompleted && !LEVELS.some((level) => done[level])
      ? 'blodrur'
      : (LEVELS.find((level) => !done[level]) ?? 1);
  useScreenTop(screen, {
    // At every width, as this game's menu and levels always opened.
    anyWidth: true,
    target: () =>
      screen === 'menu' ? document.querySelector(`[data-level-card="${nextCard}"]`) : null,
  });

  const toMenu = () => setScreen('menu');

  /** A level's result is recorded when its result screen opens; the best run is kept. */
  const recordLevel = (level: Level) => (correct: number, total: number) => {
    // A count out of another total (a run of another length) is not comparable.
    const best = progress[`level${level}Total`] === total ? progress[`level${level}Correct`] : 0;
    updateProgress({
      [`level${level}Completed`]: true,
      [`level${level}Correct`]: Math.max(best ?? 0, correct),
      [`level${level}Total`]: total,
    } as Partial<Progress>);
  };

  /** "6 af 8 rétt", or "Lokið" for a level finished before counts were kept. */
  const levelResult = (level: Level): string | null =>
    done[level]
      ? resultLabel(progress[`level${level}Correct`], progress[`level${level}Total`])
      : null;

  if (screen === 'blodrur') {
    return (
      <main className="min-h-screen bg-gradient-to-b from-orange-50 to-white px-3 py-4 sm:p-4 phone:pt-2">
        <BlodrurScreen
          onComplete={() => {
            updateProgress({ blodrurCompleted: true });
            toMenu();
          }}
          onBack={toMenu}
        />
      </main>
    );
  }

  if (screen === 'level1') {
    return <Level1 title={LEVEL_TITLES[1]} onComplete={recordLevel(1)} onBack={toMenu} />;
  }

  if (screen === 'level2') {
    return <Level2 title={LEVEL_TITLES[2]} onComplete={recordLevel(2)} onBack={toMenu} />;
  }

  if (screen === 'moltafla') {
    return (
      <Moltafla
        onComplete={(correct, total) =>
          updateProgress({
            moltaflaCorrect: Math.max(progress.moltaflaCorrect ?? 0, correct),
            moltaflaTotal: total,
          })
        }
        onBack={toMenu}
      />
    );
  }

  if (screen === 'level3') {
    return <Level3 title={LEVEL_TITLES[3]} onComplete={recordLevel(3)} onBack={toMenu} />;
  }

  if (screen === 'blad') return <BladScreen onBack={toMenu} />;

  // The bench shows its own result, so finishing it records the count and stays.
  if (screen === 'alOgKopar') {
    return (
      <main className="min-h-screen bg-gradient-to-b from-orange-50 to-white px-3 py-4 sm:p-4 phone:pt-2">
        <AlOgKopar
          onComplete={(correct, total) =>
            updateProgress({
              alOgKoparCorrect: Math.max(progress.alOgKoparCorrect ?? 0, correct),
              alOgKoparTotal: total,
            })
          }
          onBack={toMenu}
        />
      </main>
    );
  }

  const anyProgress =
    Boolean(progress.blodrurCompleted) ||
    LEVELS.some((level) => done[level]) ||
    progress.moltaflaTotal !== undefined ||
    progress.alOgKoparTotal !== undefined;

  // The menu, in the order every game's menu has (docs/game-ux-standard.md).
  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white">
      <Header variant="game" backHref="/efnafraedi/1-ar/games/" gameTitle="Takmarkandi hvarfefni" />
      <main className="max-w-2xl mx-auto px-4 py-8 phone:py-3">
        {/* The tagline restates the cards: a phone leaves it to screen readers,
            so the cards start at the top of the first screen. */}
        <p className="text-warm-600 text-center mb-8 phone:sr-only">
          Lærðu að finna takmarkandi hvarfefni og reikna heimtur
        </p>

        <CoreParts titles={CORE}>
          <div className="space-y-4 phone:space-y-3">
            {/* What stops a reaction, seen before part 1 states the rule. Nothing is counted. */}
            <MenuCard
              tone="kanna"
              data-level-card="blodrur"
              onClick={() => setScreen('blodrur')}
              title={BLODRUR_TITLE}
              description={BLODRUR_CARD}
              result={progress.blodrurCompleted ? resultLabel() : null}
            />

            {LEVELS.map((level) => (
              <Fragment key={level}>
                <MenuCard
                  tone={level}
                  icon={LEVEL_ICONS[level]}
                  data-level-card={level}
                  onClick={() => setScreen(`level${level}`)}
                  title={LEVEL_TITLES[level]}
                  description={LEVEL_DESCRIPTIONS[level]}
                  result={levelResult(level)}
                />
                {/* The same count in moles, as the class writes it, before part 3 weighs. */}
                {level === 2 && (
                  <MenuCard
                    tone="aefing"
                    icon="📋"
                    data-level-card="moltafla"
                    onClick={() => setScreen('moltafla')}
                    title={MOLTAFLA_TITLE}
                    description={MOLTAFLA_CARD}
                    result={
                      progress.moltaflaTotal !== undefined
                        ? resultLabel(progress.moltaflaCorrect ?? 0, progress.moltaflaTotal)
                        : null
                    }
                  />
                )}
              </Fragment>
            ))}

            <PaperCard onClick={() => setScreen('blad')} />

            {/* The class lab as a bench: a card of its own, not a fourth level. */}
            <MenuCard
              tone="tilraun"
              data-level-card="alOgKopar"
              onClick={() => setScreen('alOgKopar')}
              title={AL_OG_KOPAR_TITLE}
              subtitle="Verkleg æfing: Takmarkandi þáttur"
              description="Æfðu þig fyrir verklegu æfinguna: vigtaðu ál og kopar(II)klóríð hópsins þíns, sjáðu hvað gerist í glasinu og fylltu út töflu vinnuseðilsins."
              result={
                progress.alOgKoparTotal !== undefined
                  ? resultLabel(progress.alOgKoparCorrect ?? 0, progress.alOgKoparTotal)
                  : null
              }
            />
          </div>
        </CoreParts>

        {/* Why this matters + curriculum */}
        <div className="mt-6 bg-amber-50 p-4 rounded-lg border border-amber-200">
          <h2 className="font-semibold text-amber-800 mb-2">Af hverju takmarkandi hvarfefni?</h2>
          <p className="text-sm text-amber-700">
            Hráefnið sem klárast fyrst ræður því hve mikið er hægt að framleiða. Í lyfjaframleiðslu
            er þess vegna reiknað út fyrir fram hve mikið þarf af hverju efni, svo að sem minnst
            fari til spillis.
          </p>
        </div>
        <div className="mt-3 text-center text-xs text-warm-500">
          <strong>Námsleiðin:</strong> Einingagreining → Lotukerfið → Nafnakerfið → Stilla
          efnajöfnur → Mólhugtakið → Reynsluformúlur → <u>Takmarkandi hvarfefni</u> →
          Útfellingarhvörf → Lausnir → Einingakeðjan
        </div>
        <div className="mt-2 text-center text-xs text-warm-500">Kafli 4 — Efnafræði 2e</div>
        <MoreGamesLink href="/efnafraedi/1-ar/games/" />

        {/* Reset */}
        {anyProgress && (
          <div className="mt-6 flex justify-center">
            <MenuReset onReset={resetProgress} />
          </div>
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
