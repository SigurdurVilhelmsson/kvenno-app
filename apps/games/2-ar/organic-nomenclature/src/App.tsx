import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';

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
import { CHAIN_TITLE, ChainScreen } from './components/ChainScreen';
import { FormsScreen } from './components/FormsScreen';
import { Level1, LEVEL1_TITLE } from './components/Level1';
import { Level2, LEVEL2_TITLE } from './components/Level2';
import { Level3, LEVEL3_TITLE } from './components/Level3';
import { NamePracticeScreen } from './components/NamePracticeScreen';
import { BUILD_TITLE, StructureFromNameChallenge } from './components/StructureFromNameChallenge';
import { StructureScreen } from './components/StructureScreen';
import { FORMS_TITLE } from './data/forms-practice';
import { PRACTICES, type PracticeId } from './data/naming-practice';
import { STRUCTURE_TITLE } from './data/structure-practice';
import { DEFAULT_PROGRESS, movedProgress, type Progress } from './utils/progress';

type LevelNumber = 1 | 2 | 3;
/** The sections whose best run is kept under `naming`. */
type NamingId = PracticeId | 'forms' | 'structure';
type Section = 'level1' | 'level2' | 'level3' | 'build' | 'chain' | NamingId;
type ActiveLevel = 'menu' | 'blad' | Section;
/** Every screen: the menu, and the sections by the names their addresses carry. */
const SCREENS: readonly ActiveLevel[] = [
  'menu',
  'level1',
  'level2',
  'level3',
  'build',
  'chain',
  'forms',
  'structure',
  'blad',
  ...(Object.keys(PRACTICES) as PracticeId[]),
];

/** One part of the menu: a heading and the cards under it. */
function MenuPart({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section
      aria-labelledby={id}
      className="mt-8 space-y-4 first-of-type:mt-0 phone:mt-4 phone:space-y-3"
    >
      <h2 id={id} className="text-xl font-bold text-warm-800 phone:text-lg">
        {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * EFNA3LÍ05, the third year's elective on organic and biochemistry, begins on this game, so the
 * Year 3 list carries a card for it too and opens it with `?ar=3`, as it does for Rafeindabygging
 * and Oxun og afoxun. The way back then leads to the list the student came from, and the menu
 * says what that course uses.
 */
const OWN_LIST = '/efnafraedi/2-ar/games/';
const YEAR_3_LIST = '/efnafraedi/3-ar/games/';
export const YEAR_3_SECTIONS =
  'Námsefni EFNA3LÍ05: nafnareglurnar og svo æfingarnar fjórar undir Framhald í EFNA3LÍ05.';

function openedFromYear3(): boolean {
  return new URLSearchParams(window.location.search).get('ar') === '3';
}

/** The core parts in EFNA2EH05, and in EFNA3LÍ05 when the Year 3 list opened the game. */
const CORE = [
  'Lengsta keðjan',
  'Tvítengi og þrítengi',
  'Alkóhól, aldehýð og ketón',
  'Karboxýlsýrur og esterar',
];
const CORE_YEAR_3 = [
  'Halógenar og greinóttir hliðarhópar',
  'Eterar, amín og amíð',
  'Cis, trans, E og Z',
  'Frá nafni til byggingar',
];

function App() {
  const [fromYear3] = useState(openedFromYear3);
  const gamesList = fromYear3 ? YEAR_3_LIST : OWN_LIST;
  const [activeLevel, setActiveLevel] = useScreen<ActiveLevel>('menu', SCREENS);
  const {
    progress: saved,
    updateProgress,
    resetProgress,
  } = useGameProgress<Progress>('organic-nomenclature-progress', DEFAULT_PROGRESS);

  // Progress saved under an older arrangement of the sections is brought to this one once,
  // read as moved from the first render and written back right after it: a part 2 result
  // from Byggja sameindir goes to that card, and a part 3 result that counted its Ítarefni
  // questions shows as done, with no count (utils/progress.ts).
  const moved = useMemo(() => movedProgress(saved), [saved]);
  const progress = useMemo(() => (moved ? { ...saved, ...moved } : saved), [saved, moved]);
  useEffect(() => {
    if (moved) updateProgress(moved);
  }, [moved, updateProgress]);

  // Each screen swap starts the new screen at its top with its heading focused (on a phone
  // the page would otherwise stay at the old offset, and focus would fall to <body> with the
  // button that caused the swap). A section starts at its top on a laptop too: the menu is
  // taller than a laptop screen. Back on the menu, a practice comes back to its own card,
  // where its result stands, and a level to the next level not yet done.
  const nextLevel = ([1, 2, 3] as const).find((n) => !progress[`level${n}Completed`]);
  const cameFrom = useRef<Section | 'blad' | null>(null);
  useScreenTop(activeLevel, {
    anyWidth: activeLevel !== 'menu',
    target: () => {
      if (activeLevel !== 'menu') return null;
      const practice = cameFrom.current !== null && !cameFrom.current.startsWith('level');
      const card = practice
        ? cameFrom.current
        : nextLevel !== undefined
          ? `level${nextLevel}`
          : null;
      return card ? document.querySelector(`[data-level-card="${card}"]`) : null;
    },
  });
  const open = (section: Section | 'blad') => {
    cameFrom.current = section;
    setActiveLevel(section);
  };
  const toMenu = () => setActiveLevel('menu');

  /**
   * A section's result is recorded when its result screen opens, and the best run is kept
   * as a pair, so a count is never read against another run's total. Levels are not gated
   * (ruling 2026-08-29), and a finished section leads back to the menu from its own result
   * screen: there is no screen for having finished all three (docs/game-ux-standard.md).
   */
  const better = (
    correct: number,
    total: number,
    best: number | undefined,
    bestTotal: number | undefined
  ) => best === undefined || bestTotal === undefined || correct * bestTotal >= best * total;
  const recordLevel = (level: LevelNumber, correct: number, total: number) => {
    const key = `level${level}` as const;
    const keep = better(correct, total, progress[`${key}Correct`], progress[`${key}Total`]);
    updateProgress({
      [`${key}Completed`]: true,
      ...(keep ? { [`${key}Correct`]: correct, [`${key}Total`]: total } : {}),
    } as Partial<Progress>);
  };
  const recordBuild = (correct: number, total: number) => {
    if (better(correct, total, progress.buildCorrect, progress.buildTotal))
      updateProgress({ buildCorrect: correct, buildTotal: total });
  };
  const recordChain = (correct: number, total: number) => {
    if (better(correct, total, progress.chainCorrect, progress.chainTotal))
      updateProgress({ chainCorrect: correct, chainTotal: total });
  };
  const recordNaming = (id: NamingId, correct: number, total: number) => {
    const best = progress.naming?.[id];
    if (better(correct, total, best?.correct, best?.total))
      updateProgress({ naming: { ...progress.naming, [id]: { correct, total } } });
  };
  const namingResult = (id: NamingId): string | null => {
    const best = progress.naming?.[id];
    return best ? resultLabel(best.correct, best.total) : null;
  };

  /** "6 af 8 rétt", or "Lokið" for a level finished before counts were kept. */
  const levelResult = (level: LevelNumber): string | null => {
    if (!progress[`level${level}Completed`]) return null;
    return resultLabel(progress[`level${level}Correct`], progress[`level${level}Total`]);
  };

  // Every section screen opens with its own SectionBar and carries no game header.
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
  if (activeLevel === 'build') {
    return <StructureFromNameChallenge onBack={toMenu} onComplete={recordBuild} />;
  }
  if (activeLevel === 'chain') {
    return (
      <main className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 px-3 py-4 sm:p-4 phone:pt-2">
        <ChainScreen onComplete={recordChain} onBack={toMenu} />
      </main>
    );
  }

  if (activeLevel === 'forms') {
    return (
      <main className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 px-3 py-4 sm:p-4 phone:pt-2">
        <FormsScreen onComplete={(c, n) => recordNaming('forms', c, n)} onBack={toMenu} />
      </main>
    );
  }

  if (activeLevel === 'structure') {
    return (
      <main className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 px-3 py-4 sm:p-4 phone:pt-2">
        <StructureScreen onComplete={(c, n) => recordNaming('structure', c, n)} onBack={toMenu} />
      </main>
    );
  }

  if (activeLevel in PRACTICES) {
    const id = activeLevel as PracticeId;
    return (
      <main className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 px-3 py-4 sm:p-4 phone:pt-2">
        <NamePracticeScreen
          practice={PRACTICES[id]}
          onComplete={(c, n) => recordNaming(id, c, n)}
          onBack={toMenu}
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
    progress.buildTotal !== undefined ||
    progress.chainTotal !== undefined ||
    Object.keys(progress.naming ?? {}).length > 0;

  // The menu, in the order every game's menu has (docs/game-ux-standard.md): one sentence,
  // the cards (the levels, then the practices beside them), why it matters and the
  // course line, then the way to start over. What a name is made of, which used to stand
  // above the cards with a table of prefixes under them, opens part 1 instead.
  // Year 2: Teal/Cyan theme.
  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100">
      <Header variant="game" backHref={gamesList} gameTitle="Lífræn nafnagift" />
      <div className="min-h-screen p-4 md:p-8">
        <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-2xl p-4 sm:p-6 md:p-8 phone:p-3">
          <p className={`text-center text-warm-600 ${fromYear3 ? 'mb-2' : 'mb-8 phone:mb-3'}`}>
            Lærðu IUPAC-nafnakerfið fyrir lífrænar sameindir
          </p>
          {fromYear3 && (
            <p
              data-course-sections
              className="text-center text-sm font-semibold text-teal-800 mb-8 phone:mb-3"
            >
              {YEAR_3_SECTIONS}
            </p>
          )}

          {/* The cards are too many to read as one list, so they stand under headings
              (Siggi, 2026-12-25): what is only carbon and hydrogen, then what has a group, and
              last what a third-year elective adds. */}
          <CoreParts titles={fromYear3 ? CORE_YEAR_3 : CORE}>
            <MenuPart id="vetniskolefni" title="Vetniskolefni">
              <MenuCard
                tone={1}
                icon="📚"
                data-level-card="level1"
                onClick={() => open('level1')}
                title={LEVEL1_TITLE}
                description="Forskeytið segir til um fjölda kolefna og viðskeytið um tegund tengja. Prófaðu það á keðju og svaraðu svo tíu spurningum."
                result={levelResult(1)}
              />
              <MenuCard
                tone={2}
                icon="🏷️"
                data-level-card="level2"
                onClick={() => open('level2')}
                title={LEVEL2_TITLE}
                description="Nefndu fimmtán teiknaðar sameindir: settu nafnið saman úr hlutum eða skrifaðu það."
                result={levelResult(2)}
              />

              {/* A practice stands beside the level it exercises (Siggi, 2026-12-24), so the
                hydrocarbon practices follow part 2 and the ones on virknihópar follow part 3.
                First the other direction of part 2, from a name to the chain. */}
              <MenuCard
                tone="aefing"
                icon="🧩"
                data-level-card="build"
                onClick={() => open('build')}
                title={BUILD_TITLE}
                subtitle="Úr nafni í byggingu"
                description="Lestu nafnið og byggðu keðjuna: réttan fjölda kolefna og tví- eða þrítengi á réttum stað."
                result={
                  progress.buildTotal !== undefined
                    ? resultLabel(progress.buildCorrect ?? 0, progress.buildTotal)
                    : null
                }
              />

              {/* Part 2 draws every chain straight, so the longest chain never has to be found.
                Here it does. */}
              <MenuCard
                tone="aefing"
                icon="🔗"
                data-level-card="chain"
                onClick={() => open('chain')}
                title={CHAIN_TITLE}
                subtitle="Greinóttir alkanar"
                description="Finndu lengstu keðjuna þó að hún beygi fyrir horn, númeraðu hana frá réttum enda og settu nafnið saman."
                result={
                  progress.chainTotal !== undefined
                    ? resultLabel(progress.chainCorrect ?? 0, progress.chainTotal)
                    : null
                }
              />

              {/* What the class's naming booklet teaches of hydrocarbons beyond one kind of side
                group: each molecule is drawn as lines, and its name is built part by part. */}
              <MenuCard
                tone="aefing"
                icon="🔤"
                data-level-card="groups"
                onClick={() => open('groups')}
                title={PRACTICES.groups.title}
                subtitle="Stafrófsröð í nafninu"
                description="Finndu lengstu keðjuna, númeraðu hana og teldu hliðarhópana upp í stafrófsröð í nafninu."
                result={namingResult('groups')}
              />
              <MenuCard
                tone="aefing"
                icon="⭕"
                data-level-card="rings"
                onClick={() => open('rings')}
                title={PRACTICES.rings.title}
                subtitle="Hringur eða keðja?"
                description="Ræður hringurinn eða keðjan nafninu? Merktu kolefnin, númeraðu þau og settu nafnið saman."
                result={namingResult('rings')}
              />
              <MenuCard
                tone="aefing"
                icon="⛓️"
                data-level-card="bonds"
                onClick={() => open('bonds')}
                title={PRACTICES.bonds.title}
                subtitle="Hvar er tengið?"
                description="Finndu lengstu keðjuna sem tvítengið er í, númeraðu hana þannig að tengið fái lægstu tölu og settu nafnið saman."
                result={namingResult('bonds')}
              />
              <MenuCard
                tone="aefing"
                icon="🔘"
                data-level-card="benzene"
                onClick={() => open('benzene')}
                title={PRACTICES.benzene.title}
                subtitle="Bensen og fenýl"
                description="Hringur með hring teiknuðum inni í er bensenhringur. Nefndu sameindir þar sem hann ræður nafninu og þar sem hann er hliðarhópur."
                result={namingResult('benzene')}
              />
            </MenuPart>

            <MenuPart id="virknihopar" title="Virknihópar">
              <MenuCard
                tone={3}
                icon="⚙️"
                data-level-card="level3"
                onClick={() => open('level3')}
                title={LEVEL3_TITLE}
                description="Fimm virknihópar, nöfn þeirra og formúlur. Eter, amín og amíð fylgja sem ítarefni, ásamt cis og trans."
                result={levelResult(3)}
              />

              {/* The booklet's five families with oxygen, drawn and named as the hydrocarbons
                above: the group the name ends on decides the numbering. */}
              <MenuCard
                tone="aefing"
                icon="🧴"
                data-level-card="alcohols"
                onClick={() => open('alcohols')}
                title={PRACTICES.alcohols.title}
                subtitle="OH-hópur og C=O"
                description="Finndu keðjuna sem OH-hópurinn eða C=O er á, númeraðu hana þannig að hópurinn fái lægstu tölu og veldu endinguna: -ól, -al eða -on."
                result={namingResult('alcohols')}
              />
              <MenuCard
                tone="aefing"
                icon="🍋"
                data-level-card="acids"
                onClick={() => open('acids')}
                title={PRACTICES.acids.title}
                subtitle="Endingarnar -sýra og -at"
                description="Kolefnið í COOH er númer 1 og nafnið endar á -sýra. Í ester stendur hópurinn hinum megin við súrefnið fremst í nafninu, sem endar á -at."
                result={namingResult('acids')}
              />
              <PaperCard onClick={() => open('blad')} />
            </MenuPart>

            {/* What the third-year elective adds in its first two weeks. It stands last and under
              the course's name, so that a second-year student sees where their own part ends. */}
            <MenuPart id="framhald" title="Framhald í EFNA3LÍ05">
              <MenuCard
                tone="aefing"
                icon="🌿"
                data-level-card="halogens"
                onClick={() => open('halogens')}
                title={PRACTICES.halogens.title}
                subtitle="Klór, bróm, ísóprópýl og tert-bútýl"
                description="Halógenatóm er hliðarhópur eins og metýl. Nefndu sameindir með halógenum og hliðarhópum sem eru sjálfir greinóttir."
                result={namingResult('halogens')}
              />
              <MenuCard
                tone="aefing"
                icon="🐟"
                data-level-card="amines"
                onClick={() => open('amines')}
                title={PRACTICES.amines.title}
                subtitle="Súrefni í keðju og nituratóm"
                description="Nefndu etera með -oxý- og veldu endinguna -amín eða -amíð. Hópur á nituratóminu fær N í stað tölu."
                result={namingResult('amines')}
              />
              <MenuCard
                tone="aefing"
                icon="↔️"
                data-level-card="forms"
                onClick={() => open('forms')}
                title={FORMS_TITLE}
                subtitle="Rúmhverfur við tvítengi og á hring"
                description="Hvaða efni eiga sér tvær hverfur? Þekktu cis og trans á teikningu og finndu hvor hópurinn hefur forgang þegar þau orð duga ekki."
                result={namingResult('forms')}
              />
              <MenuCard
                tone="aefing"
                icon="🏗️"
                data-level-card="structure"
                onClick={() => open('structure')}
                title={STRUCTURE_TITLE}
                subtitle="Lestu nafnið og byggðu sameindina"
                description="Veldu keðju eða hring og fjölda kolefna. Hengdu svo hópana á kolefnin sem tölurnar í nafninu vísa á."
                result={namingResult('structure')}
              />
            </MenuPart>
          </CoreParts>

          {/* Why this matters + curriculum */}
          <div className="mt-6 bg-amber-50 p-4 rounded-lg border border-amber-200 phone:mt-4">
            <h2 className="font-semibold text-amber-800 mb-2">Af hverju lífræn nafnagift?</h2>
            <p className="text-sm text-amber-700">
              Lyfjaefnafræðingar, líftæknifræðingar og matvælafræðingar nota IUPAC-nöfn daglega.
              Rétt nafn segir til um byggingu sameindarinnar, svo að allir vita um hvaða efni er
              rætt.
            </p>
          </div>
          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> Lögmál Hess → <u>Lífræn nafnagift</u> → Hvarfhraði →
            Rafeindabygging → Oxun og afoxun → Lewis-myndir → VSEPR → Millisameindakraftar
          </div>
          <div className="mt-2 text-center text-xs text-warm-500">Kafli 20 — Efnafræði 2e</div>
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
