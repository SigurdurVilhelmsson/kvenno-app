import { useState } from 'react';

import {
  CoreParts,
  ErrorBoundary,
  Header,
  MenuCard,
  MenuProgress,
  MoreGamesLink,
  resultLabel,
} from '@shared/components';
import { PaperCard } from '@shared/components/PaperTasks';
import { useScreen } from '@shared/hooks';
import { useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { BladScreen } from './components/BladScreen';
import { HEILDAR_TITLE, HeildarjafnaScreen } from './components/HeildarjafnaScreen';
import { KERSPENNA_TITLE, KerspennaScreen } from './components/KerspennaScreen';
import { LEVEL1_TITLE, Level1 } from './components/Level1';
import { LEVEL2_TITLE, Level2 } from './components/Level2';
import { LEVEL3_TITLE, Level3 } from './components/Level3';
import { Malmabekkur } from './components/Malmabekkur';
import { NAERMYND_TITLE, NaermyndScreen } from './components/NaermyndScreen';
import type { Medium } from './data/heildarjofnur';
import { MALMABEKKUR_TITLE } from './data/malmabekkur';
import { oxidationRules } from './data/oxidation-numbers';

type LevelNumber = 1 | 2 | 3;
type ActiveLevel =
  | 'menu'
  | 'naermynd'
  | Medium
  | 'kerspenna'
  | 'malmabekkur'
  | 'blad'
  | 'level1'
  | 'level2'
  | 'level3';
/** Every screen: the menu, and the sections by the names their addresses carry. */
const SCREENS: readonly ActiveLevel[] = [
  'menu',
  'naermynd',
  'level1',
  'level2',
  'level3',
  'blad',
  'malmabekkur',
  'syra',
  'basi',
  'kerspenna',
];

/**
 * What the game remembers: which levels are done, and the best count of right
 * answers in each. There is no score — points were dropped from every level
 * (mobile-pass decision 1 (b)), and a hint never changes a count (decision 2 (b)).
 *
 * Progress saved before that change carries `levelNScore` in points and no
 * `levelNCorrect`; those levels show as done with no count, rather than
 * reading old points as a number of right answers.
 *
 * The practices beside the levels keep their best counts too: Kerspenna since
 * 2026-12-22, the bench for the class lab (Málmatilraunin), and the two on whole
 * equations in acid and in base (2026-12-28). None of them is a part with a number, so none is
 * part of "N af 3 hlutum lokið".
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
  syraCorrect?: number;
  syraTotal?: number;
  basiCorrect?: number;
  basiTotal?: number;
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

/** Whole equations, in the two media: beyond EFNA2EH05, and week 4 to 5 of EFNA3RL05. */
const WHOLE: { medium: Medium; icon: string; description: string }[] = [
  {
    medium: 'syra',
    icon: '🍋',
    description:
      'Stilltu heil redox-hvörf með H₂O, H⁺ og rafeindum: tvö hálfhvörf og svo jafnan öll.',
  },
  {
    medium: 'basi',
    icon: '🧼',
    description: 'Stilltu eins og í súrri lausn og færðu jöfnuna svo yfir í basíska lausn með OH⁻.',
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

/**
 * EFNA3RL05, the third year's elective, starts its electrochemistry on this game, so the Year 3
 * list carries a card for it too and opens it with `?ar=3`, as the Year 1 list does for
 * Rafeindabygging. The way back then leads to the list the student came from, the menu says what
 * that course uses, and nothing is marked `Ítarefni`: whole equations and cells are its subject.
 */
const OWN_LIST = '/efnafraedi/2-ar/games/';
const YEAR_3_LIST = '/efnafraedi/3-ar/games/';
export const YEAR_3_SECTIONS =
  'Námsefni EFNA3RL05: oxunartölur, hálfhvörf, jöfnur í súrri og basískri lausn og kerspenna.';

function openedFromYear3(): boolean {
  return new URLSearchParams(window.location.search).get('ar') === '3';
}

/** The core parts in EFNA2EH05, and in EFNA3RL05 when the Year 3 list opened the game. */
const CORE = ['1. Oxunartölur', '2. Greina redox-hvörf'];
const CORE_YEAR_3 = ['Jöfnur í súrri lausn', 'Jöfnur í basískri lausn'];

function App() {
  const [fromYear3] = useState(openedFromYear3);
  const gamesList = fromYear3 ? YEAR_3_LIST : OWN_LIST;
  const [activeLevel, setActiveLevel] = useScreen<ActiveLevel>('menu', SCREENS);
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

  if (activeLevel === 'blad') return <BladScreen onBack={toMenu} />;
  if (activeLevel === 'syra' || activeLevel === 'basi') {
    const medium = activeLevel;
    return (
      <HeildarjafnaScreen
        key={medium}
        medium={medium}
        onBack={toMenu}
        onComplete={(correct, total) =>
          updateProgress({
            [`${medium}Correct`]: best(
              progress[`${medium}Correct`],
              progress[`${medium}Total`],
              correct,
              total
            ),
            [`${medium}Total`]: total,
          } as Partial<Progress>)
        }
      />
    );
  }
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
    progress.syraTotal !== undefined ||
    progress.basiTotal !== undefined ||
    progress.kerspennaTotal !== undefined ||
    progress.malmabekkurTotal !== undefined;

  // The menu, in the order every game's menu has (docs/game-ux-standard.md): one sentence, the
  // cards (Nærmynd, the parts, the class lab and the Ítarefni on cells), the reference, why
  // it matters and the course line, then the way to start over. What a redox reaction is, which
  // used to stand above the cards, opens part 1 instead. Year 2: Teal/Cyan theme.
  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100">
      <Header variant="game" backHref={gamesList} gameTitle="Oxun og afoxun" />
      <div className="min-h-screen p-3 sm:p-4 md:p-8 phone:p-3">
        <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-2xl p-4 sm:p-6 md:p-8 phone:p-3">
          <p
            className={`text-center text-warm-600 phone:text-sm ${fromYear3 ? 'mb-2' : 'mb-8 phone:mb-3'}`}
          >
            Rafeindir flytjast á milli efna: hvað tapar þeim, hvað tekur við þeim og hvernig er
            jafnan stillt?
          </p>
          {fromYear3 && (
            <p
              data-course-sections
              className="text-center text-sm font-semibold text-teal-800 mb-8 phone:mb-3"
            >
              {YEAR_3_SECTIONS}
            </p>
          )}

          <CoreParts titles={fromYear3 ? CORE_YEAR_3 : CORE}>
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

              <MenuCard
                tone={1}
                icon="🔢"
                data-level-card="1"
                onClick={() => setActiveLevel('level1')}
                title={LEVEL1_TITLE}
                description="Lærðu sex reglur um oxunartölur og finndu oxunartölu frumefnis í efni."
                result={levelResult(1)}
              />

              <MenuCard
                tone={2}
                icon="🔄"
                data-level-card="2"
                onClick={() => setActiveLevel('level2')}
                title={LEVEL2_TITLE}
                description="Notaðu oxunartölur til að sjá hvað oxast, hvað afoxast og hvaða efni er oxarinn."
                result={levelResult(2)}
              />

              <MenuCard
                tone={3}
                extra={!fromYear3}
                icon="⚖️"
                data-level-card="3"
                onClick={() => setActiveLevel('level3')}
                title={LEVEL3_TITLE}
                description="Skiptu hvarfi í tvö hálfhvörf og stilltu jöfnuna með því að telja rafeindir."
                result={levelResult(3)}
              />

              <PaperCard onClick={() => setActiveLevel('blad')} />
              {/* The bench for the class lab Tilraun 3 (March). Not a level: it is never marked
                done and counts toward nothing. */}
              <MenuCard
                tone="tilraun"
                data-level-card="malmabekkur"
                onClick={() => setActiveLevel('malmabekkur')}
                title={MALMABEKKUR_TITLE}
                subtitle="Tilraun 3: Oxunar-afoxunarhvörf og spennuröð málma"
                description="Æfðu þig fyrir tilraunina: búðu til 0,1 M saltlausn, settu magnesíum í saltlausnir og þrjá málma í saltsýru og skýrðu það sem gerist."
                result={
                  progress.malmabekkurTotal !== undefined
                    ? resultLabel(progress.malmabekkurCorrect, progress.malmabekkurTotal)
                    : null
                }
              />

              {WHOLE.map(({ medium, icon, description }) => (
                <MenuCard
                  key={medium}
                  tone="aefing"
                  icon={icon}
                  data-level-card={medium}
                  onClick={() => setActiveLevel(medium)}
                  title={HEILDAR_TITLE[medium]}
                  extra={!fromYear3}
                  description={description}
                  result={
                    progress[`${medium}Total`] !== undefined
                      ? resultLabel(progress[`${medium}Correct`], progress[`${medium}Total`])
                      : null
                  }
                />
              ))}

              {/* Not a level: cell potentials and half-reactions in acid, with its own ten
                questions. Its best count shows on the card and counts toward nothing else.
                It goes beyond EFNA2EH05, whose handout leaves cells for later (Siggi,
                2026-12-23), so the card carries the shared mark for it. So does part 3 since 2026-12-31:
                balancing redox equations belongs to EFNA3RL05. */}
              <MenuCard
                tone="aefing"
                icon="🔋"
                data-level-card="kerspenna"
                onClick={() => setActiveLevel('kerspenna')}
                title={KERSPENNA_TITLE}
                extra={!fromYear3}
                description="Skoðaðu galvaníker, reiknaðu spennu þess og segðu til um hvort hvarf er sjálfgengt."
                result={
                  progress.kerspennaTotal !== undefined
                    ? resultLabel(progress.kerspennaCorrect, progress.kerspennaTotal)
                    : null
                }
              />
            </div>
          </CoreParts>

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
              Í rafhlöðum og við ryðmyndun, rafgreiningu og ljóstillífun flytjast rafeindir á milli
              efna. Þetta eru allt oxunar-afoxunarhvörf, sem eru kölluð redox-hvörf til styttingar.
            </p>
          </div>
          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> Lögmál Hess → Lífræn nafnagift → Hvarfhraði →
            Rafeindabygging → <u>Oxun og afoxun</u> → Lewis-myndir → VSEPR → Millisameindakraftar
          </div>
          <div className="mt-2 text-center text-xs text-warm-500">
            Kaflar 4 og 17 — Efnafræði 2e
          </div>
          <MoreGamesLink href={gamesList} />

          {/* Progress: which levels are done, and the way to start over, asked for twice. */}
          {anyProgress && (
            <MenuProgress onReset={resetProgress} className="mt-6 phone:mt-4">
              {levelsCompleted} af 3 hlutum lokið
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
