import { useState, useCallback } from 'react';

import {
  ErrorBoundary,
  Header,
  LanguageSwitcher,
  MenuCard,
  MoreGamesLink,
  resultLabel,
} from '@shared/components';
import { useGameI18n, useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

// Import Level components
import { Accuracy } from './components/Accuracy';
import { Level0SigFigs } from './components/Level0SigFigs';
import { Level1Conceptual } from './components/Level1Conceptual';
import { Level2 } from './components/Level2';
import { Level3 } from './components/Level3';
import { MAELIBEKKUR_TITLE, Maelibekkur } from './components/Maelibekkur';
import { Temperature } from './components/Temperature';
import { gameTranslations } from './i18n';

interface Progress {
  completed: number[];
  /** The latest run of the Hitastig practice, kept apart from the levels. */
  temperatureCorrect?: number;
  temperatureTotal?: number;
  accuracyCorrect?: number;
  accuracyTotal?: number;
  /** The latest run of Mælibekkurinn, the bench for the density lab. */
  maelibekkurCorrect?: number;
  maelibekkurTotal?: number;
}

/**
 * Main application component for Dimensional Analysis Game
 */
function App() {
  const { t, language, setLanguage } = useGameI18n({ gameTranslations });
  const [screen, setScreen] = useState<
    'menu' | 'level0' | 'level1' | 'level2' | 'level3' | 'temperature' | 'accuracy' | 'maelibekkur'
  >('menu');
  const { progress, updateProgress } = useGameProgress<Progress>('dimensional-analysis-progress', {
    completed: [],
  });
  const completedLevels = progress.completed;
  const levelWord = t('mainMenu.level', 'Stig');
  // On one line: `level1-wording.test.tsx` reads this call out of the source.
  const level1Text = t('levels.level1.description', 'Sjónrænn lærdómur – engir útreikningar');

  const markCompleted = useCallback(
    (level: number) => {
      if (completedLevels.includes(level)) return;
      updateProgress({ completed: [...completedLevels, level] });
    },
    [completedLevels, updateProgress]
  );

  // Each screen swap starts the new screen at its top on a phone with its
  // heading focused (the button that caused the swap has unmounted, and focus
  // would otherwise fall to <body>). Back on the menu, the first level not yet
  // done is revealed and focused instead. A section starts at its top on a laptop
  // too: the last cards are below the fold there, and a section opened from them
  // kept the menu's scroll, with its title under the header.
  const nextLevel = [0, 1, 2, 3].find((level) => !completedLevels.includes(level));
  useScreenTop(screen, {
    anyWidth: screen !== 'menu',
    target: () =>
      screen === 'menu' && nextLevel !== undefined
        ? document.querySelector(`[data-level-card="${nextLevel}"]`)
        : null,
  });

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
      <div className="min-h-screen">
        {/* Accessibility Skip Link */}
        <a href="#main-content" className="skip-link">
          {t('accessibility.skipToContent', 'Fara beint í efni')}
        </a>

        {/* Main Content */}
        <main id="main-content" className="container mx-auto px-4 py-4 sm:py-8">
          {/* On the menu only: a section screen opens with its SectionBar. */}
          {screen === 'menu' && (
            <p className="text-lg text-warm-600 text-center mb-4 sm:mb-8 phone:sr-only">
              {t('game.subtitle')}
            </p>
          )}

          {/* The menu, in the order every game's menu has (docs/game-ux-standard.md):
              the levels, the practices beside them, then the experiment. */}
          {screen === 'menu' && (
            <div className="max-w-2xl mx-auto">
              <div className="space-y-4 phone:space-y-3">
                {/* Stig 0 — significant figures. Siggi's ruling 2026-09-19: this
                    lives inside Einingagreining, not in its own game. It comes
                    first because Stig 3 already marks students on it. */}
                <MenuCard
                  tone={1}
                  icon="🔢"
                  data-level-card={0}
                  onClick={() => setScreen('level0')}
                  title={`${levelWord} 0: Markverðir stafir`}
                  description="Hversu nákvæm er mælingin — og hvernig skrifarðu það niður"
                  result={completedLevels.includes(0) ? resultLabel() : null}
                />
                <MenuCard
                  tone={2}
                  icon="💡"
                  data-level-card={1}
                  onClick={() => setScreen('level1')}
                  title={`${levelWord} 1: ${t('levels.level1.name', 'Hugtök')}`}
                  description={level1Text}
                  result={completedLevels.includes(1) ? resultLabel() : null}
                />
                <MenuCard
                  tone={3}
                  icon="🔗"
                  data-level-card={2}
                  onClick={() => setScreen('level2')}
                  title={`${levelWord} 2: ${t('levels.level2.name', 'Beiting')}`}
                  description={t('levels.level2.description', 'Byggja umbreytingarkeðjur')}
                  result={completedLevels.includes(2) ? resultLabel() : null}
                />
                <MenuCard
                  tone={4}
                  icon="🧮"
                  data-level-card={3}
                  onClick={() => setScreen('level3')}
                  title={`${levelWord} 3: ${t('levels.level3.name', 'Útreikningar')}`}
                  description={t('levels.level3.description', 'Fullir útreikningar með formúlum')}
                  result={completedLevels.includes(3) ? resultLabel() : null}
                />

                {/* Practice beside the levels, not a level (year-1 plan item 14):
                    temperature is the one conversion that is not a factor. */}
                <MenuCard
                  tone="aefing"
                  eyebrow="Æfing"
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
                <MenuCard
                  tone="aefing"
                  eyebrow="Æfing"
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

                {/* The bench for the class lab Tilraun 1 — Eðlismassi (spring course). */}
                <MenuCard
                  tone="tilraun"
                  eyebrow="Tilraun"
                  icon="🧪"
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

              {/* Why this matters + curriculum position */}
              <div className="mt-6 bg-amber-50 p-4 rounded-lg border border-amber-200">
                <h2 className="font-semibold text-amber-800 mb-2">Af hverju einingagreining?</h2>
                <p className="text-sm text-amber-700">
                  Árið 1999 tapaðist Mars Climate Orbiter geimfarið vegna einingavillu — eitt teymi
                  notaði pund-kraft, annað Newton. Einingagreining kemur í veg fyrir slíkar villur í
                  lyfjafræði, verkfræði og öllum vísindum.
                </p>
              </div>

              <div className="mt-3 text-center text-xs text-warm-500">
                <strong>Námsleiðin:</strong> <u>Einingagreining</u> → Lotukerfið → Nafnakerfið →
                Stilla efnajöfnur → Mólhugtakið → Reynsluformúlur → Takmarkandi hvarfefni →
                Útfellingarhvörf → Lausnir → Einingakeðjan
              </div>
              <div className="mt-2 text-center text-xs text-warm-400">Kafli 1 — Efnafræði 2e</div>
              <MoreGamesLink href="/efnafraedi/1-ar/games/" />
            </div>
          )}

          {/* Level Screens */}
          {screen === 'level0' && (
            <Level0SigFigs
              onComplete={(levelProgress) => {
                if (levelProgress.mastered) markCompleted(0);
                setScreen('menu');
              }}
              onBack={() => setScreen('menu')}
            />
          )}

          {screen === 'level1' && (
            <Level1Conceptual
              onComplete={(levelProgress) => {
                if (levelProgress.mastered) markCompleted(1);
                setScreen('menu');
              }}
              onBack={() => setScreen('menu')}
              initialProgress={undefined}
            />
          )}

          {screen === 'level2' && (
            <Level2
              onComplete={(levelProgress) => {
                if (levelProgress.mastered) markCompleted(2);
                setScreen('menu');
              }}
              onBack={() => setScreen('menu')}
              initialProgress={undefined}
            />
          )}

          {screen === 'level3' && (
            <Level3
              onComplete={(levelProgress) => {
                if (levelProgress.mastered) markCompleted(3);
                setScreen('menu');
              }}
              onBack={() => setScreen('menu')}
              initialProgress={undefined}
            />
          )}
          {screen === 'temperature' && (
            <Temperature
              onComplete={(correct, total) =>
                updateProgress({ temperatureCorrect: correct, temperatureTotal: total })
              }
              onBack={() => setScreen('menu')}
            />
          )}
          {screen === 'accuracy' && (
            <Accuracy
              onComplete={(correct, total) =>
                updateProgress({ accuracyCorrect: correct, accuracyTotal: total })
              }
              onBack={() => setScreen('menu')}
            />
          )}
          {screen === 'maelibekkur' && (
            <Maelibekkur
              onComplete={(correct, total) =>
                updateProgress({ maelibekkurCorrect: correct, maelibekkurTotal: total })
              }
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
