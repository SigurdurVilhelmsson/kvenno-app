import { useState } from 'react';

import { LanguageSwitcher, ErrorBoundary, Header, MoreGamesLink } from '@shared/components';
import { useGameI18n, useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { FromDescription } from './components/FromDescription';
import { Level } from './components/Level';
import { LEVEL1_CONFIG, LEVEL2_CONFIG, LEVEL3_CONFIG } from './components/levelConfigs';
import { gameTranslations } from './i18n';

type AppMode = 'menu' | 'level1' | 'level2' | 'level3' | 'description';

interface Progress {
  level1Completed: boolean;
  level2Completed: boolean;
  level3Completed: boolean;
  /** "Frá lýsingu til jöfnu", a practice beside the levels, not a fourth one. */
  descriptionCorrect?: number;
  descriptionTotal?: number;
}

const DEFAULT_PROGRESS: Progress = {
  level1Completed: false,
  level2Completed: false,
  level3Completed: false,
};

const LEVEL_KEYS: Record<1 | 2 | 3, keyof Progress> = {
  1: 'level1Completed',
  2: 'level2Completed',
  3: 'level3Completed',
};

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

  const completeLevel = (level: 1 | 2 | 3) => {
    updateProgress({ [LEVEL_KEYS[level]]: true } as Partial<Progress>);
    setMode('menu');
  };

  // Render current mode
  if (mode === 'level1') {
    return (
      <Level
        config={LEVEL1_CONFIG}
        onBack={() => setMode('menu')}
        onComplete={() => completeLevel(1)}
      />
    );
  }

  if (mode === 'level2') {
    return (
      <Level
        config={LEVEL2_CONFIG}
        onBack={() => setMode('menu')}
        onComplete={() => completeLevel(2)}
      />
    );
  }

  if (mode === 'level3') {
    return (
      <Level
        config={LEVEL3_CONFIG}
        onBack={() => setMode('menu')}
        onComplete={() => completeLevel(3)}
      />
    );
  }

  if (mode === 'description') {
    return (
      <FromDescription
        onBack={() => setMode('menu')}
        onComplete={(correct, total) => {
          updateProgress({
            descriptionCorrect: Math.max(progress.descriptionCorrect ?? 0, correct),
            descriptionTotal: total,
          });
          setMode('menu');
        }}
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
            {/* Level 1: Simple Equations */}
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
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl phone:text-lg font-bold text-warm-800">
                        {t('menu.level1.title')}
                      </h2>
                      {progress.level1Completed && (
                        <span className="text-green-500 text-lg">✓</span>
                      )}
                    </div>
                    <p className="text-warm-600 text-sm">{t('menu.level1.description')}</p>
                  </div>
                </div>
                <span className="text-warm-400 text-2xl">→</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 phone:hidden">
                <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                  {t('menu.level1.tags.simple')}
                </span>
                <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                  {t('menu.level1.tags.smallCoeffs')}
                </span>
                <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                  {t('menu.level1.tags.hints')}
                </span>
              </div>
            </button>

            {/* Level 2: Medium Equations */}
            <button
              data-level-card={2}
              onClick={() => setMode('level2')}
              className="game-card w-full bg-white rounded-2xl shadow-lg p-6 phone:p-4 text-left hover:shadow-xl transition-all transform hover:scale-[1.02]"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4 phone:gap-3">
                  <div className="w-14 h-14 phone:w-11 phone:h-11 shrink-0 rounded-xl bg-blue-100 flex items-center justify-center text-2xl phone:text-xl">
                    🔬
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl phone:text-lg font-bold text-warm-800">
                        {t('menu.level2.title')}
                      </h2>
                      {progress.level2Completed && (
                        <span className="text-green-500 text-lg">✓</span>
                      )}
                    </div>
                    <p className="text-warm-600 text-sm">{t('menu.level2.description')}</p>
                  </div>
                </div>
                <span className="text-warm-400 text-2xl">→</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 phone:hidden">
                <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                  {t('menu.level2.tags.medium')}
                </span>
                <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                  {t('menu.level2.tags.multiElement')}
                </span>
                <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                  {t('menu.level2.tags.larger')}
                </span>
              </div>
            </button>

            {/* Level 3: Hard Equations */}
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
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl phone:text-lg font-bold text-warm-800">
                        {t('menu.level3.title')}
                      </h2>
                      {progress.level3Completed && (
                        <span className="text-green-500 text-lg">✓</span>
                      )}
                    </div>
                    <p className="text-warm-600 text-sm">{t('menu.level3.description')}</p>
                  </div>
                </div>
                <span className="text-warm-400 text-2xl">→</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 phone:hidden">
                <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-medium">
                  {t('menu.level3.tags.combustion')}
                </span>
                <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-medium">
                  {t('menu.level3.tags.displacement')}
                </span>
                <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-medium">
                  {t('menu.level3.tags.complex')}
                </span>
              </div>
            </button>

            {/* Not a fourth level (2026-08-29): the book's word problems
                (ch04/m68709), kept apart so the levels stay three. */}
            <button
              data-level-card="description"
              onClick={() => setMode('description')}
              className="game-card w-full bg-white rounded-2xl border-2 border-dashed border-sky-300 p-6 phone:p-4 text-left hover:border-sky-500 transition-all"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4 phone:gap-3">
                  <div className="w-14 h-14 phone:w-11 phone:h-11 shrink-0 rounded-xl bg-sky-100 flex items-center justify-center text-2xl phone:text-xl">
                    📝
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="bg-sky-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                        Æfing
                      </span>
                      <h2 className="text-xl phone:text-lg font-bold text-warm-800">
                        Frá lýsingu til jöfnu
                      </h2>
                    </div>
                    <p className="text-warm-600 text-sm">
                      Lestu lýsingu á efnahvarfi, veldu efnin og ham þeirra og stilltu jöfnuna.
                    </p>
                    {progress.descriptionTotal !== undefined && (
                      <p className="text-green-700 text-sm font-bold mt-1">
                        ✓ {progress.descriptionCorrect} af {progress.descriptionTotal} rétt
                      </p>
                    )}
                  </div>
                </div>
                <span className="text-warm-400 text-2xl">→</span>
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
            <h3 className="font-semibold text-amber-800 mb-2">Af hverju að stilla efnajöfnur?</h3>
            <p className="text-sm text-amber-700">
              Massavarðveislulögmálið segir að atóm hverfa ekki og myndast ekki — þau raðast bara
              saman á nýjan hátt. Stillt efnajafna tryggir að fjöldi atóma er sá sami beggja megin.
            </p>
          </div>
          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> Einingagreining → Lotukerfið → Nafnakerfið → Mólmassi →
            Reynsluformúlur → <u>Stilla efnajöfnur</u> → Útfellingarhvörf → Takmarkandi → Lausnir →
            Einingakeðjan
          </div>
          <div className="mt-2 text-center text-xs text-warm-400">Kafli 4 — Efnafræði 2e</div>
          <MoreGamesLink href="/efnafraedi/1-ar/games/" />

          {/* Reset */}
          {(progress.level1Completed || progress.level2Completed || progress.level3Completed) && (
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
