import { useState } from 'react';

import {
  ErrorBoundary,
  Header,
  LanguageSwitcher,
  MenuCard,
  MoreGamesLink,
  resultLabel,
} from '@shared/components';
import { useGameI18n } from '@shared/hooks/useGameI18n';
import { useGameProgress } from '@shared/hooks/useGameProgress';
import { useScreenTop } from '@shared/utils';

import { Level1 } from './components/Level1';
import { Level2 } from './components/Level2';
import { Level3 } from './components/Level3';
import { NameToFormula } from './components/NameToFormula';
import { gameTranslations } from './i18n';

type Screen = 'menu' | 'level1' | 'level2' | 'level3' | 'formula';
type Level = 1 | 2 | 3;

/**
 * What the game remembers: which levels are done, and the best count of right
 * answers in each. There is no score, and a hint never changes a count.
 *
 * Progress saved before counts were kept carries `levelNScore` in points and
 * no `levelNCorrect`; those levels show as `Lokið`, rather than reading old
 * points as a number of right answers.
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
  /** "Frá nafni til formúlu", a practice beside the levels, not a fourth one. */
  formulaCorrect?: number;
  formulaTotal?: number;
}

const DEFAULT_PROGRESS: Progress = {
  level1Completed: false,
  level2Completed: false,
  level3Completed: false,
};

const LEVELS: { level: Level; screen: Screen; icon: string }[] = [
  { level: 1, screen: 'level1', icon: '📖' },
  { level: 2, screen: 'level2', icon: '✏️' },
  { level: 3, screen: 'level3', icon: '🧩' },
];

function App() {
  const [screen, setScreen] = useState<Screen>('menu');
  const { t, language, setLanguage } = useGameI18n({ gameTranslations });
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'nafnakerfidProgress',
    DEFAULT_PROGRESS
  );

  // Each screen replaces the whole page. A section opens at the top at every
  // width, and focus moves to its heading (the card that opened it has
  // unmounted, and focus would otherwise fall to <body>). Back on the menu,
  // the first level not yet done is focused, and on a phone revealed; with all
  // three done it is the first level.
  const nextLevel = ([1, 2, 3] as const).find((level) => !progress[`level${level}Completed`]) ?? 1;
  useScreenTop(screen, {
    anyWidth: true,
    target: () =>
      screen === 'menu' ? document.querySelector(`[data-level-card="level${nextLevel}"]`) : null,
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

  const recordFormula = (correct: number, total: number) => {
    const best = progress.formulaTotal === total ? progress.formulaCorrect : 0;
    updateProgress({ formulaCorrect: Math.max(best ?? 0, correct), formulaTotal: total });
  };

  /** "N af M rétt" once a level has a counted run; "Lokið" for one finished before counts were kept. */
  const levelResult = (level: Level): string | null =>
    progress[`level${level}Completed`]
      ? resultLabel(progress[`level${level}Correct`], progress[`level${level}Total`])
      : null;

  if (screen === 'level1') {
    return <Level1 t={t} onComplete={recordLevel(1)} onBack={toMenu} />;
  }

  if (screen === 'level2') {
    return <Level2 t={t} onComplete={recordLevel(2)} onBack={toMenu} />;
  }

  if (screen === 'level3') {
    return <Level3 t={t} onComplete={recordLevel(3)} onBack={toMenu} />;
  }

  if (screen === 'formula') {
    return <NameToFormula onComplete={recordFormula} onBack={toMenu} />;
  }

  const anyProgress =
    progress.level1Completed ||
    progress.level2Completed ||
    progress.level3Completed ||
    progress.formulaTotal !== undefined;

  // The menu, in the order every game's menu has (docs/game-ux-standard.md).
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
        {/* The tagline restates the game's title: a phone leaves it to screen
            readers, so the cards start at the top of the first screen. */}
        <p className="text-warm-600 text-center mb-8 phone:sr-only">{t('game.subtitle')}</p>

        <div className="space-y-4 phone:space-y-3">
          {LEVELS.map(({ level, screen: levelScreen, icon }) => (
            <MenuCard
              key={level}
              tone={level}
              icon={icon}
              data-level-card={`level${level}`}
              onClick={() => setScreen(levelScreen)}
              title={`${t(`levels.level${level}.name`)}: ${t(`levels.level${level}.title`)}`}
              description={t(`levels.level${level}.description`)}
              result={levelResult(level)}
            />
          ))}

          {/* Not a fourth level (2026-08-29): Stig 3 the other way round, kept
              apart so the levels stay three. */}
          <MenuCard
            tone="aefing"
            eyebrow="Æfing"
            icon="⚖️"
            data-level-card="formula"
            onClick={() => setScreen('formula')}
            title="Frá nafni til formúlu"
            description="Lestu jónirnar úr nafninu og finndu hve margar af hvorri gera efnið óhlaðið."
            result={
              progress.formulaTotal === undefined
                ? null
                : resultLabel(progress.formulaCorrect, progress.formulaTotal)
            }
          />
        </div>

        {/* Why this matters + curriculum */}
        <div className="mt-6 bg-amber-50 p-4 rounded-lg border border-amber-200">
          <h2 className="font-semibold text-amber-800 mb-2">Af hverju nafnakerfið?</h2>
          <p className="text-sm text-amber-700">
            IUPAC nafnakerfið gerir vísindamönnum um allan heim kleift að eiga samskipti um efni án
            misskilnings. Sama kerfi, sama efni — á hvaða tungumáli sem er.
          </p>
        </div>
        <div className="mt-3 text-center text-xs text-warm-500">
          <strong>Námsleiðin:</strong> Einingagreining → Lotukerfið → <u>Nafnakerfið</u> → Stilla
          efnajöfnur → Mólhugtakið → Reynsluformúlur → Takmarkandi hvarfefni → Útfellingarhvörf →
          Lausnir → Einingakeðjan
        </div>
        <div className="mt-2 text-center text-xs text-warm-400">Kafli 2 — Efnafræði 2e</div>
        <MoreGamesLink href="/efnafraedi/1-ar/games/" />

        {/* Reset */}
        {anyProgress && (
          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={resetProgress}
              className="text-xs text-warm-400 hover:text-warm-600 underline pointer-coarse:py-3.5 pointer-coarse:-my-3.5"
            >
              {t('menu.reset')}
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
