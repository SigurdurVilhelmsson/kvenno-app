import { useState } from 'react';

import {
  LanguageSwitcher,
  ErrorBoundary,
  Header,
  MenuCard,
  MoreGamesLink,
  resultLabel,
} from '@shared/components';
import { useGameI18n, useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { FromDescription } from './components/FromDescription';
import { KannaScreen } from './components/KannaScreen';
import { Level } from './components/Level';
import { LEVEL1_CONFIG, LEVEL2_CONFIG, LEVEL3_CONFIG } from './components/levelConfigs';
import { REACTION_KINDS_TITLE, ReactionKindsScreen } from './components/ReactionKindsScreen';
import { gameTranslations } from './i18n';

type AppMode = 'menu' | 'kanna' | 'level1' | 'level2' | 'level3' | 'description' | 'kinds';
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
  /** "Frá lýsingu til jöfnu", a practice beside the levels, not a fourth one. */
  descriptionCorrect?: number;
  descriptionTotal?: number;
  /** "Tegundir efnahvarfa", the other practice beside the levels. */
  kindsCorrect?: number;
  kindsTotal?: number;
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
    { level: 2, mode: 'level2', icon: '🔬', config: LEVEL2_CONFIG },
    { level: 3, mode: 'level3', icon: '🧪', config: LEVEL3_CONFIG },
  ];

const LEGACY_PROGRESS_KEYS = ['jafnaJofnurProgress'] as const;

function App() {
  const [mode, setMode] = useState<AppMode>('menu');
  // The game was renamed from jafna-jofnur on 2026-09-24; progress saved under
  // the old key is carried over once.
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'stillaEfnajofnurProgress',
    DEFAULT_PROGRESS,
    LEGACY_PROGRESS_KEYS
  );

  const { t, language, setLanguage } = useGameI18n({ gameTranslations });

  // Each screen swap starts the new screen at the top of the page, as it always
  // has at every width (`anyWidth`), and focuses its heading: the button that
  // caused the swap has unmounted, and focus would otherwise fall to <body>.
  // Back on the menu, a phone reveals the first level not yet done (Stig 1 once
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

  const anyProgress =
    progress.level1Completed ||
    progress.level2Completed ||
    progress.level3Completed ||
    progress.kannaCompleted ||
    progress.descriptionTotal !== undefined ||
    progress.kindsTotal !== undefined;

  // The menu, in the order every game's menu has (docs/game-ux-standard.md):
  // the explore step, the levels, then the practices beside them.
  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white">
      <Header
        variant="game"
        backHref="/efnafraedi/1-ar/games/"
        gameTitle={t('game.title')}
        authSlot={
          <LanguageSwitcher language={language} onLanguageChange={setLanguage} variant="compact" />
        }
      />
      <main className="max-w-2xl mx-auto px-4 py-8 phone:py-3">
        <p className="text-warm-600 text-center mb-8 phone:sr-only">{t('game.subtitle')}</p>

        <div className="space-y-4 phone:space-y-3">
          <MenuCard
            tone="naermynd"
            icon="🔎"
            data-level-card="kanna"
            onClick={() => setMode('kanna')}
            title="Kanna"
            subtitle="Hvað verður um atómin í efnahvarfi?"
            description="Þrjár spár um flösku á vog og um formúlu vatns, og fyrsta jafnan stillt með heilum einingum."
            result={progress.kannaCompleted ? resultLabel() : null}
          />

          {LEVELS.map(({ level, mode: levelMode, icon }) => (
            <MenuCard
              key={level}
              tone={level}
              icon={icon}
              data-level-card={level}
              onClick={() => setMode(levelMode)}
              title={t(`menu.level${level}.title`)}
              description={t(`menu.level${level}.description`)}
              result={levelResult(level)}
            />
          ))}

          <MenuCard
            tone="aefing"
            eyebrow="Æfing"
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
            eyebrow="Æfing"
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
        </div>

        {/* Why this matters + curriculum */}
        <div className="mt-6 bg-amber-50 p-4 rounded-lg border border-amber-200">
          <h2 className="font-semibold text-amber-800 mb-2">Af hverju að stilla efnajöfnur?</h2>
          <p className="text-sm text-amber-700">
            Massavarðveislulögmálið segir að atóm hverfa ekki og myndast ekki — þau raðast bara
            saman á nýjan hátt. Stillt efnajafna tryggir að fjöldi atóma er sá sami beggja megin.
          </p>
        </div>
        <div className="mt-3 text-center text-xs text-warm-500">
          <strong>Námsleiðin:</strong> Einingagreining → Lotukerfið → Nafnakerfið →{' '}
          <u>Stilla efnajöfnur</u> → Mólhugtakið → Reynsluformúlur → Takmarkandi hvarfefni →
          Útfellingarhvörf → Lausnir → Einingakeðjan
        </div>
        <div className="mt-2 text-center text-xs text-warm-400">Kafli 4 — Efnafræði 2e</div>
        <MoreGamesLink href="/efnafraedi/1-ar/games/" />

        {/* Reset */}
        {anyProgress && (
          <div className="mt-6 text-center">
            <button
              onClick={() => {
                if (confirm(t('menu.resetConfirm'))) {
                  resetProgress();
                }
              }}
              className="text-xs text-warm-400 hover:text-warm-600 underline pointer-coarse:py-3.5 pointer-coarse:-my-3.5"
            >
              {t('menu.resetProgress')}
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
