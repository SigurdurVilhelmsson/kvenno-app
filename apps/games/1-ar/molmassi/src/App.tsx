import { useState } from 'react';

import {
  ErrorBoundary,
  Header,
  LanguageSwitcher,
  MenuCard,
  MoreGamesLink,
  resultLabel as countLabel,
} from '@shared/components';
import { useGameI18n, useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { KANNA_TITLE, KannaScreen } from './components/KannaScreen';
import { Level1 } from './components/Level1';
import { Level2 } from './components/Level2';
import { Level3 } from './components/Level3';
import { gameTranslations } from './i18n';

type AppMode = 'menu' | 'kanna' | 'level1' | 'level2' | 'level3';

/**
 * What the game remembers: which levels are done, and the best count of right
 * answers in each. There is no score — Stig 2 paid 10 points an answer and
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
  /** Kanna, the opening before Stig 1. Nothing in it is counted, so it is only done or not. */
  kannaCompleted?: boolean;
}

const DEFAULT_PROGRESS: Progress = {
  level1Completed: false,
  level2Completed: false,
  level3Completed: false,
};

const LEVEL_KEYS: Record<1 | 2 | 3, 'level1Completed' | 'level2Completed' | 'level3Completed'> = {
  1: 'level1Completed',
  2: 'level2Completed',
  3: 'level3Completed',
};

function App() {
  const [mode, setMode] = useState<AppMode>('menu');
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'molhugtakidProgress',
    DEFAULT_PROGRESS
  );

  const { t, language, setLanguage } = useGameI18n({ gameTranslations });

  // Each screen swap starts the new screen at its top on a phone, with its
  // heading focused (the button that caused the swap has unmounted, and focus
  // would otherwise fall to <body>). A level that opens straight on a typed
  // question keeps the answer field it autofocused (Stig 2 on a replay) —
  // that field is the screen's start. Back on the menu, the first level not
  // yet done is revealed and focused instead, or Stig 1 once all are done.
  // Kanna comes before Stig 1 for a student who has done neither; one who
  // finished Stig 1 before Kanna existed is not sent back to it.
  const nextLevel = ([1, 2, 3] as const).find((level) => !progress[LEVEL_KEYS[level]]) ?? 1;
  const nextCard = !progress.kannaCompleted && !progress.level1Completed ? 'kanna' : nextLevel;
  useScreenTop(mode, {
    // A section starts at its top on a laptop too: the menu is taller than a
    // laptop screen, and Stig 2 opened from the bottom of it began with its
    // heading above the screen.
    anyWidth: mode !== 'menu',
    target: () =>
      mode === 'menu' ? document.querySelector(`[data-level-card="${nextCard}"]`) : null,
    focus: {
      get current() {
        return document.querySelector<HTMLElement>('input[data-item-start]');
      },
    },
  });

  const recordLevel = (level: 1 | 2 | 3, correct: number, total: number) => {
    const key = `level${level}` as const;
    updateProgress({
      [`${key}Completed`]: true,
      [`${key}Correct`]: Math.max(progress[`${key}Correct`] ?? 0, correct),
      [`${key}Total`]: total,
    } as Partial<Progress>);
  };

  const completeLevel = (level: 1 | 2 | 3, correct: number, total: number) => {
    recordLevel(level, correct, total);
    setMode('menu');
  };

  /** "6 af 8 rétt", or "Lokið" for a level finished before counts were kept. */
  const resultLabel = (level: 1 | 2 | 3): string => {
    const correct = progress[`level${level}Correct`];
    const total = progress[`level${level}Total`];
    return correct === undefined || total === undefined ? 'Lokið' : `${correct} af ${total} rétt`;
  };

  // Render current mode
  if (mode === 'kanna') {
    return (
      <KannaScreen
        onBack={() => setMode('menu')}
        onComplete={() => updateProgress({ kannaCompleted: true })}
      />
    );
  }

  if (mode === 'level1') {
    return (
      <Level1
        onBack={() => setMode('menu')}
        onComplete={(correct, total) => completeLevel(1, correct, total)}
      />
    );
  }

  if (mode === 'level2') {
    return (
      <Level2
        onBack={() => setMode('menu')}
        onComplete={(correct, total) => completeLevel(2, correct, total)}
        initialProgress={progress.level2Completed}
      />
    );
  }

  if (mode === 'level3') {
    // Stig 3 reports completion from its summary's `Ljúka stigi`, as Stig 1
    // does, so recording it leaves for the menu (decision 42 (c)).
    return (
      <Level3
        onBack={() => setMode('menu')}
        onComplete={(correct, total) => completeLevel(3, correct, total)}
      />
    );
  }

  // Main Menu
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
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="max-w-lg w-full">
          {/* Title */}
          <div className="text-center mb-8 phone:mb-4">
            <p className="text-warm-600">{t('game.subtitle')}</p>
          </div>

          {/* Level Cards. On a phone the tiles are tighter, the icons smaller
              and the tag chips, which restate each description, are hidden, so
              all three levels show on first load. */}
          <div className="space-y-4 phone:space-y-3">
            {/* Kanna: counting by weighing and the mole, before Stig 1 asks for a molar mass. */}
            <MenuCard
              tone="naermynd"
              icon="🔎"
              data-level-card="kanna"
              onClick={() => setMode('kanna')}
              title={KANNA_TITLE}
              subtitle="Að telja með vog: frá skrúfum til atóma"
              description="Fjórar spár um skrúfur, rær og atóm, og vog sem telur mól, áður en mólmassinn kemur til sögunnar."
              result={progress.kannaCompleted ? countLabel() : null}
            />

            {/* Level 1: Molar Mass */}
            <button
              data-level-card={1}
              onClick={() => setMode('level1')}
              className="game-card w-full bg-white rounded-2xl shadow-lg p-6 phone:p-4 text-left hover:shadow-xl transition-all transform hover:scale-[1.02]"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4 phone:gap-3">
                  <div className="w-14 h-14 phone:w-11 phone:h-11 shrink-0 rounded-xl bg-green-100 flex items-center justify-center text-2xl phone:text-xl">
                    ⚖️
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <h2 className="text-xl phone:text-lg font-bold text-warm-800">
                        {t('menu.level1.title')}
                      </h2>
                      {progress.level1Completed && (
                        <span className="bg-green-700 text-white text-xs px-2 py-1 rounded-full whitespace-nowrap">
                          ✓ {resultLabel(1)}
                        </span>
                      )}
                    </div>
                    <p className="text-warm-600 text-sm">{t('menu.level1.description')}</p>
                  </div>
                </div>
                <span className="text-warm-400 text-2xl">→</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 phone:hidden">
                <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                  {t('menu.level1.tags.calculate')}
                </span>
                <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                  {t('menu.level1.tags.periodicTable')}
                </span>
                <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                  {t('menu.level1.tags.formula')}
                </span>
              </div>
            </button>

            {/* Level 2: Mole Conversions */}
            <button
              data-level-card={2}
              onClick={() => setMode('level2')}
              className="game-card w-full bg-white rounded-2xl shadow-lg p-6 phone:p-4 text-left hover:shadow-xl transition-all transform hover:scale-[1.02]"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4 phone:gap-3">
                  <div className="w-14 h-14 phone:w-11 phone:h-11 shrink-0 rounded-xl bg-blue-100 flex items-center justify-center text-2xl phone:text-xl">
                    🔄
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <h2 className="text-xl phone:text-lg font-bold text-warm-800">
                        {t('menu.level2.title')}
                      </h2>
                      {progress.level2Completed && (
                        <span className="bg-green-700 text-white text-xs px-2 py-1 rounded-full whitespace-nowrap">
                          ✓ {resultLabel(2)}
                        </span>
                      )}
                    </div>
                    <p className="text-warm-600 text-sm">{t('menu.level2.description')}</p>
                  </div>
                </div>
                <span className="text-warm-400 text-2xl">→</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 phone:hidden">
                <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                  {t('menu.level2.tags.massToMoles')}
                </span>
                <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                  {t('menu.level2.tags.molesToMass')}
                </span>
                <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                  {t('menu.level2.tags.molesToParticles')}
                </span>
              </div>
            </button>

            {/* Level 3: Combined Practice */}
            <button
              data-level-card={3}
              onClick={() => setMode('level3')}
              className="game-card w-full bg-white rounded-2xl shadow-lg p-6 phone:p-4 text-left hover:shadow-xl transition-all transform hover:scale-[1.02]"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4 phone:gap-3">
                  <div className="w-14 h-14 phone:w-11 phone:h-11 shrink-0 rounded-xl bg-purple-100 flex items-center justify-center text-2xl phone:text-xl">
                    🧪
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <h2 className="text-xl phone:text-lg font-bold text-warm-800">
                        {t('menu.level3.title')}
                      </h2>
                      {progress.level3Completed && (
                        <span className="bg-green-700 text-white text-xs px-2 py-1 rounded-full whitespace-nowrap">
                          ✓ {resultLabel(3)}
                        </span>
                      )}
                    </div>
                    <p className="text-warm-600 text-sm">{t('menu.level3.description')}</p>
                  </div>
                </div>
                <span className="text-warm-400 text-2xl">→</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 phone:hidden">
                <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-medium">
                  {t('menu.level3.tags.multiStep')}
                </span>
                <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-medium">
                  {t('menu.level3.tags.combined')}
                </span>
                <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-medium">
                  {t('menu.level3.tags.mastery')}
                </span>
              </div>
            </button>
          </div>

          {/* Learning Path */}
          <div className="mt-8 bg-white rounded-2xl shadow-lg p-6">
            <h3 className="font-bold text-warm-800 mb-3">{t('menu.learningPath.title')}</h3>
            <div className="space-y-3 text-sm text-warm-600">
              {([1, 2, 3] as const).map((step) => {
                const completed = progress[LEVEL_KEYS[step]];
                return (
                  <div key={step} className="flex items-start gap-3">
                    <div
                      className={`w-6 h-6 shrink-0 rounded-full flex items-center justify-center text-xs font-bold ${
                        completed ? 'bg-green-500 text-white' : 'bg-warm-200 text-warm-600'
                      }`}
                    >
                      {step}
                    </div>
                    <div>
                      <span className="font-medium text-warm-800">
                        {t(`menu.learningPath.step${step}.title`)}
                      </span>{' '}
                      - {t(`menu.learningPath.step${step}.description`)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Why this matters + curriculum */}
          <div className="mt-6 bg-amber-50 p-4 rounded-lg border border-amber-200">
            <h3 className="font-semibold text-amber-800 mb-2">Af hverju mólmassi?</h3>
            <p className="text-sm text-amber-700">
              Lyfjafræðingar reikna skammta lyfja í mólum. Matvælafræðingar nota mólmassa til að
              skilja efnainnihald. Án mólmassans gætum við ekki umbreytt milli gramma og mólfjölda —
              undirstaða allrar hlutfallaefnafræði.
            </p>
          </div>
          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> Einingagreining → Lotukerfið → Nafnakerfið → Stilla
            efnajöfnur → <u>Mólhugtakið</u> → Reynsluformúlur → Takmarkandi hvarfefni →
            Útfellingarhvörf → Lausnir → Einingakeðjan
          </div>
          <div className="mt-2 text-center text-xs text-warm-400">Kafli 3 — Efnafræði 2e</div>
          <MoreGamesLink href="/efnafraedi/1-ar/games/" />

          {/* Reset */}
          {(progress.kannaCompleted ||
            progress.level1Completed ||
            progress.level2Completed ||
            progress.level3Completed) && (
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
        </div>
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
