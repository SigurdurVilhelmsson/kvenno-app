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

import { BladScreen } from './components/BladScreen';
import { FromDescription } from './components/FromDescription';
import { JafnaMyndScreen } from './components/JafnaMyndScreen';
import { KannaScreen } from './components/KannaScreen';
import { Level } from './components/Level';
import { LEVEL1_CONFIG, LEVEL2_CONFIG, LEVEL3_CONFIG } from './components/levelConfigs';
import { REACTION_KINDS_TITLE, ReactionKindsScreen } from './components/ReactionKindsScreen';
import { Vetnisbekkur } from './components/Vetnisbekkur';
import { JAFNA_MYND_TITLE } from './data/jafna-mynd';
import { VETNISBEKKUR_TITLE } from './data/vetnisbekkur';

/** Every screen: the menu, and the sections by the names their addresses carry. */
const SCREENS = [
  'menu',
  'kanna',
  'level1',
  'mynd',
  'level2',
  'level3',
  'description',
  'kinds',
  'vetni',
  'blad',
] as const;
type AppMode = (typeof SCREENS)[number];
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
  /** Kanna has been played through. It cannot end wrong, so its card says "Lokið". */
  kannaCompleted?: boolean;
  /** "Jafna og mynd", a practice between parts 1 and 2. */
  myndCorrect?: number;
  myndTotal?: number;
  /** "Frá lýsingu til jöfnu", a practice beside the levels, not a fourth one. */
  descriptionCorrect?: number;
  descriptionTotal?: number;
  /** "Tegundir efnahvarfa", the other practice beside the levels. */
  kindsCorrect?: number;
  kindsTotal?: number;
  /** Vetnistilraunin, the bench for the class lab Framleiðsla vetnis. */
  vetniCorrect?: number;
  vetniTotal?: number;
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

const LEVELS: { level: LevelNumber; mode: AppMode; icon: string; config: typeof LEVEL1_CONFIG }[] =
  [
    { level: 1, mode: 'level1', icon: '⚖️', config: LEVEL1_CONFIG },
    { level: 2, mode: 'level2', icon: '🧮', config: LEVEL2_CONFIG },
    { level: 3, mode: 'level3', icon: '🧩', config: LEVEL3_CONFIG },
  ];

const LEGACY_PROGRESS_KEYS = ['jafnaJofnurProgress'] as const;

/** The parts to take first in EFNA2MH03, from the list Siggi approved (2026-12-31). */
const CORE = ['2. Fleiri frumefni í jöfnu', 'Frá lýsingu til jöfnu', 'Tegundir efnahvarfa'];

function App() {
  const [mode, setMode] = useScreen<AppMode>('menu', SCREENS);
  // The game was renamed from jafna-jofnur on 2026-09-24; progress saved under
  // the old key is carried over once.
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'stillaEfnajofnurProgress',
    DEFAULT_PROGRESS,
    LEGACY_PROGRESS_KEYS
  );

  // Each screen swap starts the new screen at the top of the page, as it always
  // has at every width (`anyWidth`), and focuses its heading: the button that
  // caused the swap has unmounted, and focus would otherwise fall to <body>.
  // Back on the menu, a phone reveals the first level not yet done (part 1 once
  // all are done), and focus goes to it at every width.
  const nextLevel = ([1, 2, 3] as const).find((level) => !progress[LEVEL_KEYS[level]]) ?? 1;
  useScreenTop(mode, {
    anyWidth: true,
    target: () =>
      mode === 'menu' ? document.querySelector(`[data-level-card="${nextLevel}"]`) : null,
  });

  const toMenu = () => setMode('menu');

  /** A level's result is recorded when its result screen opens; the best run is kept. */
  const recordLevel = (level: LevelNumber, correct: number, total: number) => {
    const best = progress[`level${level}Correct`];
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

  const playing = LEVELS.find((entry) => entry.mode === mode);
  if (playing) {
    return (
      <Level
        key={playing.level}
        config={playing.config}
        onBack={toMenu}
        onComplete={(correct, total) => recordLevel(playing.level, correct, total)}
      />
    );
  }

  if (mode === 'kanna') {
    return (
      <KannaScreen onBack={toMenu} onComplete={() => updateProgress({ kannaCompleted: true })} />
    );
  }

  if (mode === 'mynd') {
    return (
      <JafnaMyndScreen
        onBack={toMenu}
        onComplete={(correct, total) =>
          updateProgress({
            myndCorrect: Math.max(progress.myndCorrect ?? 0, correct),
            myndTotal: total,
          })
        }
      />
    );
  }

  if (mode === 'description') {
    return (
      <FromDescription
        onBack={toMenu}
        onComplete={(correct, total) =>
          updateProgress({
            descriptionCorrect: Math.max(progress.descriptionCorrect ?? 0, correct),
            descriptionTotal: total,
          })
        }
      />
    );
  }

  if (mode === 'kinds') {
    return (
      <ReactionKindsScreen
        onBack={toMenu}
        onComplete={(correct, total) =>
          updateProgress({
            kindsCorrect: Math.max(progress.kindsCorrect ?? 0, correct),
            kindsTotal: total,
          })
        }
      />
    );
  }

  if (mode === 'blad') return <BladScreen onBack={toMenu} />;

  if (mode === 'vetni') {
    return (
      <Vetnisbekkur
        onBack={toMenu}
        onComplete={(correct, total) =>
          updateProgress({
            vetniCorrect: Math.max(progress.vetniCorrect ?? 0, correct),
            vetniTotal: total,
          })
        }
      />
    );
  }

  const anyProgress =
    progress.level1Completed ||
    progress.level2Completed ||
    progress.level3Completed ||
    progress.kannaCompleted ||
    progress.myndTotal !== undefined ||
    progress.descriptionTotal !== undefined ||
    progress.kindsTotal !== undefined ||
    progress.vetniTotal !== undefined;

  // The menu, in the order every game's menu has (docs/game-ux-standard.md):
  // the explore step, the levels, then the practices beside them.
  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white">
      <Header variant="game" backHref="/efnafraedi/1-ar/games/" gameTitle="Stilla efnajöfnur" />
      <main className="max-w-2xl mx-auto px-4 py-8 phone:py-3">
        <p className="text-warm-600 text-center mb-8 phone:sr-only">
          Lærðu að stilla efnajöfnur. Það er undirstaða hlutfallaefnafræði.
        </p>

        <CoreParts titles={CORE}>
          <div className="space-y-4 phone:space-y-3">
            <MenuCard
              tone="kanna"
              data-level-card="kanna"
              onClick={() => setMode('kanna')}
              title="Kanna"
              subtitle="Hvað verður um atómin í efnahvarfi?"
              description="Þrjár spár um flösku á vog og um formúlu vatns. Síðan er fyrsta jafnan stillt með heilum sameindum."
              result={progress.kannaCompleted ? resultLabel() : null}
            />

            {LEVELS.map(({ level, mode: levelMode, icon, config }) => (
              <Fragment key={level}>
                <MenuCard
                  tone={level}
                  icon={icon}
                  data-level-card={level}
                  onClick={() => setMode(levelMode)}
                  title={config.title}
                  description={config.menuDescription}
                  result={levelResult(level)}
                />
                {/* Beside part 1, whose equations stand over the same drawing of molecules. */}
                {level === 1 && (
                  <MenuCard
                    tone="aefing"
                    icon="🖼️"
                    data-level-card="mynd"
                    onClick={() => setMode('mynd')}
                    title={JAFNA_MYND_TITLE}
                    description="Hvaða mynd af sameindum á við jöfnuna og hvaða jafna á við myndina?"
                    result={
                      progress.myndTotal !== undefined
                        ? resultLabel(progress.myndCorrect, progress.myndTotal)
                        : null
                    }
                  />
                )}
              </Fragment>
            ))}

            <MenuCard
              tone="aefing"
              icon="📝"
              data-level-card="description"
              onClick={() => setMode('description')}
              title="Frá lýsingu til jöfnu"
              description="Lestu lýsingu á efnahvarfi, veldu efnin og ham þeirra og stilltu jöfnuna."
              result={
                progress.descriptionTotal !== undefined
                  ? resultLabel(progress.descriptionCorrect, progress.descriptionTotal)
                  : null
              }
            />

            <MenuCard
              tone="aefing"
              icon="🔥"
              data-level-card="kinds"
              onClick={() => setMode('kinds')}
              title={REACTION_KINDS_TITLE}
              description="Samruni, niðurbrot og bruni: þekktu hvarfið, spáðu fyrir um myndefnin og stilltu jöfnuna."
              result={
                progress.kindsTotal !== undefined
                  ? resultLabel(progress.kindsCorrect, progress.kindsTotal)
                  : null
              }
            />

            <PaperCard onClick={() => setMode('blad')} />

            {/* The bench for the class lab Framleiðsla vetnis. Not a level: it is never
              marked done. */}
            <MenuCard
              tone="tilraun"
              data-level-card="vetni"
              onClick={() => setMode('vetni')}
              title={VETNISBEKKUR_TITLE}
              subtitle="Verkleg æfing 5: Framleiðsla vetnis"
              description="Æfðu þig fyrir tilraunina: magnesíum í saltsýru, vetninu safnað yfir vatni og kveikt í því með eldspýtu."
              result={
                progress.vetniTotal !== undefined
                  ? resultLabel(progress.vetniCorrect, progress.vetniTotal)
                  : null
              }
            />
          </div>
        </CoreParts>

        {/* Why this matters + curriculum */}
        <div className="mt-6 bg-amber-50 p-4 rounded-lg border border-amber-200">
          <h2 className="font-semibold text-amber-800 mb-2">Af hverju að stilla efnajöfnur?</h2>
          <p className="text-sm text-amber-700">
            Massavarðveislulögmálið segir að atóm hverfi ekki og myndist ekki heldur raðist bara
            saman á nýjan hátt. Stillt efnajafna tryggir að fjöldi atóma sé sá sami beggja megin.
          </p>
        </div>
        <div className="mt-3 text-center text-xs text-warm-500">
          <strong>Námsleiðin:</strong> Einingagreining → Lotukerfið → Nafnakerfið →{' '}
          <u>Stilla efnajöfnur</u> → Mólhugtakið → Reynsluformúlur → Takmarkandi hvarfefni →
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
