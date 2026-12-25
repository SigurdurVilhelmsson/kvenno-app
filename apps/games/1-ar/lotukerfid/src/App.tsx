import { useState } from 'react';

import { ErrorBoundary, Header, MenuCard, MoreGamesLink, resultLabel } from '@shared/components';
import { useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { AtomsmidjaScreen } from './components/AtomsmidjaScreen';
import { Frumefnabekkur } from './components/Frumefnabekkur';
import { Level1 } from './components/Level1';
import { Level2 } from './components/Level2';
import { Level3 } from './components/Level3';
import { MynstridScreen } from './components/MynstridScreen';
import { PontunScreen } from './components/PontunScreen';
import { ATOMSMIDJA_TITLE, CARDS, PONTUN_TITLE } from './data/atomsmidja';
import { CARD, FRUMEFNABEKKUR_TITLE } from './data/frumefnabekkur';
import { CARD as MYNSTRID_CARD, MYNSTRID_TITLE } from './data/mynstrid';

type AppMode = 'menu' | 'atom' | 'pontun' | 'mynstur' | 'level1' | 'level2' | 'level3' | 'frumefni';
type LevelNumber = 1 | 2 | 3;

interface Progress {
  level1Completed: boolean;
  level2Completed: boolean;
  level3Completed: boolean;
  /** The best run of each level, shown on its card as "N af M rétt". */
  level1Correct?: number;
  level1Total?: number;
  level2Correct?: number;
  level2Total?: number;
  level3Correct?: number;
  level3Total?: number;
  /** Atómsmiðjan has been played to its end; nothing in it is counted. */
  atomCompleted?: boolean;
  /** The best run of Smíðað eftir pöntun; set once it has been finished. */
  pontunCorrect?: number;
  pontunTotal?: number;
  /** Mynstrið has been played to its end; nothing in it is counted. */
  mynsturCompleted?: boolean;
  /** The best run of the lab Frumefnatilraunin; set once it has been finished. */
  frumefniCorrect?: number;
  frumefniTotal?: number;
}

const DEFAULT_PROGRESS: Progress = {
  level1Completed: false,
  level2Completed: false,
  level3Completed: false,
};

const LEVEL_KEYS: Record<LevelNumber, 'level1Completed' | 'level2Completed' | 'level3Completed'> = {
  1: 'level1Completed',
  2: 'level2Completed',
  3: 'level3Completed',
};

const LEVELS: {
  level: LevelNumber;
  mode: AppMode;
  icon: string;
  title: string;
  description: string;
}[] = [
  {
    level: 1,
    mode: 'level1',
    icon: '🔍',
    title: 'Stig 1: Þekkja frumefni',
    description: 'Finndu frumefni í lotukerfinu og þekktu tákn þeirra',
  },
  {
    level: 2,
    mode: 'level2',
    icon: '📊',
    title: 'Stig 2: Flokkar og lotubundnir eiginleikar',
    description: 'Flokka frumefni og skilja mynstur lotukerfisins',
  },
  {
    level: 3,
    mode: 'level3',
    icon: '⚛️',
    title: 'Stig 3: Atómbygging',
    description: 'Róteindir, nifteindir og rafeindir frumefna',
  },
];

function App() {
  const [mode, setMode] = useState<AppMode>('menu');
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'lotukerfidProgress',
    DEFAULT_PROGRESS
  );

  // Each screen swap starts the new screen at the top of the page, a level at
  // every width (the menu is taller than a laptop window, and a level opened
  // from its last card would start with its bar above the window), and focuses
  // its heading: the button that caused the swap has unmounted, and focus would
  // otherwise fall to <body>. Back on the menu, a phone reveals the first level
  // not yet done (Stig 1 once all are done), and focus goes to it at every width. A student who
  // has finished neither Atómsmiðjan nor a level starts at Atómsmiðjan, the first card.
  const nextLevel = ([1, 2, 3] as const).find((level) => !progress[LEVEL_KEYS[level]]) ?? 1;
  const nextCard = !progress.atomCompleted && !progress.level1Completed ? 'atom' : nextLevel;
  useScreenTop(mode, {
    anyWidth: true,
    target: () =>
      mode === 'menu' ? document.querySelector(`[data-level-card="${nextCard}"]`) : null,
  });

  const toMenu = () => setMode('menu');

  /** A level's result is recorded when its result screen opens; the best run is kept. */
  const recordLevel = (level: LevelNumber, correct: number, total: number) => {
    // A count out of another total (a run of another length) is not comparable.
    const best = progress[`level${level}Total`] === total ? progress[`level${level}Correct`] : 0;
    updateProgress({
      [LEVEL_KEYS[level]]: true,
      [`level${level}Correct`]: Math.max(best ?? 0, correct),
      [`level${level}Total`]: total,
    } as Partial<Progress>);
  };

  /** "N af M rétt" once a level has a counted run; "Lokið" for one finished before counts were kept. */
  const levelResult = (level: LevelNumber): string | null => {
    if (!progress[LEVEL_KEYS[level]]) return null;
    return resultLabel(progress[`level${level}Correct`], progress[`level${level}Total`]);
  };

  if (mode === 'atom') {
    return (
      <AtomsmidjaScreen
        onBack={toMenu}
        onComplete={() => {
          updateProgress({ atomCompleted: true });
          toMenu();
        }}
      />
    );
  }

  if (mode === 'pontun') {
    return (
      <PontunScreen
        onBack={toMenu}
        onComplete={(correct, total) =>
          updateProgress({
            pontunCorrect: Math.max(progress.pontunCorrect ?? 0, correct),
            pontunTotal: total,
          })
        }
      />
    );
  }

  if (mode === 'mynstur') {
    return (
      <MynstridScreen
        onBack={toMenu}
        onComplete={() => {
          updateProgress({ mynsturCompleted: true });
          toMenu();
        }}
      />
    );
  }

  if (mode === 'level1') {
    return <Level1 onBack={toMenu} onComplete={(c, n) => recordLevel(1, c, n)} />;
  }

  if (mode === 'level2') {
    return <Level2 onBack={toMenu} onComplete={(c, n) => recordLevel(2, c, n)} />;
  }

  if (mode === 'level3') {
    return <Level3 onBack={toMenu} onComplete={(c, n) => recordLevel(3, c, n)} />;
  }

  if (mode === 'frumefni') {
    return (
      <Frumefnabekkur
        onBack={toMenu}
        onComplete={(correct, total) =>
          updateProgress({
            frumefniCorrect: Math.max(progress.frumefniCorrect ?? 0, correct),
            frumefniTotal: total,
          })
        }
      />
    );
  }

  const anyProgress =
    progress.atomCompleted ||
    progress.pontunTotal !== undefined ||
    progress.mynsturCompleted ||
    progress.level1Completed ||
    progress.level2Completed ||
    progress.level3Completed ||
    progress.frumefniTotal !== undefined;

  // The menu, in the order every game's menu has (docs/game-ux-standard.md).
  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white">
      <Header variant="game" backHref="/efnafraedi/1-ar/games/" gameTitle="Lotukerfið" />
      <main className="max-w-2xl mx-auto px-4 py-8 phone:py-3">
        <p className="text-warm-600 text-center mb-8 phone:sr-only">
          Kynntu þér lotukerfið, frumefni og atómbyggingu
        </p>

        <div className="space-y-4 phone:space-y-3">
          {/* What an atom's three counts do, before the table that is ordered by one of them. */}
          <MenuCard
            tone="naermynd"
            eyebrow={CARDS.atomsmidja.eyebrow}
            icon="⚛️"
            data-level-card="atom"
            onClick={() => setMode('atom')}
            title={ATOMSMIDJA_TITLE}
            description={CARDS.atomsmidja.description}
            result={progress.atomCompleted ? resultLabel() : null}
          />
          <MenuCard
            tone="aefing"
            eyebrow={CARDS.pontun.eyebrow}
            icon="🧩"
            data-level-card="pontun"
            onClick={() => setMode('pontun')}
            title={PONTUN_TITLE}
            description={CARDS.pontun.description}
            result={
              progress.pontunTotal !== undefined
                ? resultLabel(progress.pontunCorrect, progress.pontunTotal)
                : null
            }
          />
          {/* How the table came to have its shape, before the levels that read it. */}
          <MenuCard
            tone="naermynd"
            eyebrow={MYNSTRID_CARD.eyebrow}
            icon="🗂️"
            data-level-card="mynstur"
            onClick={() => setMode('mynstur')}
            title={MYNSTRID_TITLE}
            description={MYNSTRID_CARD.description}
            result={progress.mynsturCompleted ? resultLabel() : null}
          />
          {LEVELS.map(({ level, mode: levelMode, icon, title, description }) => (
            <MenuCard
              key={level}
              tone={level}
              icon={icon}
              data-level-card={level}
              onClick={() => setMode(levelMode)}
              title={title}
              description={description}
              result={levelResult(level)}
            />
          ))}
          {/* The class lab of the autumn course: after the levels, which teach what it uses. */}
          <MenuCard
            tone="tilraun"
            eyebrow="Tilraun"
            icon="⚗️"
            data-level-card="frumefni"
            onClick={() => setMode('frumefni')}
            title={FRUMEFNABEKKUR_TITLE}
            subtitle={CARD.subtitle}
            description={CARD.description}
            result={
              progress.frumefniTotal !== undefined
                ? resultLabel(progress.frumefniCorrect, progress.frumefniTotal)
                : null
            }
          />
        </div>

        {/* Why this matters + curriculum */}
        <div className="mt-6 bg-amber-50 p-4 rounded-lg border border-amber-200">
          <h2 className="font-semibold text-amber-800 mb-2">Af hverju lotukerfið?</h2>
          <p className="text-sm text-amber-700">
            Lotukerfið raðar frumefnum eftir eiginleikum — þannig getum við spáð fyrir um hegðun
            óþekktra efna. Efnafræðingar notuðu lotukerfið til að spá fyrir um frumefni sem höfðu
            ekki enn verið uppgötvuð.
          </p>
        </div>
        <div className="mt-3 text-center text-xs text-warm-500">
          <strong>Námsleiðin:</strong> Einingagreining → <u>Lotukerfið</u> → Nafnakerfið → Stilla
          efnajöfnur → Mólhugtakið → Reynsluformúlur → Takmarkandi hvarfefni → Útfellingarhvörf →
          Lausnir → Einingakeðjan
        </div>
        <div className="mt-2 text-center text-xs text-warm-400">Kaflar 2 og 6 — Efnafræði 2e</div>
        <MoreGamesLink href="/efnafraedi/1-ar/games/" />

        {/* Reset */}
        {anyProgress && (
          <div className="mt-6 text-center">
            <button
              onClick={() => {
                if (confirm('Ertu viss um að þú viljir endurstilla framvinduna?')) {
                  resetProgress();
                }
              }}
              className="text-xs text-warm-400 hover:text-warm-600 underline pointer-coarse:py-3.5 pointer-coarse:-my-3.5"
            >
              Endurstilla framvindu
            </button>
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
