import { useCallback } from 'react';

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

// Import Level components
import { Accuracy } from './components/Accuracy';
import { BladScreen } from './components/BladScreen';
import { KvardarScreen } from './components/KvardarScreen';
import { Level0SigFigs } from './components/Level0SigFigs';
import { Level1Conceptual } from './components/Level1Conceptual';
import { Level2 } from './components/Level2';
import { Level3 } from './components/Level3';
import { MAELIBEKKUR_TITLE, Maelibekkur } from './components/Maelibekkur';
import { SizeFirst } from './components/SizeFirst';
import { Temperature } from './components/Temperature';
import { KVARDAR_CARD, KVARDAR_TITLE } from './data/kvardar';
import { STAERD_CARD, STAERD_TITLE } from './data/staerd';

interface Progress {
  /** Levels finished before a level reported a count: their cards read `Lokið`. */
  completed: number[];
  /** The opening ends `Lokið`: nothing in it is counted. */
  kvardarCompleted?: boolean;
  /** The best run of each level, as `N af M rétt` (`resultLabel`). */
  level0Correct?: number;
  level0Total?: number;
  level2Correct?: number;
  level2Total?: number;
  level3Correct?: number;
  level3Total?: number;
  /** The best run of each practice and of the bench, kept apart from the levels. */
  staerdCorrect?: number;
  staerdTotal?: number;
  temperatureCorrect?: number;
  temperatureTotal?: number;
  accuracyCorrect?: number;
  accuracyTotal?: number;
  maelibekkurCorrect?: number;
  maelibekkurTotal?: number;
}

type CountedSection =
  'level0' | 'level2' | 'level3' | 'staerd' | 'temperature' | 'accuracy' | 'maelibekkur';

/** Every screen: the menu, and the sections by the names their addresses carry. */
const SCREENS = [
  'menu',
  'blad',
  'kvardar',
  'level1',
  'level0',
  'level2',
  'level3',
  'staerd',
  'temperature',
  'accuracy',
  'maelibekkur',
] as const satisfies readonly ('menu' | 'blad' | 'kvardar' | 'level1' | CountedSection)[];
type Screen = (typeof SCREENS)[number];

/** The core parts in EFNA2AT02, which Siggi approved on 2027-01-01. */
const CORE = ['1. Umreiknistuðlar', '2. Stuðlar í keðju', 'Markverðir stafir'];

/**
 * Main application component for Dimensional Analysis Game
 */
function App() {
  const [screen, setScreen] = useScreen<Screen>('menu', SCREENS);
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'dimensional-analysis-progress',
    {
      completed: [],
    }
  );
  const completedLevels = progress.completed;

  /** A counted section is recorded as its result screen opens; the best run is kept. */
  const recordCount = (key: CountedSection, correct: number, total: number) => {
    // A count out of another total (a run of another length) is not comparable.
    const best = progress[`${key}Total`] === total ? (progress[`${key}Correct`] ?? 0) : 0;
    updateProgress({
      [`${key}Correct`]: Math.max(best, correct),
      [`${key}Total`]: total,
    } as Partial<Progress>);
  };

  /** `N af M rétt`, or `Lokið` for a level finished before counts were kept. */
  const levelResult = (level: 0 | 2 | 3): string | null => {
    const total = progress[`level${level}Total`];
    if (total !== undefined) return resultLabel(progress[`level${level}Correct`] ?? 0, total);
    return completedLevels.includes(level) ? resultLabel() : null;
  };

  const markCompleted = useCallback(
    (level: number) => {
      if (completedLevels.includes(level)) return;
      updateProgress({ completed: [...completedLevels, level] });
    },
    [completedLevels, updateProgress]
  );

  // Each screen swap starts the new screen at its top on a phone with its
  // heading focused (the button that caused the swap has unmounted, and focus
  // would otherwise fall to <body>). Back on the menu, the card to go on with is
  // revealed and focused instead. A section starts at its top on a laptop
  // too: the last cards are below the fold there, and a section opened from them
  // kept the menu's scroll, with its title under the header.
  // A level is done once it is in `completed` (part 1, and old saves) or has a count.
  const levelDone = (level: number) =>
    completedLevels.includes(level) ||
    (level !== 1 && progress[`level${level as 0 | 2 | 3}Total`] !== undefined);
  // In the order of the menu: Markverðir stafir, which is `level0` in saved progress, before part 3.
  const LEVELS = [1, 2, 0, 3];
  const anyProgress =
    LEVELS.some(levelDone) ||
    progress.kvardarCompleted ||
    progress.staerdTotal !== undefined ||
    progress.temperatureTotal !== undefined ||
    progress.accuracyTotal !== undefined ||
    progress.maelibekkurTotal !== undefined;
  // Someone new starts at the opening. Someone with a level behind them goes on with the levels,
  // so an opening added later does not pull them back.
  const nextCard =
    !progress.kvardarCompleted && !LEVELS.some(levelDone)
      ? 'kvardar'
      : LEVELS.find((level) => !levelDone(level));
  useScreenTop(screen, {
    anyWidth: screen !== 'menu',
    target: () =>
      screen === 'menu' && nextCard !== undefined
        ? document.querySelector(`[data-level-card="${nextCard}"]`)
        : null,
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white">
      {/* The site header is the menu's. A section screen has one bar, its
          `SectionBar`, and so one way back; it also starts at the top of the
          window, which is part of what lets a laptop show a verdict and its
          action row without scrolling. */}
      {screen === 'menu' && (
        <Header variant="game" backHref="/efnafraedi/1-ar/games/" gameTitle="Einingagreining" />
      )}
      <div className="min-h-screen">
        {/* Accessibility Skip Link */}
        <a href="#main-content" className="skip-link">
          Fara beint í efnið
        </a>

        {/* Main Content */}
        <main id="main-content" className="container mx-auto px-4 py-4 sm:py-8">
          {/* On the menu only: a section screen opens with its SectionBar. */}
          {screen === 'menu' && (
            <p className="text-lg text-warm-600 text-center mb-4 sm:mb-8 phone:sr-only">
              Kvennaskólinn – Efnafræði 1. ár
            </p>
          )}

          {/* The menu, in the order every game's menu has (docs/game-ux-standard.md):
              the opening, the parts with the practices that belong to them, then the experiment. */}
          {screen === 'menu' && (
            <div className="max-w-2xl mx-auto">
              <CoreParts titles={CORE}>
                <div className="space-y-4 phone:space-y-3">
                  {/* The opening: where a conversion factor comes from (review-queue C76). */}
                  <MenuCard
                    tone="kanna"
                    data-level-card="kvardar"
                    onClick={() => setScreen('kvardar')}
                    title={KVARDAR_TITLE}
                    description={KVARDAR_CARD}
                    result={progress.kvardarCompleted ? resultLabel() : null}
                  />
                  <MenuCard
                    tone={1}
                    icon="💡"
                    data-level-card={1}
                    onClick={() => setScreen('level1')}
                    title="1. Umreiknistuðlar"
                    description="Sjáðu hvernig einingar styttast út – engir útreikningar"
                    result={completedLevels.includes(1) ? resultLabel() : null}
                  />
                  {/* Beside part 1, whose factor it uses, and before the levels that calculate. */}
                  <MenuCard
                    tone="aefing"
                    icon="⚖️"
                    data-level-card="staerd"
                    onClick={() => setScreen('staerd')}
                    title={STAERD_TITLE}
                    description={STAERD_CARD}
                    result={
                      progress.staerdTotal !== undefined
                        ? resultLabel(progress.staerdCorrect ?? 0, progress.staerdTotal)
                        : null
                    }
                  />
                  <MenuCard
                    tone={2}
                    icon="🔗"
                    data-level-card={2}
                    onClick={() => setScreen('level2')}
                    title="2. Stuðlar í keðju"
                    description="Raðaðu umreiknistuðlum í keðju"
                    result={levelResult(2)}
                  />
                  {/* What a measurement is worth and how it is written, before part 3 calculates with
                    measured numbers. */}
                  <MenuCard
                    tone="aefing"
                    icon="🎯"
                    data-level-card="accuracy"
                    onClick={() => setScreen('accuracy')}
                    title="Hittni og nákvæmni"
                    description="Rétt gildi eða endurteknar mælingar?"
                    result={
                      progress.accuracyTotal !== undefined
                        ? resultLabel(progress.accuracyCorrect ?? 0, progress.accuracyTotal)
                        : null
                    }
                  />
                  {/* Markverðir stafir — significant figures. Siggi's ruling 2026-09-19: this
                    lives inside Einingagreining, not in its own game. It comes
                    before part 3, which marks students on it. */}
                  <MenuCard
                    tone="aefing"
                    icon="🔢"
                    data-level-card={0}
                    onClick={() => setScreen('level0')}
                    title="Markverðir stafir"
                    description="Hversu nákvæm er mælingin og hvernig skrifarðu það niður?"
                    result={levelResult(0)}
                  />
                  <MenuCard
                    tone={3}
                    icon="🧮"
                    data-level-card={3}
                    onClick={() => setScreen('level3')}
                    title="3. Lengri dæmi og villuleit"
                    description="Finndu villur, veldu stystu leiðina og reiknaðu í fleiri skrefum"
                    result={levelResult(3)}
                  />

                  {/* A practice, not a part (year-1 plan item 14):
                    temperature is the one conversion that is not a factor. */}
                  <MenuCard
                    tone="aefing"
                    icon="🧊"
                    data-level-card="temperature"
                    onClick={() => setScreen('temperature')}
                    title="Hitastig"
                    description="Umreikningur milli °C, K og °F"
                    result={
                      progress.temperatureTotal !== undefined
                        ? resultLabel(progress.temperatureCorrect ?? 0, progress.temperatureTotal)
                        : null
                    }
                  />

                  <PaperCard onClick={() => setScreen('blad')} />

                  {/* The bench for the class lab Tilraun 1 — Eðlismassi (spring course). */}
                  <MenuCard
                    tone="tilraun"
                    data-level-card="maelibekkur"
                    onClick={() => setScreen('maelibekkur')}
                    title={MAELIBEKKUR_TITLE}
                    subtitle="Tilraun 1: Eðlismassi"
                    description="Æfðu þig fyrir tilraunina: lestu af mæliglasi, mettu óvissu mælitækjanna og reiknaðu eðlismassa vatns, áls, kopars og blýs."
                    result={
                      progress.maelibekkurTotal !== undefined
                        ? resultLabel(progress.maelibekkurCorrect ?? 0, progress.maelibekkurTotal)
                        : null
                    }
                  />
                </div>
              </CoreParts>

              {/* Why this matters + curriculum position */}
              <div className="mt-6 bg-amber-50 p-4 rounded-lg border border-amber-200">
                <h2 className="font-semibold text-amber-800 mb-2">Af hverju einingagreining?</h2>
                <p className="text-sm text-amber-700">
                  Árið 1999 tapaðist geimfarið Mars Climate Orbiter vegna einingavillu: annað teymið
                  notaði pundkraft en hitt njúton. Einingagreining kemur í veg fyrir slíkar villur í
                  lyfjafræði, verkfræði og öllum vísindum.
                </p>
              </div>

              <div className="mt-3 text-center text-xs text-warm-500">
                <strong>Námsleiðin:</strong> <u>Einingagreining</u> → Lotukerfið → Nafnakerfið →
                Stilla efnajöfnur → Mólhugtakið → Reynsluformúlur → Takmarkandi hvarfefni →
                Útfellingarhvörf → Lausnir → Einingakeðjan
              </div>
              <div className="mt-2 text-center text-xs text-warm-500">Kafli 1 — Efnafræði 2e</div>
              <MoreGamesLink href="/efnafraedi/1-ar/games/" />

              {anyProgress && (
                <div className="mt-6 flex justify-center">
                  <MenuReset onReset={resetProgress} />
                </div>
              )}
            </div>
          )}

          {/* Section screens */}
          {screen === 'kvardar' && (
            <KvardarScreen
              onComplete={() => {
                updateProgress({ kvardarCompleted: true });
                setScreen('menu');
              }}
              onBack={() => setScreen('menu')}
            />
          )}

          {screen === 'level0' && (
            <Level0SigFigs
              onComplete={(correct, total) => recordCount('level0', correct, total)}
              onBack={() => setScreen('menu')}
            />
          )}

          {screen === 'level1' && (
            <Level1Conceptual
              onComplete={() => markCompleted(1)}
              onBack={() => setScreen('menu')}
            />
          )}

          {screen === 'level2' && (
            <Level2
              onComplete={(correct, total) => recordCount('level2', correct, total)}
              onBack={() => setScreen('menu')}
            />
          )}

          {screen === 'level3' && (
            <Level3
              onComplete={(correct, total) => recordCount('level3', correct, total)}
              onBack={() => setScreen('menu')}
            />
          )}
          {screen === 'staerd' && (
            <SizeFirst
              onComplete={(correct, total) => recordCount('staerd', correct, total)}
              onBack={() => setScreen('menu')}
            />
          )}
          {screen === 'blad' && <BladScreen onBack={() => setScreen('menu')} />}

          {screen === 'temperature' && (
            <Temperature
              onComplete={(correct, total) => recordCount('temperature', correct, total)}
              onBack={() => setScreen('menu')}
            />
          )}
          {screen === 'accuracy' && (
            <Accuracy
              onComplete={(correct, total) => recordCount('accuracy', correct, total)}
              onBack={() => setScreen('menu')}
            />
          )}
          {screen === 'maelibekkur' && (
            <Maelibekkur
              onComplete={(correct, total) => recordCount('maelibekkur', correct, total)}
              onBack={() => setScreen('menu')}
            />
          )}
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
