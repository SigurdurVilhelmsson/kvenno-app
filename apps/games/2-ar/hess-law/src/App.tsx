import { useState, type ReactNode } from 'react';

import {
  ErrorBoundary,
  Header,
  MenuCard,
  MenuProgress,
  MoreGamesLink,
  bestCorrect,
  resultLabel,
} from '@shared/components';
import { useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { KANNA_TITLE, KannaScreen } from './components/KannaScreen';
import { LEVEL1_TITLE, Level1 } from './components/Level1';
import { LEVEL2_TITLE, Level2 } from './components/Level2';
import { LEVEL3_TITLE, Level3 } from './components/Level3';
import { TVAER_LEIDIR_TITLE, TvaerLeidir } from './components/TvaerLeidir';
import { VARMABEKKUR_TITLE, Varmabekkur } from './components/Varmabekkur';
import { VARMI_TITLE, VarmiScreen } from './components/VarmiScreen';
import { puzzleFromAddress } from './utils/puzzle-address';

type LevelNumber = 1 | 2 | 3;
type ActiveLevel =
  'menu' | 'kanna' | 'level1' | 'level2' | 'level3' | 'varmi' | 'varmabekkur' | 'tvaerleidir';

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
  /** Kanna, the predictions in front of Stig 1. It cannot end wrong and completes nothing. */
  kannaCompleted?: boolean;
  /**
   * Varmamælingar og tengjaorka, the practice beside the levels. Its best count shows on
   * its card since 2026-12-23. It is not a level, so it is not part of "N af 3 stigum lokið".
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

const LEVELS: {
  level: LevelNumber;
  mode: ActiveLevel;
  icon: string;
  title: string;
  subtitle: string;
  description: ReactNode;
}[] = [
  {
    level: 1,
    mode: 'level1',
    icon: '🔬',
    title: LEVEL1_TITLE,
    subtitle: 'Orkubrautir og ΔH merki',
    description:
      'Sjáðu hvernig ΔH breytist þegar þú snýrð við eða margfaldar jöfnur. Byggðu innsæi fyrir lögmál Hess.',
  },
  {
    level: 2,
    mode: 'level2',
    icon: '🧩',
    title: LEVEL2_TITLE,
    subtitle: 'Sameina jöfnur til að ná markmiðsjöfnu',
    description:
      'Notaðu 2–5 jöfnur til að búa til nýja jöfnu. Tvær Born-Haber-þrautir fylgja sem ítarefni.',
  },
  {
    level: 3,
    mode: 'level3',
    icon: '📐',
    title: LEVEL3_TITLE,
    subtitle: 'Myndunarvermi og flókin hvörf',
    description: (
      <>
        Notaðu ΔH°<sub>f</sub> töflur til að reikna ΔH°<sub>rxn</sub>. Leystu öfug verkefni.
      </>
    ),
  },
];

const SECTION_PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 px-3 py-4 sm:p-4 phone:pt-2';

function App() {
  // One puzzle opened by its address, for a teacher who wants it on the board: the level
  // then runs that puzzle alone and records nothing. Read once, when the game opens. The way
  // back leads to the menu and ends the visit, so a level opened from the menu is the whole
  // level.
  const [visit, setVisit] = useState(() => puzzleFromAddress(window.location.search));
  const [activeLevel, setActiveLevel] = useState<ActiveLevel>(() =>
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
   * runs over the same number of puzzles (Stig 2 counted eight until its two Ítarefni puzzles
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

  // Every section screen opens with its own SectionBar and carries no game header.
  if (activeLevel === 'varmi') {
    return (
      <VarmiScreen
        onBack={toMenu}
        onComplete={(correct, total) =>
          updateProgress({
            varmiCorrect: Math.max(progress.varmiCorrect ?? 0, correct),
            varmiTotal: total,
          })
        }
      />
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
    progress.varmabekkurTotal !== undefined ||
    progress.tvaerLeidirTotal !== undefined;

  // The menu, in the order every game's menu has (docs/game-ux-standard.md): one sentence,
  // the cards (Kanna, the levels, the practice beside them, the two benches), why it matters
  // and the course line, then the way to start over. What the law says, which used to stand
  // above the cards, opens Stig 1 instead. Year 2: Teal/Cyan theme.
  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100">
      <Header variant="game" backHref="/efnafraedi/2-ar/games/" gameTitle="Lögmál Hess" />
      <div className="min-h-screen flex items-center justify-center p-4 md:p-8">
        <div className="max-w-3xl w-full mx-auto bg-white rounded-2xl shadow-2xl p-4 sm:p-6 md:p-8 phone:p-3">
          <p className="text-center text-warm-600 mb-8 phone:mb-3">
            Lærðu um orkubreytingar í efnahvörfum og hvernig á að reikna ΔH
          </p>

          <div className="space-y-4 phone:space-y-3">
            {/* Kanna: system, surroundings and the sign of heat, before Stig 1 starts at ΔH. */}
            <MenuCard
              tone="naermynd"
              icon="🔎"
              data-level-card="kanna"
              onClick={() => setActiveLevel('kanna')}
              title={KANNA_TITLE}
              subtitle="Kerfi og umhverfi: hvert fer varminn?"
              description="Fimm spár um handhitara, kaldan bakstur, heitt vatn og málmvír, áður en ΔH kemur til sögunnar."
              result={progress.kannaCompleted ? resultLabel() : null}
            />

            {LEVELS.map(({ level, mode, icon, title, subtitle, description }) => (
              <MenuCard
                key={level}
                tone={level}
                icon={icon}
                data-level-card={mode}
                onClick={() => setActiveLevel(mode)}
                title={title}
                subtitle={subtitle}
                description={description}
                result={levelResult(level)}
              />
            ))}

            {/* Not a level: calorimetry and bond energies, with its own ten problems. Its best
                count shows on the card and counts toward nothing else. */}
            <MenuCard
              tone="aefing"
              eyebrow="Æfing"
              icon="🌡️"
              data-level-card="varmi"
              onClick={() => setActiveLevel('varmi')}
              title={VARMI_TITLE}
              description="q = m·c·ΔT, varmamælar og ΔH metið út frá tengjum"
              result={
                progress.varmiTotal !== undefined
                  ? resultLabel(progress.varmiCorrect ?? 0, progress.varmiTotal)
                  : null
              }
            />

            {/* The bench for the class lab Tilraun 1 — Orka í efnahvörfum (January). */}
            <MenuCard
              tone="tilraun"
              eyebrow="Tilraun"
              icon="🧪"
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
              eyebrow="Tilraun"
              icon="🔀"
              data-level-card="tvaerleidir"
              onClick={() => setActiveLevel('tvaerleidir')}
              title={TVAER_LEIDIR_TITLE}
              subtitle="Lögmál Hess með NaOH og saltsýru"
              description="Leystu NaOH upp og hlutleystu lausnina, eða settu það beint út í sýruna. Mældu ΔH á báðum leiðum og berðu saman."
              result={
                progress.tvaerLeidirTotal !== undefined
                  ? resultLabel(progress.tvaerLeidirCorrect ?? 0, progress.tvaerLeidirTotal)
                  : null
              }
            />
          </div>

          {/* Formula reference */}
          <div className="mt-6 bg-warm-50 p-4 rounded-xl phone:mt-4">
            <h2 className="font-semibold text-warm-700 mb-2">📐 Lykilformúlur</h2>
            <div className="font-mono text-sm space-y-2 text-warm-600">
              <p>
                <strong>Lögmál Hess:</strong> ΔH<sub>heild</sub> = Σ&nbsp;ΔH<sub>skref</sub>
              </p>
              <p>
                <strong>Snúa við hvörfum:</strong> ΔH → −ΔH
              </p>
              <p>
                <strong>Margfalda jöfnu:</strong> n × jafna → n × ΔH
              </p>
              <p>
                <strong>Myndunarvermi:</strong> ΔH°<sub>rxn</sub> = Σ&nbsp;ΔH°<sub>f</sub>
                (myndefni) - Σ&nbsp;ΔH°<sub>f</sub>(hvarfefni)
              </p>
            </div>
          </div>

          {/* Why this matters + curriculum */}
          <div className="mt-6 bg-amber-50 p-4 rounded-lg border border-amber-200">
            <h2 className="font-semibold text-amber-800 mb-2">Af hverju lögmál Hess?</h2>
            <p className="text-sm text-amber-700">
              Sum hvörf er ómögulegt að mæla beint í tilraunastofu. Lögmál Hess leyfir okkur að
              reikna ΔH með því að sameina jöfnur sem VIÐ GETUM mælt — undirstaða varmafræðinnar.
            </p>
          </div>
          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> <u>Lögmál Hess</u> → Lífræn nafnagift → Hvarfhraði →
            Rafeindabygging → Oxun og afoxun → Lewis-formúlur → VSEPR → Millisameindakraftar
          </div>
          <div className="mt-2 text-center text-xs text-warm-400">Kafli 5 — Efnafræði 2e</div>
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
