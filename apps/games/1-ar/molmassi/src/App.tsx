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

import { BladScreen } from './components/BladScreen';
import { FlestAtom } from './components/FlestAtom';
import { KANNA_TITLE, KannaScreen } from './components/KannaScreen';
import { Level1 } from './components/Level1';
import { Level2 } from './components/Level2';
import { Level3 } from './components/Level3';
import { FLEST_TITLE } from './data/flestAtom';

/** Every screen: the menu, and the sections by the names their addresses carry. */
const SCREENS = ['menu', 'kanna', 'level1', 'level2', 'level3', 'flest', 'blad'] as const;
type AppMode = (typeof SCREENS)[number];

/**
 * What the game remembers: which levels are done, and the best count of right
 * answers in each. There is no score — part 2 paid 10 points an answer and
 * showed them as it went (mobile-pass decision 1 (b)), and a hint never
 * changes a count. A level finished before counts were kept has no
 * `levelNCorrect` and shows as done with no count.
 */
interface Progress {
  level1Completed: boolean;
  level1Correct?: number;
  level1Total?: number;
  level2Completed: boolean;
  level2Correct?: number;
  level2Total?: number;
  level3Completed: boolean;
  level3Correct?: number;
  level3Total?: number;
  /** Kanna, the opening before part 1. Nothing in it is counted, so it is only done or not. */
  kannaCompleted?: boolean;
  /** Hvar eru flest atóm?, the practice after part 3 (2026-12-30): its best run. */
  flestCorrect?: number;
  flestTotal?: number;
}

const DEFAULT_PROGRESS: Progress = {
  level1Completed: false,
  level2Completed: false,
  level3Completed: false,
};

type Level = 1 | 2 | 3;
const LEVELS: Level[] = [1, 2, 3];
const LEVEL_ICONS: Record<Level, string> = { 1: '⚖️', 2: '🔄', 3: '🧩' };
/** Each level's menu card. The title is also the name on the level's own bar. */
const LEVEL_TEXT: Record<Level, { title: string; description: string }> = {
  1: {
    title: '1. Mólmassi',
    description: 'Reiknaðu mólmassa tíu efna úr formúlum þeirra og atómmössum lotukerfisins.',
  },
  2: {
    title: '2. Í mól og til baka',
    description: 'Breyttu grömmum, fjölda sameinda og rúmmáli gass í mól og til baka.',
  },
  3: {
    title: '3. Dæmi í þremur skrefum',
    description: 'Finndu mólmassann, farðu í mól og þaðan í svarið.',
  },
};

/** The parts to take first in EFNA2MH03, from the list Siggi approved (2026-12-31). */
const CORE = ['1. Mólmassi', '2. Í mól og til baka', 'Hvar eru flest atóm?'];

function App() {
  const [mode, setMode] = useScreen<AppMode>('menu', SCREENS);
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'molhugtakidProgress',
    DEFAULT_PROGRESS
  );

  // Each screen swap starts the new screen at its top, with its heading
  // focused (the button that caused the swap has unmounted, and focus would
  // otherwise fall to <body>). Back on the menu, the first level not yet done
  // is revealed and focused instead, or part 1 once all are done. Kanna comes
  // before part 1 for a student who has done neither; one who finished part 1
  // before Kanna existed is not sent back to it.
  const nextLevel = LEVELS.find((level) => !progress[`level${level}Completed`]) ?? 1;
  const nextCard = !progress.kannaCompleted && !progress.level1Completed ? 'kanna' : nextLevel;
  useScreenTop(mode, {
    // A section starts at its top on a laptop too: the menu is taller than a
    // laptop screen, and part 2 opened from the bottom of it began with its
    // heading above the screen.
    anyWidth: mode !== 'menu',
    target: () =>
      mode === 'menu' ? document.querySelector(`[data-level-card="${nextCard}"]`) : null,
  });

  const toMenu = () => setMode('menu');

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
    progress[`level${level}Completed`]
      ? resultLabel(progress[`level${level}Correct`], progress[`level${level}Total`])
      : null;

  if (mode === 'kanna') {
    return (
      <KannaScreen onBack={toMenu} onComplete={() => updateProgress({ kannaCompleted: true })} />
    );
  }

  if (mode === 'level1') {
    return <Level1 title={LEVEL_TEXT[1].title} onBack={toMenu} onComplete={recordLevel(1)} />;
  }

  if (mode === 'level2') {
    return (
      <Level2
        title={LEVEL_TEXT[2].title}
        onBack={toMenu}
        onComplete={recordLevel(2)}
        // A student who has finished the level opens straight on its practice.
        initialProgress={progress.level2Completed}
      />
    );
  }

  if (mode === 'level3') {
    return <Level3 title={LEVEL_TEXT[3].title} onBack={toMenu} onComplete={recordLevel(3)} />;
  }

  if (mode === 'blad') return <BladScreen onBack={toMenu} />;

  if (mode === 'flest') {
    return (
      <FlestAtom
        onBack={toMenu}
        onComplete={(correct, total) =>
          updateProgress({
            flestCorrect: Math.max(
              progress.flestTotal === total ? (progress.flestCorrect ?? 0) : 0,
              correct
            ),
            flestTotal: total,
          })
        }
      />
    );
  }

  const anyProgress =
    progress.flestTotal !== undefined ||
    progress.kannaCompleted ||
    progress.level1Completed ||
    progress.level2Completed ||
    progress.level3Completed;

  // The menu, in the order every game's menu has (docs/game-ux-standard.md).
  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white">
      <Header variant="game" backHref="/efnafraedi/1-ar/games/" gameTitle="Mólhugtakið" />
      <main className="max-w-2xl mx-auto px-4 py-8 phone:py-3">
        {/* The tagline restates the cards: a phone leaves it to screen readers,
            so the cards start at the top of the first screen. */}
        <p className="text-warm-600 text-center mb-8 phone:sr-only">
          Lærðu um mólmassa, mól og tölu Avogadros
        </p>

        <CoreParts titles={CORE}>
          <div className="space-y-4 phone:space-y-3">
            {/* Kanna: counting by weighing and the mole, before part 1 asks for a molar mass. */}
            <MenuCard
              tone="kanna"
              data-level-card="kanna"
              onClick={() => setMode('kanna')}
              title={KANNA_TITLE}
              subtitle="Að telja með vog: frá skrúfum til atóma"
              description="Fjórar spár um skrúfur, rær og atóm, og vog sem telur mól, áður en mólmassinn kemur til sögunnar."
              result={progress.kannaCompleted ? resultLabel() : null}
            />

            {LEVELS.map((level) => (
              <MenuCard
                key={level}
                tone={level}
                icon={LEVEL_ICONS[level]}
                data-level-card={level}
                onClick={() => setMode(`level${level}`)}
                title={LEVEL_TEXT[level].title}
                description={LEVEL_TEXT[level].description}
                result={levelResult(level)}
              />
            ))}

            {/* After part 3: grams, particles and litres are all turned to moles by then. */}
            <MenuCard
              tone="aefing"
              icon="🧮"
              data-level-card="flest"
              onClick={() => setMode('flest')}
              title={FLEST_TITLE}
              description="Berðu saman fjögur sýni og finndu hvar atómin eru flest."
              result={
                progress.flestTotal === undefined
                  ? null
                  : resultLabel(progress.flestCorrect, progress.flestTotal)
              }
            />

            <PaperCard onClick={() => setMode('blad')} />
          </div>
        </CoreParts>

        {/* Why this matters + curriculum */}
        <div className="mt-6 bg-amber-50 p-4 rounded-lg border border-amber-200">
          <h2 className="font-semibold text-amber-800 mb-2">Af hverju mólmassi?</h2>
          <p className="text-sm text-amber-700">
            Efnajafna segir hve margar sameindir hvarfast hver við aðra, en á tilraunastofunni eru
            efni vigtuð í grömmum. Mólmassinn tengir þetta tvennt: með honum má telja sameindir með
            vog.
          </p>
        </div>
        <div className="mt-3 text-center text-xs text-warm-500">
          <strong>Námsleiðin:</strong> Einingagreining → Lotukerfið → Nafnakerfið → Stilla
          efnajöfnur → <u>Mólhugtakið</u> → Reynsluformúlur → Takmarkandi hvarfefni →
          Útfellingarhvörf → Lausnir → Einingakeðjan
        </div>
        <div className="mt-2 text-center text-xs text-warm-500">Kafli 3 — Efnafræði 2e</div>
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
