import { useState } from 'react';

import { Header, ErrorBoundary, MoreGamesLink } from '@shared/components';
import { useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { GildiScreen } from './components/GildiScreen';
import { Level1 } from './components/Level1';
import { Level2 } from './components/Level2';
import { Level3 } from './components/Level3';
import { resultLabel, screenAfterLevel, type Progress } from './utils/progress';

type ActiveLevel = 'menu' | 'level1' | 'level2' | 'level3' | 'gildi' | 'complete';

const DEFAULT_PROGRESS: Progress = {
  level1Completed: false,
  level2Completed: false,
  level3Completed: false,
};

function App() {
  const [activeLevel, setActiveLevel] = useState<ActiveLevel>('menu');
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'rafeindabygging-progress',
    DEFAULT_PROGRESS
  );

  // The browser keeps the scroll offset when React swaps screens, so a student
  // who finishes a level at the foot of a phone screen would land halfway down
  // the menu. Every screen starts at the top of the page, as it always has at
  // every width (`anyWidth`), and its heading takes focus: the button that
  // caused the swap has unmounted, and focus would otherwise fall to <body>.
  // Back on the menu, a phone reveals the first level not yet done, and focus
  // goes to that card at every width.
  const nextLevel = !progress.level1Completed
    ? 'level1'
    : !progress.level2Completed
      ? 'level2'
      : !progress.level3Completed
        ? 'level3'
        : null;
  useScreenTop(activeLevel, {
    anyWidth: true,
    target: () =>
      activeLevel === 'menu' && nextLevel
        ? document.querySelector(`[data-level-card="${nextLevel}"]`)
        : null,
  });

  // A level reports how many it got right out of how many; the best count is kept.
  const applyLevelResult = (level: 1 | 2 | 3, correct: number, total: number) => {
    const key = `level${level}` as const;
    const next: Progress = {
      ...progress,
      [`${key}Completed`]: true,
      [`${key}Correct`]: Math.max(progress[`${key}Correct`] ?? 0, correct),
      [`${key}Total`]: total,
    };
    updateProgress(next);
    setActiveLevel(screenAfterLevel(level, progress, next));
  };

  const handleLevel1Complete = (correct: number, total: number) =>
    applyLevelResult(1, correct, total);
  const handleLevel2Complete = (correct: number, total: number) =>
    applyLevelResult(2, correct, total);
  const handleLevel3Complete = (correct: number, total: number) =>
    applyLevelResult(3, correct, total);

  if (activeLevel === 'gildi') {
    return <GildiScreen onBack={() => setActiveLevel('menu')} />;
  }

  if (activeLevel === 'level1') {
    return <Level1 onComplete={handleLevel1Complete} onBack={() => setActiveLevel('menu')} />;
  }

  if (activeLevel === 'level2') {
    return <Level2 onComplete={handleLevel2Complete} onBack={() => setActiveLevel('menu')} />;
  }

  if (activeLevel === 'level3') {
    return <Level3 onComplete={handleLevel3Complete} onBack={() => setActiveLevel('menu')} />;
  }

  // Complete screen
  if (activeLevel === 'complete') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:p-3">
        <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-2xl p-4 sm:p-6 md:p-8 phone:p-3">
          <h1 className="text-3xl md:text-4xl font-bold text-center mb-6 text-teal-600 phone:text-2xl phone:mb-3">
            Til hamingju!
          </h1>

          <div className="text-center mb-8 phone:mb-4">
            <div className="text-6xl mb-4 phone:text-4xl phone:mb-2">🏆</div>
            <div className="text-2xl font-bold text-warm-800 mb-2 phone:text-xl phone:mb-0">
              Þú hefur lokið öllum stigum!
            </div>
          </div>

          <div className="space-y-4 mb-8 phone:space-y-2 phone:mb-4">
            <div className="bg-blue-50 p-4 phone:px-3 phone:py-2 rounded-xl flex justify-between items-center gap-3">
              <div className="min-w-0">
                <div className="font-bold text-blue-800">Stig 1: Skammtatölur</div>
                <div className="text-sm text-blue-600">n, l, mₗ, mₛ</div>
              </div>
              <div className="font-bold text-blue-700 whitespace-nowrap">
                {resultLabel(progress, 1)}
              </div>
            </div>

            <div className="bg-green-50 p-4 phone:px-3 phone:py-2 rounded-xl flex justify-between items-center gap-3">
              <div className="min-w-0">
                <div className="font-bold text-green-800">Stig 2: Rafeindasmíð</div>
                <div className="text-sm text-green-600">Aufbau og Hund</div>
              </div>
              <div className="font-bold text-green-700 whitespace-nowrap">
                {resultLabel(progress, 2)}
              </div>
            </div>

            <div className="bg-purple-50 p-4 phone:px-3 phone:py-2 rounded-xl flex justify-between items-center gap-3">
              <div className="min-w-0">
                <div className="font-bold text-purple-800">Stig 3: Lotukerfi og rafeindir</div>
                <div className="text-sm text-purple-600">Eðalgasstytting</div>
              </div>
              <div className="font-bold text-purple-700 whitespace-nowrap">
                {resultLabel(progress, 3)}
              </div>
            </div>
          </div>

          <div className="bg-teal-50 p-4 sm:p-6 rounded-xl mb-6 phone:p-3 phone:mb-4">
            <h2 className="font-bold text-teal-800 mb-3">Hvað lærðir þú?</h2>
            <ul className="space-y-2 text-teal-900 text-sm">
              <li>
                ✓ <strong>Skammtatölur:</strong> n, l, mₗ og mₛ lýsa hverri rafeind
              </li>
              <li>
                ✓ <strong>Aufbau-reglan:</strong> Rafeindir fylla svigrúm í orkuröð
              </li>
              <li>
                ✓ <strong>Regla Hunds:</strong> Rafeindir dreifast fyrst einar í svigrúm
              </li>
              <li>
                ✓ <strong>Undantekningar:</strong> Cr{' '}
                <span className="whitespace-nowrap">([Ar] 4s¹ 3d⁵)</span> og Cu{' '}
                <span className="whitespace-nowrap">([Ar] 4s¹ 3d¹⁰)</span>
              </li>
            </ul>
          </div>

          <button
            onClick={() => setActiveLevel('menu')}
            className="w-full bg-teal-500 hover:bg-teal-600 text-white font-bold py-4 px-6 phone:py-3 rounded-xl transition-colors"
          >
            Til baka í valmynd
          </button>
        </div>
      </div>
    );
  }

  // Main menu
  const levelsCompleted = [
    progress.level1Completed,
    progress.level2Completed,
    progress.level3Completed,
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100">
      <Header variant="game" backHref="/efnafraedi/2-ar/games/" gameTitle="Rafeindabygging" />
      <div className="min-h-screen flex items-center justify-center p-4 md:p-8 phone:p-3">
        <div className="max-w-3xl w-full mx-auto bg-white rounded-2xl shadow-2xl p-4 sm:p-6 md:p-8 phone:p-3">
          <p className="text-warm-600 mb-4 phone:mb-3">
            Lærðu um rafeindabyggingu atóma — skammtatölur, svigrúm og rafeindaskipan
          </p>

          {/* Pedagogical explanation */}
          <div className="bg-teal-50 p-4 sm:p-6 rounded-xl mb-8 phone:p-3 phone:mb-4">
            <h2 className="font-bold text-teal-800 mb-3">Hvað er rafeindabygging?</h2>
            <p className="text-teal-900 text-sm mb-4">
              <strong>Rafeindabygging</strong> lýsir því hvernig rafeindir dreifast í svigrúmum
              (orbitals) atómsins. Fjórar skammtatölur (n, l, mₗ, mₛ) auðkenna hverja rafeind.
              Aufbau-reglan segir okkur í hvaða röð svigrúmin fyllast.
            </p>
            <div className="bg-white p-3 rounded-lg border border-teal-200">
              <p className="text-sm text-teal-800 font-mono text-center">
                1s → 2s → 2p → 3s → 3p → 4s → 3d → 4p → ...
              </p>
            </div>
          </div>

          {/* Level selection */}
          <div className="space-y-4 phone:space-y-3">
            {/* Level 1 */}
            <button
              data-level-card="level1"
              onClick={() => setActiveLevel('level1')}
              className="game-card w-full p-4 sm:p-6 phone:p-3 rounded-xl border-4 border-blue-400 bg-blue-50 hover:bg-blue-100 transition-all text-left"
            >
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="text-4xl phone:text-2xl">🔢</div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-xl phone:text-lg font-bold text-blue-800">
                      Stig 1: Skammtatölur
                    </span>
                    {progress.level1Completed && (
                      <span className="bg-green-700 text-white text-xs px-2 py-1 rounded-full whitespace-nowrap">
                        ✓ {resultLabel(progress, 1)}
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-blue-600 mt-1">
                    Lærðu um skammtatölurnar n, l, mₗ og mₛ
                  </div>
                  <div className="text-xs text-warm-600 mt-2 phone:mt-1">
                    Veldu gildar samsetningar skammtatalna. Skildu reglurnar um hvað er leyfilegt.
                  </div>
                </div>
              </div>
            </button>

            {/* Level 2 */}
            <button
              data-level-card="level2"
              onClick={() => setActiveLevel('level2')}
              className="game-card w-full p-4 sm:p-6 phone:p-3 rounded-xl border-4 border-green-400 bg-green-50 hover:bg-green-100 transition-all text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="text-4xl phone:text-2xl">⚛️</div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-xl phone:text-lg font-bold text-green-800">
                      Stig 2: Rafeindasmíð
                    </span>
                    {progress.level2Completed && (
                      <span className="bg-green-700 text-white text-xs px-2 py-1 rounded-full whitespace-nowrap">
                        ✓ {resultLabel(progress, 2)}
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-green-600 mt-1">
                    Fylltu í svigrúm samkvæmt Aufbau og Hund
                  </div>
                  <div className="text-xs text-warm-600 mt-2 phone:mt-1">
                    Skrifaðu rafeindaskipan frumefna (t.d. 1s² 2s² 2p¹ fyrir bór).
                  </div>
                </div>
              </div>
            </button>

            {/* Level 3 */}
            <button
              data-level-card="level3"
              onClick={() => setActiveLevel('level3')}
              className="game-card w-full p-4 sm:p-6 phone:p-3 rounded-xl border-4 border-purple-400 bg-purple-50 hover:bg-purple-100 transition-all text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="text-4xl phone:text-2xl">📋</div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-xl phone:text-lg font-bold text-purple-800">
                      Stig 3: Lotukerfi og rafeindir
                    </span>
                    {progress.level3Completed && (
                      <span className="bg-green-700 text-white text-xs px-2 py-1 rounded-full whitespace-nowrap">
                        ✓ {resultLabel(progress, 3)}
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-purple-600 mt-1">
                    Tengdu sæti í lotukerfinu við rafeindaskipan
                  </div>
                  <div className="text-xs text-warm-600 mt-2 phone:mt-1">
                    Þekktu eðalgasstyttinguna og undantekningar Cr og Cu.
                  </div>
                </div>
              </div>
            </button>

            {/* Not a level: the bridge to Lewis-formúlur, with its own ten questions. It is
                never marked done and counts toward nothing. */}
            <button
              type="button"
              onClick={() => setActiveLevel('gildi')}
              className="game-card w-full p-4 sm:p-6 phone:p-3 rounded-xl border-4 border-amber-400 bg-amber-50 hover:bg-amber-100 transition-all text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="text-4xl phone:text-2xl" aria-hidden="true">
                  ⚛️
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-xl phone:text-lg font-bold text-amber-900">
                    Gildisrafeindir og jónir
                  </span>
                  <div className="text-sm text-amber-800 mt-1">
                    Lewis-tákn og rafeindaskipan jóna: brúin yfir í Lewis-formúlur
                  </div>
                </div>
              </div>
            </button>
          </div>

          {/* Progress: which levels are done, and the way to start over. */}
          {levelsCompleted > 0 && (
            <div className="mt-8 bg-warm-50 p-4 rounded-xl flex justify-between items-center gap-3">
              <div className="text-warm-700">
                <span className="font-semibold">Framvinda:</span> {levelsCompleted} af 3 stigum
                lokið
              </div>
              <button
                onClick={resetProgress}
                className="text-sm text-warm-500 hover:text-red-500 transition-colors pointer-coarse:px-2 pointer-coarse:-mx-2 pointer-coarse:py-3 pointer-coarse:-my-3"
              >
                Endurstilla
              </button>
            </div>
          )}

          {/* Formula reference */}
          <div className="mt-6 bg-warm-50 p-4 rounded-xl">
            <h3 className="font-semibold text-warm-700 mb-2">📐 Skammtatölur</h3>
            <div className="text-sm space-y-2 text-warm-600">
              <p>
                <strong>n</strong> (aðalskammtatala): 1, 2, 3, ... — ákvarðar hvolf/orkustig
              </p>
              <p>
                <strong>l</strong> (aukaskammtatala): 0 til n-1 — s(0), p(1), d(2), f(3)
              </p>
              <p>
                <strong>mₗ</strong> (segulskammtatala): -l til +l — stefna svigrúmsins
              </p>
              <p>
                <strong>mₛ</strong> (spunaskammtatala): +½ eða -½ — spuni rafeindarinnar
              </p>
            </div>
          </div>

          {/* Why this matters + curriculum */}
          <div className="mt-6 bg-amber-50 p-4 rounded-lg border border-amber-200">
            <h3 className="font-semibold text-amber-800 mb-2">Af hverju rafeindabygging?</h3>
            <p className="text-sm text-amber-700">
              Rafeindaskipan ákvarðar hvernig frumefni tengjast — hún útskýrir af hverju natríum er
              hvarfgjarnt en argon er stöðugt. Undirstaða efnatengsla og lotukerfisins.
            </p>
          </div>
          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> Lögmál Hess → Lífræn nafnagift → Hvarfhraði →{' '}
            <u>Rafeindabygging</u> → Oxun og afoxun → Lewis-formúlur → VSEPR → Millisameindakraftar
          </div>
          <div className="mt-2 text-center text-xs text-warm-400">Kafli 6 — Efnafræði 2e</div>
          <MoreGamesLink href="/efnafraedi/2-ar/games/" />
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
