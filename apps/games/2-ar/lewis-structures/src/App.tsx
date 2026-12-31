import { Fragment } from 'react';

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

import { BestaScreen } from './components/BestaScreen';
import { BladScreen } from './components/BladScreen';
import { GrindarorkaScreen } from './components/GrindarorkaScreen';
import { Level1, LEVEL1_TITLE } from './components/Level1';
import { Level2, LEVEL2_TITLE } from './components/Level2';
import { Level3, LEVEL3_TITLE } from './components/Level3';
import { TegundirScreen } from './components/TegundirScreen';
import { KANNA_TITLE, TenginScreen } from './components/TenginScreen';
import { BESTA_TITLE } from './data/besta';
import { GRINDARORKA_TITLE } from './data/grindarorka';
import { TEGUNDIR_TITLE } from './data/tegundir';

type LevelNumber = 1 | 2 | 3;
/** Every screen: the menu, and the sections by the names their addresses carry. */
const SCREENS = [
  'menu',
  'level1',
  'level2',
  'level3',
  'kanna',
  'besta',
  'tegundir',
  'grindarorka',
  'blad',
] as const;
type ActiveLevel = (typeof SCREENS)[number];

/** A section that is not one of the three levels keeps the levels' page around its own bar. */
const SECTION_PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

/**
 * What the game remembers: which levels are done, and the best count of right
 * answers in each. There is no score — points were dropped from every level
 * (mobile-pass decision 1 (b)), and a hint never changes a count (decision 2 (b)).
 *
 * Progress saved before that change carries `levelNScore` in points and no
 * `levelNCorrect`; those levels show as done with no count, rather than
 * reading old points as a number of right answers.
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
  /** Kanna is predictions, never counted: it is done or not. */
  kannaCompleted?: boolean;
  /** Besta myndin: the best run. */
  bestaCorrect?: number;
  bestaTotal?: number;
  tegundirCorrect?: number;
  tegundirTotal?: number;
  grindarorkaCorrect?: number;
  grindarorkaTotal?: number;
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
  subtitle: string;
  description: string;
}[] = [
  {
    level: 1,
    mode: 'level1',
    icon: '🔢',
    title: LEVEL1_TITLE,
    subtitle: 'Telja gildisrafeindir og skilja átturegluna',
    description: 'Hvaða rafeindir taka þátt í efnatengjum? Lærðu að telja þær.',
  },
  {
    level: 2,
    mode: 'level2',
    icon: '✏️',
    title: LEVEL2_TITLE,
    subtitle: 'Setja saman Lewis-myndir skref fyrir skref',
    description: 'Veldu miðatóm, teiknaðu tengi og ótengd rafeindapör.',
  },
  {
    level: 3,
    mode: 'level3',
    icon: '⚖️',
    title: LEVEL3_TITLE,
    subtitle: 'Reikna formlega hleðslu og velja á milli mynda',
    description: 'Hvernig finnur þú bestu Lewis-myndina?',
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

/** The parts to take first in EFNA2EH05, from the list Siggi approved (2026-12-31). */
const CORE = [
  'Tegundir tengja',
  'Grindarorka',
  '2. Teikna Lewis-myndir',
  '3. Formleg hleðsla og vokmyndir',
];

function App() {
  const [activeLevel, setActiveLevel] = useScreen<ActiveLevel>('menu', SCREENS);
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'lewis-structures-progress',
    DEFAULT_PROGRESS
  );

  // Each screen replaces the one before it in place, so a level tapped from a
  // scrolled-down menu opened at that same offset: on a phone, deep inside the
  // level. Every screen switch starts at the top — at any width — with its
  // heading focused, since the button that caused the switch has unmounted and
  // focus would otherwise fall to <body>. Back on the menu, a phone reveals the
  // first level not yet done, and focus moves to it at every width.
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
   * A level's result is recorded when its result screen opens; the best run is kept. Levels
   * are not gated (ruling 2026-08-29), so they can be finished in any order, and a finished
   * level leads back to the menu from its own result screen. There is no screen for having
   * finished all three: a game has a menu, section screens and a result, nothing else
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
  if (activeLevel === 'level1') {
    return <Level1 onBack={toMenu} onComplete={(c, n) => recordLevel(1, c, n)} />;
  }
  if (activeLevel === 'level2') {
    return <Level2 onBack={toMenu} onComplete={(c, n) => recordLevel(2, c, n)} />;
  }
  if (activeLevel === 'level3') {
    return <Level3 onBack={toMenu} onComplete={(c, n) => recordLevel(3, c, n)} />;
  }
  if (activeLevel === 'kanna') {
    return (
      <main className={SECTION_PAGE}>
        <TenginScreen onBack={toMenu} onComplete={() => updateProgress({ kannaCompleted: true })} />
      </main>
    );
  }
  if (activeLevel === 'besta') {
    return (
      <main className={SECTION_PAGE}>
        <BestaScreen
          onBack={toMenu}
          onComplete={(correct, total) =>
            updateProgress({
              bestaCorrect: best(progress.bestaCorrect, progress.bestaTotal, correct, total),
              bestaTotal: total,
            })
          }
        />
      </main>
    );
  }
  if (activeLevel === 'tegundir') {
    return (
      <main className={SECTION_PAGE}>
        <TegundirScreen
          onBack={toMenu}
          onComplete={(correct, total) =>
            updateProgress({
              tegundirCorrect: best(
                progress.tegundirCorrect,
                progress.tegundirTotal,
                correct,
                total
              ),
              tegundirTotal: total,
            })
          }
        />
      </main>
    );
  }
  if (activeLevel === 'grindarorka') {
    return (
      <main className={SECTION_PAGE}>
        <GrindarorkaScreen
          onBack={toMenu}
          onComplete={(correct, total) =>
            updateProgress({
              grindarorkaCorrect: best(
                progress.grindarorkaCorrect,
                progress.grindarorkaTotal,
                correct,
                total
              ),
              grindarorkaTotal: total,
            })
          }
        />
      </main>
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
    progress.kannaCompleted === true ||
    progress.bestaTotal !== undefined ||
    progress.tegundirTotal !== undefined ||
    progress.grindarorkaTotal !== undefined;

  // The menu, in the order every game's menu has (docs/game-ux-standard.md): one sentence,
  // the cards, the reference, why it matters and the course line, then the way to start
  // over. What a Lewis structure is, which used to stand above the cards, opens part 1
  // instead. Year 2: Teal/Cyan theme.
  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100">
      <Header variant="game" backHref="/efnafraedi/2-ar/games/" gameTitle="Lewis-myndir" />
      <div className="min-h-screen p-3 sm:p-4 md:p-8 phone:p-3">
        <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-2xl p-4 sm:p-6 md:p-8 phone:p-3">
          <p className="text-center text-warm-600 mb-8 phone:mb-3 phone:text-sm">
            Lewis-mynd sýnir tengin í sameind og rafeindirnar sem taka ekki þátt í þeim
          </p>

          <CoreParts titles={CORE}>
            <div className="space-y-4 phone:space-y-3">
              {LEVELS.map(({ level, mode, icon, title, subtitle, description }) => (
                <Fragment key={level}>
                  {/* Kanna stands before part 3: what it finds (three bonds a single formula
                    draws unlike are measured alike) is the question vokmyndir answer there. */}
                  {level === 3 && (
                    <MenuCard
                      tone="kanna"
                      data-level-card="kanna"
                      onClick={() => setActiveLevel('kanna')}
                      title={KANNA_TITLE}
                      subtitle="Hvað segja mælingar um tengin?"
                      description="Þrjár spár um lengd og orku tengja og um tengin í karbónatjóninni, áður en vokmyndir koma til sögunnar."
                      result={progress.kannaCompleted ? resultLabel() : null}
                    />
                  )}
                  <MenuCard
                    tone={level}
                    icon={icon}
                    data-level-card={level}
                    onClick={() => setActiveLevel(mode)}
                    title={title}
                    subtitle={subtitle}
                    description={description}
                    result={levelResult(level)}
                  />
                  {/* The bond itself before it is drawn: its kind, and what holds ions together
                    (2026-12-30). */}
                  {level === 1 && (
                    <>
                      <MenuCard
                        tone="aefing"
                        icon="🧲"
                        data-level-card="tegundir"
                        onClick={() => setActiveLevel('tegundir')}
                        title={TEGUNDIR_TITLE}
                        description="Jónatengi, skautað eða óskautað samgilt tengi? Atómin og rafneikvæðni þeirra segja til."
                        result={
                          progress.tegundirTotal !== undefined
                            ? resultLabel(progress.tegundirCorrect, progress.tegundirTotal)
                            : null
                        }
                      />
                      <MenuCard
                        tone="aefing"
                        icon="🧂"
                        data-level-card="grindarorka"
                        onClick={() => setActiveLevel('grindarorka')}
                        title={GRINDARORKA_TITLE}
                        description="Hve mikla orku þarf til að skilja jónirnar að, og hvaða efni hefur mesta grindarorku?"
                        result={
                          progress.grindarorkaTotal !== undefined
                            ? resultLabel(progress.grindarorkaCorrect, progress.grindarorkaTotal)
                            : null
                        }
                      />
                    </>
                  )}
                </Fragment>
              ))}
              {/* The practice of part 3's formal charge: nothing else tells its formulas apart. */}
              <MenuCard
                tone="aefing"
                icon="🧮"
                data-level-card="besta"
                onClick={() => setActiveLevel('besta')}
                title={BESTA_TITLE}
                description="Þrjár Lewis-myndir fyrir sama efnið, allar með áttuhvolf. Veldu þá æskilegustu út frá formlegri hleðslu."
                result={
                  progress.bestaTotal !== undefined
                    ? resultLabel(progress.bestaCorrect, progress.bestaTotal)
                    : null
                }
              />
              <PaperCard onClick={() => setActiveLevel('blad')} />
            </div>
          </CoreParts>

          {/* Valence electron reference */}
          <div className="mt-6 bg-warm-50 p-4 rounded-xl phone:mt-4">
            <h2 className="font-semibold text-warm-700 mb-2">Fjöldi gildisrafeinda</h2>
            <div className="grid grid-cols-4 md:grid-cols-8 gap-2 text-sm">
              {[
                ['1', 'H, Li, Na'],
                ['2', 'Be, Mg'],
                ['3', 'B, Al'],
                ['4', 'C, Si'],
                ['5', 'N, P'],
                ['6', 'O, S'],
                ['7', 'F, Cl, Br'],
                ['8', 'Ne, Ar'],
              ].map(([count, elements]) => (
                <div
                  key={count}
                  className="bg-white p-2 rounded text-center border border-warm-200"
                >
                  <div className="font-bold text-warm-800">{count}</div>
                  <div className="text-xs text-warm-600">{elements}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Why this matters + curriculum */}
          <div className="mt-6 bg-amber-50 p-4 rounded-lg border border-amber-200">
            <h2 className="font-semibold text-amber-800 mb-2">Af hverju Lewis-myndir?</h2>
            <p className="text-sm text-amber-700">
              Af Lewis-mynd má sjá hvernig atómin í sameind tengjast og hvar ótengdu pörin eru. Af
              því ræðst lögun sameindarinnar og hvernig hún hvarfast við önnur efni, til dæmis
              hvernig lyf binst við prótein.
            </p>
          </div>
          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> Lögmál Hess → Lífræn nafnagift → Hvarfhraði →
            Rafeindabygging → Oxun og afoxun → <u>Lewis-myndir</u> → VSEPR → Millisameindakraftar
          </div>
          <div className="mt-2 text-center text-xs text-warm-500">Kafli 7 — Efnafræði 2e</div>
          <MoreGamesLink href="/efnafraedi/2-ar/games/" />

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
