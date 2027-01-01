import { useState } from 'react';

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
import { FraGrommum, GROMM_TITLE } from './components/FraGrommum';
import { InnriOrkaScreen } from './components/InnriOrkaScreen';
import { KANNA_TITLE, KannaScreen } from './components/KannaScreen';
import { LEVEL1_TITLE, Level1 } from './components/Level1';
import { LEVEL2_TITLE, Level2 } from './components/Level2';
import { LEVEL3_TITLE, Level3 } from './components/Level3';
import { TENGJAORKA_TITLE, Tengjaorka } from './components/Tengjaorka';
import { TVAER_LEIDIR_TITLE, TvaerLeidir } from './components/TvaerLeidir';
import { VARMABEKKUR_TITLE, Varmabekkur } from './components/Varmabekkur';
import { VARMAMAELINGAR_TITLE, Varmamaelingar } from './components/Varmamaelingar';
import { INNRI_ORKA_TITLE } from './data/innri-orka';
import { puzzleFromAddress } from './utils/puzzle-address';

type LevelNumber = 1 | 2 | 3;
/** Every screen: the menu, and the sections by the names their addresses carry. */
const SCREENS = [
  'menu',
  'kanna',
  'innriorka',
  'varmamaelingar',
  'level1',
  'gromm',
  'level2',
  'level3',
  'tengjaorka',
  'varmabekkur',
  'tvaerleidir',
  'blad',
] as const;
type ActiveLevel = (typeof SCREENS)[number];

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
  /** Kanna, the predictions in front of part 1. It cannot end wrong and completes nothing. */
  kannaCompleted?: boolean;
  /**
   * Varmamælingar and Tengjaorka, the two practices beside the parts. Each card shows its best
   * count, and neither is part of "N af 3 hlutum lokið".
   */
  varmamaelingarCorrect?: number;
  varmamaelingarTotal?: number;
  tengjaorkaCorrect?: number;
  tengjaorkaTotal?: number;
  /** Innri orka, the practice on q and w after Kanna (2027-01-01). */
  innriOrkaCorrect?: number;
  innriOrkaTotal?: number;
  /** Frá grömmum í kJ, the practice after part 1 (2026-12-30). */
  grommCorrect?: number;
  grommTotal?: number;
  /**
   * The best count of the one practice those two were until 2026-12-28, over ten problems.
   * It says nothing of either half, so it is only read: both cards then say `Lokið` until the
   * new practice is played.
   */
  varmiCorrect?: number;
  varmiTotal?: number;
  /** Varmatilraunin, the bench for the class lab. Beside the levels: it completes nothing. */
  varmabekkurCorrect?: number;
  varmabekkurTotal?: number;
  /** Tvær leiðir, the law at the bench. Beside the levels too. */
  tvaerLeidirCorrect?: number;
  tvaerLeidirTotal?: number;
}

const DEFAULT_PROGRESS: Progress = {
  level1Completed: false,
  level2Completed: false,
  level3Completed: false,
};

const SECTION_PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 px-3 py-4 sm:p-4 phone:pt-2';

/** The parts to take first in EFNA2EH05, from the list Siggi approved (2026-12-31). */
const CORE = [
  'Innri orka: varmi og vinna',
  'Varmamælingar',
  'Frá grömmum í kJ',
  '2. Jöfnur lagðar saman',
  '3. ΔH úr myndunarvermi',
  'Tengjaorka',
];

function App() {
  // One puzzle opened by its address, for a teacher who wants it on the board: the level
  // then runs that puzzle alone and records nothing. Read once, when the game opens. The way
  // back leads to the menu and ends the visit, so a level opened from the menu is the whole
  // level.
  const [visit, setVisit] = useState(() => puzzleFromAddress(window.location.search));
  const [activeLevel, setActiveLevel] = useScreen<ActiveLevel>(
    'menu',
    SCREENS,
    visit ? `level${visit.level}` : 'menu'
  );
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'hess-law-progress',
    DEFAULT_PROGRESS
  );

  // Each screen swap starts the new screen at its top with its heading focused
  // (on a phone the page would otherwise stay at the old offset, and focus
  // would fall to <body> with the button that caused the swap). Back on the
  // menu, the next unfinished level card is revealed and focused instead. A
  // section starts at its top on a laptop too: the menu is taller than a laptop
  // screen, and a section opened from its last cards kept the menu's scroll,
  // with its title bar above the screen.
  const nextLevel = ([1, 2, 3] as const).find((n) => !progress[`level${n}Completed`]);
  useScreenTop(activeLevel, {
    anyWidth: activeLevel !== 'menu',
    target: () =>
      activeLevel === 'menu' && nextLevel !== undefined
        ? document.querySelector(`[data-level-card="level${nextLevel}"]`)
        : null,
  });

  const toMenu = () => {
    setVisit(null);
    setActiveLevel('menu');
  };

  /**
   * A level's result is recorded when its result screen opens; the best run is kept, among
   * runs over the same number of puzzles (part 2 counted eight until its two Ítarefni puzzles
   * left the count, so a run saved then is replaced by the next one, not mixed with it). Levels
   * are not gated (ruling 2026-08-29), so they can be finished in any order, and a finished
   * level leads back to the menu from its own result screen. There is no screen for having
   * finished all three: a game has a menu, section screens and a result, nothing else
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

  /** "5 af 6 rétt", or "Lokið" for a level finished before counts were kept. */
  const levelResult = (level: LevelNumber): string | null => {
    if (!progress[`level${level}Completed`]) return null;
    return resultLabel(progress[`level${level}Correct`], progress[`level${level}Total`]);
  };

  /** A practice beside the parts: its best count, or `Lokið` from the practice it was cut from. */
  const practiceResult = (practice: 'varmamaelingar' | 'tengjaorka'): string | null => {
    const total = progress[`${practice}Total`];
    if (total !== undefined) return resultLabel(progress[`${practice}Correct`] ?? 0, total);
    return progress.varmiTotal !== undefined ? resultLabel() : null;
  };

  // Every section screen opens with its own SectionBar and carries no game header.
  if (activeLevel === 'blad') return <BladScreen onBack={toMenu} />;
  if (activeLevel === 'varmamaelingar') {
    return (
      <Varmamaelingar
        onBack={toMenu}
        onComplete={(correct, total) =>
          updateProgress({
            varmamaelingarCorrect: Math.max(progress.varmamaelingarCorrect ?? 0, correct),
            varmamaelingarTotal: total,
          })
        }
      />
    );
  }
  if (activeLevel === 'tengjaorka') {
    return (
      <Tengjaorka
        onBack={toMenu}
        onComplete={(correct, total) =>
          updateProgress({
            tengjaorkaCorrect: Math.max(progress.tengjaorkaCorrect ?? 0, correct),
            tengjaorkaTotal: total,
          })
        }
      />
    );
  }

  if (activeLevel === 'gromm') {
    return (
      <FraGrommum
        onBack={toMenu}
        onComplete={(correct, total) =>
          updateProgress({
            grommCorrect: Math.max(progress.grommCorrect ?? 0, correct),
            grommTotal: total,
          })
        }
      />
    );
  }

  if (activeLevel === 'innriorka') {
    return (
      <main className={SECTION_PAGE}>
        <InnriOrkaScreen
          onBack={toMenu}
          onComplete={(correct, total) =>
            updateProgress({
              innriOrkaCorrect: Math.max(progress.innriOrkaCorrect ?? 0, correct),
              innriOrkaTotal: total,
            })
          }
        />
      </main>
    );
  }

  // Kanna: the start of the book's chapter 5, as predictions.
  if (activeLevel === 'kanna') {
    return (
      <main className={SECTION_PAGE}>
        <KannaScreen onComplete={() => updateProgress({ kannaCompleted: true })} onBack={toMenu} />
      </main>
    );
  }

  // The bench for the class lab Tilraun 1 — Orka í efnahvörfum.
  if (activeLevel === 'varmabekkur') {
    return (
      <main className={SECTION_PAGE}>
        <Varmabekkur
          onComplete={(correct, total) =>
            updateProgress({ varmabekkurCorrect: correct, varmabekkurTotal: total })
          }
          onBack={toMenu}
        />
      </main>
    );
  }

  // The law at the bench: the NaOH of Varmatilraunin taken to the same solution by two
  // routes.
  if (activeLevel === 'tvaerleidir') {
    return (
      <main className={SECTION_PAGE}>
        <TvaerLeidir
          onComplete={(correct, total) =>
            updateProgress({ tvaerLeidirCorrect: correct, tvaerLeidirTotal: total })
          }
          onBack={toMenu}
        />
      </main>
    );
  }

  if (activeLevel === 'level1') {
    return (
      <Level1
        onBack={toMenu}
        onComplete={(c, n) => recordLevel(1, c, n)}
        only={visit?.level === 1 ? visit.nr : undefined}
      />
    );
  }
  if (activeLevel === 'level2') {
    return (
      <Level2
        onBack={toMenu}
        onComplete={(c, n) => recordLevel(2, c, n)}
        only={visit?.level === 2 ? visit.nr : undefined}
      />
    );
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
    !!progress.kannaCompleted ||
    progress.varmiTotal !== undefined ||
    progress.varmamaelingarTotal !== undefined ||
    progress.tengjaorkaTotal !== undefined ||
    progress.grommTotal !== undefined ||
    progress.innriOrkaTotal !== undefined ||
    progress.varmabekkurTotal !== undefined ||
    progress.tvaerLeidirTotal !== undefined;

  // The menu, in the order every game's menu has (docs/game-ux-standard.md): one sentence,
  // the cards (Kanna, the parts with a practice before and after them, the two benches), why it matters
  // and the course line, then the way to start over. What the law says, which used to stand
  // above the cards, opens part 1 instead. Year 2: Teal/Cyan theme.
  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100">
      <Header variant="game" backHref="/efnafraedi/2-ar/games/" gameTitle="Lögmál Hess" />
      <div className="min-h-screen flex items-center justify-center p-4 md:p-8">
        <div className="max-w-3xl w-full mx-auto bg-white rounded-2xl shadow-2xl p-4 sm:p-6 md:p-8 phone:p-3">
          <p className="text-center text-warm-600 mb-8 phone:mb-3">
            Lærðu um orkubreytingar í efnahvörfum og hvernig á að reikna ΔH.
          </p>

          <CoreParts titles={CORE}>
            <div className="space-y-4 phone:space-y-3">
              {/* Kanna: system, surroundings and the sign of heat. */}
              <MenuCard
                tone="kanna"
                data-level-card="kanna"
                onClick={() => setActiveLevel('kanna')}
                title={KANNA_TITLE}
                subtitle="Kerfi og umhverfi: hvert fer varminn?"
                description="Fimm spár um handhitara, kaldan bakstur, heitt vatn og málmvír, áður en ΔH kemur til sögunnar."
                result={progress.kannaCompleted ? resultLabel() : null}
              />

              {/* Kanna's sign of the heat, with the work beside it: the book's 5.3, which the
                course takes before enthalpy. */}
              <MenuCard
                tone="aefing"
                icon="⚙️"
                data-level-card="innriorka"
                onClick={() => setActiveLevel('innriorka')}
                title={INNRI_ORKA_TITLE}
                description="Hvenær eru q og w plús og hvenær mínus? Finndu formerkin og reiknaðu breytingu á innri orku."
                result={
                  progress.innriOrkaTotal !== undefined
                    ? resultLabel(progress.innriOrkaCorrect ?? 0, progress.innriOrkaTotal)
                    : null
                }
              />

              {/* How q is measured, before part 1 starts at ΔH: the course's own order. */}
              <MenuCard
                tone="aefing"
                icon="🌡️"
                data-level-card="varmamaelingar"
                onClick={() => setActiveLevel('varmamaelingar')}
                title={VARMAMAELINGAR_TITLE}
                description="Reiknaðu varma úr hitabreytingu, með og án varmamælis."
                result={practiceResult('varmamaelingar')}
              />

              <MenuCard
                tone={1}
                icon="↕️"
                data-level-card="level1"
                onClick={() => setActiveLevel('level1')}
                title={LEVEL1_TITLE}
                description="Sjáðu hvernig ΔH breytist þegar jöfnu er snúið við eða hún margfölduð og hvers vegna leiðin skiptir ekki máli."
                result={levelResult(1)}
              />

              {/* Part 1's rule on amounts, put to use on a mass. */}
              <MenuCard
                tone="aefing"
                icon="⚖️"
                data-level-card="gromm"
                onClick={() => setActiveLevel('gromm')}
                title={GROMM_TITLE}
                description="Hve mikill varmi losnar þegar 15 g af áli brenna? Farðu frá grömmum í mól og þaðan í kJ."
                result={
                  progress.grommTotal !== undefined
                    ? resultLabel(progress.grommCorrect ?? 0, progress.grommTotal)
                    : null
                }
              />

              <MenuCard
                tone={2}
                icon="🧩"
                data-level-card="level2"
                onClick={() => setActiveLevel('level2')}
                title={LEVEL2_TITLE}
                description="Veldu jöfnur, snúðu þeim við eða margfaldaðu þær og leggðu saman, þangað til markmiðsjafnan er komin. Tvær þrautir í viðbót fylgja sem ítarefni."
                result={levelResult(2)}
              />

              <MenuCard
                tone={3}
                icon="📐"
                data-level-card="level3"
                onClick={() => setActiveLevel('level3')}
                title={LEVEL3_TITLE}
                description="Flettu myndunarvermi efnanna upp í töflu og reiknaðu ΔH fyrir heilt hvarf eða öfugt."
                result={levelResult(3)}
              />

              {/* ΔH a second way, once part 3 has given the value it is measured against. */}
              <MenuCard
                tone="aefing"
                icon="🔗"
                data-level-card="tengjaorka"
                onClick={() => setActiveLevel('tengjaorka')}
                title={TENGJAORKA_TITLE}
                description="Mettu ΔH út frá tengjunum sem rofna og tengjunum sem myndast."
                result={practiceResult('tengjaorka')}
              />

              <PaperCard onClick={() => setActiveLevel('blad')} />
              {/* The bench for the class lab Tilraun 1 — Orka í efnahvörfum (January). */}
              <MenuCard
                tone="tilraun"
                data-level-card="varmabekkur"
                onClick={() => setActiveLevel('varmabekkur')}
                title={VARMABEKKUR_TITLE}
                subtitle="Tilraun 1: Orka í efnahvörfum"
                description="Æfðu þig fyrir tilraunina: leystu NaOH og NH₄NO₃ í vatni, mældu hitabreytinguna og reiknaðu upplausnarvermið á hvert mól."
                result={
                  progress.varmabekkurTotal !== undefined
                    ? resultLabel(progress.varmabekkurCorrect ?? 0, progress.varmabekkurTotal)
                    : null
                }
              />

              {/* The law itself at the bench, with the NaOH of Varmatilraunin. Not on the
                class worksheet: it goes one step past Tilraun 1. */}
              <MenuCard
                tone="tilraun"
                data-level-card="tvaerleidir"
                onClick={() => setActiveLevel('tvaerleidir')}
                title={TVAER_LEIDIR_TITLE}
                subtitle="Lögmál Hess með NaOH og saltsýru"
                description="Leystu NaOH upp og hlutleystu lausnina eða settu það beint út í sýruna. Mældu ΔH á báðum leiðum og berðu saman."
                result={
                  progress.tvaerLeidirTotal !== undefined
                    ? resultLabel(progress.tvaerLeidirCorrect ?? 0, progress.tvaerLeidirTotal)
                    : null
                }
              />
            </div>
          </CoreParts>

          {/* Formula reference */}
          <div className="mt-6 bg-warm-50 p-4 rounded-xl phone:mt-4">
            <h2 className="font-semibold text-warm-700 mb-2">Helstu formúlur</h2>
            <div className="text-sm space-y-2 text-warm-700">
              <p>
                <strong>Lögmál Hess:</strong> ΔH fyrir heilt hvarf = ΔH₁ + ΔH₂ + … fyrir skrefin
              </p>
              <p>
                <strong>Jöfnu snúið við:</strong> ΔH skiptir um formerki
              </p>
              <p>
                <strong>Jafna margfölduð með n:</strong> ΔH margfaldast líka með n
              </p>
              <p>
                <strong>Úr myndunarvermi:</strong> ΔH° = summa n·ΔH°<sub>f</sub> myndefna − summa
                n·ΔH°<sub>f</sub> hvarfefna, þar sem n er stuðull efnisins
              </p>
            </div>
          </div>

          {/* Why this matters + curriculum */}
          <div className="mt-6 bg-amber-50 p-4 rounded-lg border border-amber-200">
            <h2 className="font-semibold text-amber-800 mb-2">Af hverju lögmál Hess?</h2>
            <p className="text-sm text-amber-700">
              Fyrir sum hvörf er ekki hægt að mæla ΔH beint, til dæmis þegar annað hvarf verður um
              leið. Með lögmáli Hess má reikna það úr hvörfum sem hægt er að mæla.
            </p>
          </div>
          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> <u>Lögmál Hess</u> → Lífræn nafnagift → Hvarfhraði →
            Rafeindabygging → Oxun og afoxun → Lewis-myndir → VSEPR → Millisameindakraftar
          </div>
          <div className="mt-2 text-center text-xs text-warm-500">Kafli 5 — Efnafræði 2e</div>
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
