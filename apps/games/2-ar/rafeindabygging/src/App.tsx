import { Fragment, useState } from 'react';

import {
  CoreParts,
  ErrorBoundary,
  Header,
  MenuCard,
  MenuProgress,
  MoreGamesLink,
  bestCorrect,
  resultLabel,
} from '@shared/components';
import { PaperCard } from '@shared/components/PaperTasks';
import { useScreen } from '@shared/hooks';
import { useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { BladScreen } from './components/BladScreen';
import { BlokkirScreen } from './components/BlokkirScreen';
import { EdalgosScreen } from './components/EdalgosScreen';
import { GILDI_TITLE, GildiScreen } from './components/GildiScreen';
import { KANNA_TITLE, KannaScreen } from './components/KannaScreen';
import { LEVEL1_TITLE, Level1 } from './components/Level1';
import { LEVEL2_TITLE, Level2 } from './components/Level2';
import { LEVEL3_TITLE, Level3 } from './components/Level3';
import { Config, L } from './components/QuantumText';
import { SvigrumScreen } from './components/SvigrumScreen';
import { BLOKKIR_TITLE } from './data/blokkir';
import { EDALGOS_TITLE } from './data/edalgos';
import { SVIGRUM_TITLE } from './data/svigrum';
import type { Progress } from './utils/progress';

type LevelNumber = 1 | 2 | 3;
/** Every screen: the menu, and the sections by the names their addresses carry. */
const SCREENS = [
  'menu',
  'kanna',
  'level1',
  'level2',
  'level3',
  'svigrum',
  'blokkir',
  'gildi',
  'edalgos',
  'blad',
] as const;
type ActiveLevel = (typeof SCREENS)[number];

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
  subtitle: string;
  description: string;
}[] = [
  {
    level: 1,
    mode: 'level1',
    icon: '🔢',
    title: LEVEL1_TITLE,
    subtitle: 'Fjórar tölur sem lýsa hverri rafeind',
    description: 'Veldu þær samsetningar talnanna sem reglurnar leyfa.',
  },
  {
    level: 2,
    mode: 'level2',
    icon: '⚛️',
    title: LEVEL2_TITLE,
    subtitle: 'Í hvaða röð fyllast svigrúmin?',
    description: 'Skrifaðu rafeindaskipan átta frumefna, til dæmis 1s² 2s² 2p¹ fyrir bór.',
  },
  {
    level: 3,
    mode: 'level3',
    icon: '📋',
    title: LEVEL3_TITLE,
    subtitle: 'Tengdu sæti í lotukerfinu við rafeindaskipan',
    description: 'Notaðu þéttað form rafeindaskipanar og sjáðu tvær undantekningar, króm og kopar.',
  },
];

/**
 * EFNA2AT02, the first year's autumn course, ends on rafeindaskipan, so the Year 1 list of games
 * carries a card for this game too and opens it with `?ar=1` (Siggi, 2026-12-23). The way back
 * then leads to the list the student came from, and the menu names the sections that course
 * uses: it teaches no quantum numbers.
 *
 * EFNA3RL05, the third year's elective, begins on a review of this game and on the heavier
 * elements, so the Year 3 list carries a card too, with `?ar=3` (2026-12-28).
 */
const OWN_LIST = '/efnafraedi/2-ar/games/';
const YEAR_1_LIST = '/efnafraedi/1-ar/games/';
const YEAR_3_LIST = '/efnafraedi/3-ar/games/';
export const YEAR_1_SECTIONS =
  'Námsefni EFNA2AT02: „Rafeindaskipan“, „Lotukerfi og rafeindir“ og „Gildisrafeindir og jónir“.';
export const YEAR_3_SECTIONS = 'Námsefni EFNA3RL05: upprifjun og svo Blokkir lotukerfisins.';

/** The other year whose list the game was opened from. */
function openedFrom(): '1' | '3' | null {
  const year = new URLSearchParams(window.location.search).get('ar');
  return year === '1' || year === '3' ? year : null;
}

/** Part 3's card for a first-year, whose course leaves the exceptions of Cr and Cu out. */
export const YEAR_1_LEVEL3 = 'Notaðu þéttað form rafeindaskipanar.';

/** Kanna, Svigrúmsmyndir and Blokkir lotukerfisins bring no page of their own: the game gives them its background. */
const SECTION_PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 px-3 py-4 sm:p-4 phone:pt-2';

/** The core parts in EFNA2EH05, and in EFNA2AT02 or EFNA3RL05 when their lists opened the game. */
const CORE = ['1. Skammtatölur', '2. Rafeindaskipan', 'Jónir og eðalgös'];
const CORE_YEAR_1 = ['2. Rafeindaskipan', 'Gildisrafeindir og jónir'];
const CORE_YEAR_3 = ['Blokkir lotukerfisins'];

function App() {
  const [activeLevel, setActiveLevel] = useScreen<ActiveLevel>('menu', SCREENS);
  const [from] = useState(openedFrom);
  const fromYear1 = from === '1';
  const gamesList = from === '1' ? YEAR_1_LIST : from === '3' ? YEAR_3_LIST : OWN_LIST;
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'rafeindabygging-progress',
    DEFAULT_PROGRESS
  );

  // Each screen swap starts the new screen at the top of the page and focuses its heading (the
  // button that caused the swap has unmounted, and focus would otherwise fall to <body>). Back
  // on the menu, a phone reveals the first level not yet done, and focus goes to it at every
  // width. Kanna comes first for a student who has not begun; one who finished part 1 before
  // Kanna existed is not sent back to it.
  const nextLevel = ([1, 2, 3] as const).find((n) => !progress[`level${n}Completed`]);
  const nextCard = !progress.kannaCompleted && !progress.level1Completed ? 'kanna' : nextLevel;
  useScreenTop(activeLevel, {
    anyWidth: true,
    target: () =>
      activeLevel === 'menu' && nextCard !== undefined
        ? document.querySelector(`[data-level-card="${nextCard}"]`)
        : null,
  });

  const toMenu = () => setActiveLevel('menu');

  /**
   * A level's result is recorded when its result screen opens; the best run is kept, among runs
   * over the same items (part 3 counts six for a first-year and eight otherwise). Levels are
   * not gated (ruling 2026-08-29), so they can be finished in any order, and a finished level
   * leads back to the menu from its own result screen. There is no screen for having finished
   * all three: a game has a menu, section screens and a result, nothing else
   * (docs/game-ux-standard.md).
   */
  const recordLevel = (level: LevelNumber, correct: number, total: number) => {
    const key = `level${level}` as const;
    updateProgress({
      [`${key}Completed`]: true,
      [`${key}Correct`]: bestCorrect(
        progress[`${key}Correct`],
        progress[`${key}Total`],
        correct,
        total
      ),
      [`${key}Total`]: total,
    } as Partial<Progress>);
  };

  /** "6 af 8 rétt", or "Lokið" for a level finished before counts were kept. */
  const levelResult = (level: LevelNumber): string | null => {
    if (!progress[`level${level}Completed`]) return null;
    return resultLabel(progress[`level${level}Correct`], progress[`level${level}Total`]);
  };

  if (activeLevel === 'blad') return <BladScreen year1={fromYear1} onBack={toMenu} />;
  if (activeLevel === 'kanna') {
    return (
      <main className={SECTION_PAGE}>
        <KannaScreen onBack={toMenu} onComplete={() => updateProgress({ kannaCompleted: true })} />
      </main>
    );
  }
  if (activeLevel === 'svigrum') {
    return (
      <main className={SECTION_PAGE}>
        <SvigrumScreen
          onBack={toMenu}
          onComplete={(correct, total) =>
            updateProgress({
              svigrumCorrect: Math.max(progress.svigrumCorrect ?? 0, correct),
              svigrumTotal: total,
            })
          }
        />
      </main>
    );
  }
  if (activeLevel === 'blokkir') {
    return (
      <main className={SECTION_PAGE}>
        <BlokkirScreen
          onBack={toMenu}
          onComplete={(correct, total) =>
            updateProgress({
              blokkirCorrect: bestCorrect(
                progress.blokkirCorrect,
                progress.blokkirTotal,
                correct,
                total
              ),
              blokkirTotal: total,
            })
          }
          exceptionsAsExtras={fromYear1}
        />
      </main>
    );
  }
  if (activeLevel === 'gildi') {
    return (
      <GildiScreen
        onBack={toMenu}
        onComplete={(correct, total) =>
          updateProgress({
            gildiCorrect: Math.max(progress.gildiCorrect ?? 0, correct),
            gildiTotal: total,
          })
        }
      />
    );
  }
  if (activeLevel === 'edalgos') {
    return (
      <main className={SECTION_PAGE}>
        <EdalgosScreen
          onBack={toMenu}
          onComplete={(correct, total) =>
            updateProgress({
              edalgosCorrect: bestCorrect(
                progress.edalgosCorrect,
                progress.edalgosTotal,
                correct,
                total
              ),
              edalgosTotal: total,
            })
          }
        />
      </main>
    );
  }
  if (activeLevel === 'level1') {
    return <Level1 onBack={toMenu} onComplete={(c, t) => recordLevel(1, c, t)} />;
  }
  if (activeLevel === 'level2') {
    return <Level2 onBack={toMenu} onComplete={(c, t) => recordLevel(2, c, t)} />;
  }
  if (activeLevel === 'level3') {
    return (
      <Level3
        onBack={toMenu}
        onComplete={(c, t) => recordLevel(3, c, t)}
        exceptionsAsExtras={fromYear1}
      />
    );
  }

  // Main menu
  const levelsCompleted = [
    progress.level1Completed,
    progress.level2Completed,
    progress.level3Completed,
  ].filter(Boolean).length;
  const anyProgress =
    levelsCompleted > 0 ||
    progress.gildiTotal !== undefined ||
    progress.edalgosTotal !== undefined ||
    progress.svigrumTotal !== undefined ||
    progress.blokkirTotal !== undefined ||
    progress.kannaCompleted === true;

  // The menu, in the order every game's menu has (docs/game-ux-standard.md): one sentence, the
  // cards (Kanna, the three parts, each practice after the part it uses), why it matters and the
  // course line, then the way to start over. What an electron configuration is, which used to
  // stand above the cards, opens part 1 instead. Year 2: Teal/Cyan theme.
  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100">
      <Header variant="game" backHref={gamesList} gameTitle="Rafeindabygging" />
      <div className="min-h-screen flex items-center justify-center p-4 md:p-8 phone:p-3">
        <div className="max-w-3xl w-full mx-auto bg-white rounded-2xl shadow-2xl p-4 sm:p-6 md:p-8 phone:p-3">
          <p className={`text-center text-warm-600 ${from ? 'mb-2' : 'mb-8 phone:mb-3'}`}>
            Lærðu hvar rafeindir atóms eru: skammtatölur, svigrúm og rafeindaskipan.
          </p>
          {from && (
            <p
              data-course-sections
              className="text-center text-sm font-semibold text-teal-800 mb-8 phone:mb-3"
            >
              {fromYear1 ? YEAR_1_SECTIONS : YEAR_3_SECTIONS}
            </p>
          )}

          <CoreParts titles={fromYear1 ? CORE_YEAR_1 : from ? CORE_YEAR_3 : CORE}>
            <div className="space-y-4 phone:space-y-3">
              {/* Kanna: what ionisation energies show of shells and subshells, before part 1 names
                the quantum numbers. Nothing in it is counted. */}
              <MenuCard
                tone="kanna"
                data-level-card="kanna"
                onClick={() => setActiveLevel('kanna')}
                title={KANNA_TITLE}
                subtitle="Jónunarorka: hvernig vitum við af hvolfunum?"
                description="Sex spár um jónunarorku kalíums, kalsíums og fleiri frumefna, áður en skammtatölurnar koma til sögunnar."
                result={progress.kannaCompleted ? resultLabel() : null}
              />

              {LEVELS.map(({ level, mode, icon, title, subtitle, description }) => (
                <Fragment key={level}>
                  <MenuCard
                    tone={level}
                    icon={icon}
                    data-level-card={level}
                    onClick={() => setActiveLevel(mode)}
                    title={title}
                    subtitle={subtitle}
                    description={fromYear1 && level === 3 ? YEAR_1_LEVEL3 : description}
                    result={levelResult(level)}
                  />
                  {/* Not a level: Hund's rule done by hand, once part 2 has taught the order of
                    filling. Its best count shows on the card and counts toward nothing else. */}
                  {level === 2 && (
                    <MenuCard
                      tone="aefing"
                      icon="↑↓"
                      data-level-card="svigrum"
                      onClick={() => setActiveLevel('svigrum')}
                      title={SVIGRUM_TITLE}
                      description="Settu rafeindir sex atóma í kassa, eina í einu. Hver kassi er eitt svigrúm."
                      result={
                        progress.svigrumTotal !== undefined
                          ? resultLabel(progress.svigrumCorrect, progress.svigrumTotal)
                          : null
                      }
                    />
                  )}
                </Fragment>
              ))}

              {/* Not a level: the bridge to Lewis-myndir, with its own ten questions. Its best
                count shows on the card and counts toward nothing else. */}
              <MenuCard
                tone="aefing"
                icon="⚡"
                data-level-card="gildi"
                onClick={() => setActiveLevel('gildi')}
                title={GILDI_TITLE}
                description="Hvaða rafeindir taka þátt í tengjum? Lewis-tákn og rafeindaskipan jóna."
                result={
                  progress.gildiTotal !== undefined
                    ? resultLabel(progress.gildiCorrect, progress.gildiTotal)
                    : null
                }
              />

              {/* After the ions themselves: which of them share a noble gas's rafeindaskipan (2026-12-30). */}
              <MenuCard
                tone="aefing"
                icon="🎈"
                data-level-card="edalgos"
                onClick={() => setActiveLevel('edalgos')}
                title={EDALGOS_TITLE}
                description="Hvaða jónir hafa sömu rafeindaskipan og neon, argon eða annað eðalgas?"
                result={
                  progress.edalgosTotal !== undefined
                    ? resultLabel(progress.edalgosCorrect, progress.edalgosTotal)
                    : null
                }
              />
              <PaperCard onClick={() => setActiveLevel('blad')} />

              {/* Last, as the names and order Siggi approved on 2026-12-28 have it: the short form for
                the elements past strontíum, with the d and f blocks (EFNA3RL05's first week). Counted
                on its card alone. */}
              <MenuCard
                tone="aefing"
                icon="4f"
                data-level-card="blokkir"
                onClick={() => setActiveLevel('blokkir')}
                title={BLOKKIR_TITLE}
                description="Lestu rafeindaskipan þyngri frumefna úr lotukerfinu og finndu frumefni út frá skipaninni."
                result={
                  progress.blokkirTotal !== undefined
                    ? resultLabel(progress.blokkirCorrect, progress.blokkirTotal)
                    : null
                }
              />
            </div>
          </CoreParts>

          {/* The four quantum numbers on one card, for a student who comes back for part 1 */}
          <div className="mt-6 bg-warm-50 p-4 rounded-xl phone:mt-4">
            <h2 className="font-semibold text-warm-700 mb-2">Skammtatölurnar fjórar</h2>
            <div className="text-sm space-y-2 text-warm-600">
              <p>
                <strong>n</strong>, aðalskammtatala: hvolfið. Hún er 1, 2, 3 og svo framvegis.
              </p>
              <p>
                <strong>
                  <L />
                </strong>
                , aukaskammtatala: undirhvolfið. Hún er frá 0 til <Config>n − 1</Config>. Talan 0 er
                s, 1 er p, 2 er d og 3 er f.
              </p>
              <p>
                <strong>mₗ</strong>, segulskammtatala: hvernig svigrúmið snýr. Hún er frá −
                <L /> til +<L />.
              </p>
              <p>
                <strong>mₛ</strong>, spunaskammtatala: spuni rafeindarinnar. Hún er +½ eða −½.
              </p>
            </div>
          </div>

          {/* Why this matters + curriculum */}
          <div className="mt-6 bg-amber-50 p-4 rounded-lg border border-amber-200">
            <h2 className="font-semibold text-amber-800 mb-2">Af hverju rafeindabygging?</h2>
            <p className="text-sm text-amber-700">
              Rafeindaskipanin ræður því hvernig frumefni tengjast. Hún skýrir hvers vegna natríum
              er hvarfgjarnt en argon ekki og hvernig lotukerfið er í laginu.
            </p>
          </div>
          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> Lögmál Hess → Lífræn nafnagift → Hvarfhraði →{' '}
            <u>Rafeindabygging</u> → Oxun og afoxun → Lewis-myndir → VSEPR → Millisameindakraftar
          </div>
          <div className="mt-2 text-center text-xs text-warm-500">Kafli 6 — Efnafræði 2e</div>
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
