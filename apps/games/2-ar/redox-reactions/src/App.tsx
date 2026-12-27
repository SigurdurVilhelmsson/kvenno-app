import { useState } from 'react';

import {
  ErrorBoundary,
  Header,
  MenuCard,
  MenuProgress,
  MoreGamesLink,
  resultLabel,
} from '@shared/components';
import { useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { KERSPENNA_TITLE, KerspennaScreen } from './components/KerspennaScreen';
import { LEVEL1_TITLE, Level1 } from './components/Level1';
import { LEVEL2_TITLE, Level2 } from './components/Level2';
import { LEVEL3_TITLE, Level3 } from './components/Level3';
import { Malmabekkur } from './components/Malmabekkur';
import { NAERMYND_TITLE, NaermyndScreen } from './components/NaermyndScreen';
import { MALMABEKKUR_TITLE } from './data/malmabekkur';
import { oxidationRules } from './data/oxidation-numbers';

type LevelNumber = 1 | 2 | 3;
type ActiveLevel =
  'menu' | 'naermynd' | 'kerspenna' | 'malmabekkur' | 'level1' | 'level2' | 'level3';

/**
 * What the game remembers: which levels are done, and the best count of right
 * answers in each. There is no score — points were dropped from every level
 * (mobile-pass decision 1 (b)), and a hint never changes a count (decision 2 (b)).
 *
 * Progress saved before that change carries `levelNScore` in points and no
 * `levelNCorrect`; those levels show as done with no count, rather than
 * reading old points as a number of right answers.
 *
 * The practice beside the levels (Kerspenna) keeps its best count too since
 * 2026-12-22, and so does the bench for the class lab (Málmatilraunin). Neither
 * is a level, so neither is part of "N af 3 stigum lokið".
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
  kerspennaCorrect?: number;
  kerspennaTotal?: number;
  malmabekkurCorrect?: number;
  malmabekkurTotal?: number;
}

const DEFAULT_PROGRESS: Progress = {
  level1Completed: false,
  level2Completed: false,
  level3Completed: false,
};

const LEVELS: {
  level: LevelNumber;
  mode: ActiveLevel;
  icon: string;
  title: string;
  description: string;
}[] = [
  {
    level: 1,
    mode: 'level1',
    icon: '🔢',
    title: LEVEL1_TITLE,
    description: 'Lærðu sex reglur um oxunartölur og finndu oxunartölu frumefnis í efni.',
  },
  {
    level: 2,
    mode: 'level2',
    icon: '🔄',
    title: LEVEL2_TITLE,
    description: 'Notaðu oxunartölur til að sjá hvað oxast, hvað afoxast og hvort efnið er oxari.',
  },
  {
    level: 3,
    mode: 'level3',
    icon: '⚖️',
    title: LEVEL3_TITLE,
    description: 'Skiptu hvarfi í tvö hálfhvörf og stilltu jöfnuna með því að telja rafeindir.',
  },
];

/** The best of the stored count and the new one. A count out of another total is replaced. */
function best(
  stored: number | undefined,
  storedTotal: number | undefined,
  correct: number,
  total: number
) {
  return storedTotal === total ? Math.max(stored ?? 0, correct) : correct;
}

function App() {
  const [activeLevel, setActiveLevel] = useState<ActiveLevel>('menu');
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'redox-reactions-progress',
    DEFAULT_PROGRESS
  );

  // Each screen swap starts the new screen at the top of the page and focuses its heading (the
  // button that caused the swap has unmounted, and focus would otherwise fall to <body>). Back
  // on the menu, a phone reveals the first level not yet done, and focus goes to it at every
  // width.
  const nextLevel = ([1, 2, 3] as const).find((n) => !progress[`level${n}Completed`]);
  useScreenTop(activeLevel, {
    anyWidth: true,
    target: () =>
      activeLevel === 'menu' && nextLevel !== undefined
        ? document.querySelector(`[data-level-card="${nextLevel}"]`)
        : null,
  });

  const toMenu = () => setActiveLevel('menu');

  /**
   * A level's result is recorded when its result screen opens; the best run is kept. Levels are
   * not gated (ruling 2026-08-29), so they can be finished in any order, and a finished level
   * leads back to the menu from its own result screen. There is no screen for having finished
   * all three: a game has a menu, section screens and a result, nothing else
   * (docs/game-ux-standard.md).
   */
  const recordLevel = (level: LevelNumber, correct: number, total: number) => {
    const key = `level${level}` as const;
    updateProgress({
      [`${key}Completed`]: true,
      [`${key}Correct`]: best(progress[`${key}Correct`], progress[`${key}Total`], correct, total),
      [`${key}Total`]: total,
    } as Partial<Progress>);
  };

  /** "6 af 8 rétt", or "Lokið" for a level finished before counts were kept. */
  const levelResult = (level: LevelNumber): string | null => {
    if (!progress[`level${level}Completed`]) return null;
    return resultLabel(progress[`level${level}Correct`], progress[`level${level}Total`]);
  };

  if (activeLevel === 'kerspenna') {
    return (
      <KerspennaScreen
        onBack={toMenu}
        onComplete={(correct, total) =>
          updateProgress({
            kerspennaCorrect: best(
              progress.kerspennaCorrect,
              progress.kerspennaTotal,
              correct,
              total
            ),
            kerspennaTotal: total,
          })
        }
      />
    );
  }
  // The bench for the class lab Tilraun 3, oxidation, reduction and the activity series of
  // metals. It opens with its own SectionBar and brings no page frame of its own, so the frame
  // is here.
  if (activeLevel === 'malmabekkur') {
    return (
      <main className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 px-3 py-4 sm:p-4 phone:pt-2">
        <Malmabekkur
          onBack={toMenu}
          onComplete={(correct, total) =>
            updateProgress({
              malmabekkurCorrect: best(
                progress.malmabekkurCorrect,
                progress.malmabekkurTotal,
                correct,
                total
              ),
              malmabekkurTotal: total,
            })
          }
        />
      </main>
    );
  }
  if (activeLevel === 'naermynd') {
    return <NaermyndScreen onBack={toMenu} />;
  }
  if (activeLevel === 'level1') {
    return <Level1 onBack={toMenu} onComplete={(c, n) => recordLevel(1, c, n)} />;
  }
  if (activeLevel === 'level2') {
    return <Level2 onBack={toMenu} onComplete={(c, n) => recordLevel(2, c, n)} />;
  }
  if (activeLevel === 'level3') {
    return <Level3 onBack={toMenu} onComplete={(c, n) => recordLevel(3, c, n)} />;
  }

  // Main menu
  const levelsCompleted = [
    progress.level1Completed,
    progress.level2Completed,
    progress.level3Completed,
  ].filter(Boolean).length;
  const anyProgress =
    levelsCompleted > 0 ||
    progress.kerspennaTotal !== undefined ||
    progress.malmabekkurTotal !== undefined;

  // The menu, in the order every game's menu has (docs/game-ux-standard.md): one sentence, the
  // cards (Nærmynd, the levels, the practice and the class lab beside them), the reference, why
  // it matters and the course line, then the way to start over. What a redox reaction is, which
  // used to stand above the cards, opens Stig 1 instead. Year 2: Teal/Cyan theme.
  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100">
      <Header variant="game" backHref="/efnafraedi/2-ar/games/" gameTitle="Oxun og afoxun" />
      <div className="min-h-screen p-3 sm:p-4 md:p-8 phone:p-3">
        <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-2xl p-4 sm:p-6 md:p-8 phone:p-3">
          <p className="text-center text-warm-600 mb-8 phone:mb-3 phone:text-sm">
            Rafeindir flytjast á milli efna: hvað tapar þeim, hvað öðlast þær og hvernig er jafnan
            stillt?
          </p>

          <div className="space-y-4 phone:space-y-3">
            {/* Nærmynd: the particles behind the reaction. Not a level and never marked done;
                nothing in it is graded. */}
            <MenuCard
              tone="naermynd"
              data-level-card="naermynd"
              onClick={() => setActiveLevel('naermynd')}
              title={NAERMYND_TITLE}
              description="Sjáðu sink í koparsúlfatlausn: rafeindirnar flytjast, blái liturinn dofnar en súlfatjónirnar breytast ekki."
            />

            {LEVELS.map(({ level, mode, icon, title, description }) => (
              <MenuCard
                key={level}
                tone={level}
                icon={icon}
                data-level-card={level}
                onClick={() => setActiveLevel(mode)}
                title={title}
                description={description}
                result={levelResult(level)}
              />
            ))}

            {/* Not a level: cell potentials and half-reactions in acid, with its own ten
                questions. Its best count shows on the card and counts toward nothing else.
                It goes beyond EFNA2EH05, whose handout leaves cells for later (Siggi,
                2026-12-23), so the card carries the shared mark for it. Stig 3 is taught. */}
            <MenuCard
              tone="aefing"
              icon="🔋"
              data-level-card="kerspenna"
              onClick={() => setActiveLevel('kerspenna')}
              title={KERSPENNA_TITLE}
              extra
              description="Skoðaðu galvaníker, reiknaðu spennu þess og segðu til um hvort hvarf er sjálfgengt."
              result={
                progress.kerspennaTotal !== undefined
                  ? resultLabel(progress.kerspennaCorrect, progress.kerspennaTotal)
                  : null
              }
            />

            {/* The bench for the class lab Tilraun 3 (March). Not a level: it is never marked
                done and counts toward nothing. */}
            <MenuCard
              tone="tilraun"
              data-level-card="malmabekkur"
              onClick={() => setActiveLevel('malmabekkur')}
              title={MALMABEKKUR_TITLE}
              subtitle="Tilraun 3: Oxunar-afoxunarhvörf og spennuröð málma"
              description="Æfðu þig fyrir tilraunina: búðu til 0,1 M saltlausn, settu magnesíum í saltlausnir og þrjá málma í saltsýru, og skýrðu það sem gerist."
              result={
                progress.malmabekkurTotal !== undefined
                  ? resultLabel(progress.malmabekkurCorrect, progress.malmabekkurTotal)
                  : null
              }
            />
          </div>

          <div className="mt-6 bg-warm-50 p-4 rounded-xl phone:mt-4">
            <h2 className="font-semibold text-warm-700 mb-2">📋 Reglur um oxunartölur</h2>
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2 text-sm">
              {oxidationRules.map((rule) => (
                <div key={rule.id} className="rounded border border-warm-200 bg-white p-2">
                  {rule.short}
                </div>
              ))}
            </div>
          </div>

          {/* Why this matters + curriculum */}
          <div className="mt-6 bg-amber-50 p-4 rounded-lg border border-amber-200">
            <h2 className="font-semibold text-amber-800 mb-2">Af hverju oxun og afoxun?</h2>
            <p className="text-sm text-amber-700">
              Í rafhlöðum, ryði, rafgreiningu og ljóstillífun flytjast rafeindir á milli efna. Það
              eru allt redox-hvörf, sem er stytting á oxunar-afoxunarhvörf.
            </p>
          </div>
          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> Lögmál Hess → Lífræn nafnagift → Hvarfhraði →
            Rafeindabygging → <u>Oxun og afoxun</u> → Lewis-formúlur → VSEPR → Millisameindakraftar
          </div>
          <div className="mt-2 text-center text-xs text-warm-400">
            Kaflar 4 og 17 — Efnafræði 2e
          </div>
          <MoreGamesLink href="/efnafraedi/2-ar/games/" />

          {/* Progress: which levels are done, and the way to start over, asked for twice. */}
          {anyProgress && (
            <MenuProgress onReset={resetProgress} className="mt-6 phone:mt-4">
              {levelsCompleted} af 3 stigum lokið
            </MenuProgress>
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
