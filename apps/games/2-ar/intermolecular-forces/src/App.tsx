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
import { FASAR_TITLE, FasarScreen } from './components/FasarScreen';
import { KANNA_TITLE, KannaScreen } from './components/KannaScreen';
import { LAUSNIR_TITLE, LausnirScreen } from './components/LausnirScreen';
import { Level1, LEVEL1_TITLE } from './components/Level1';
import { Level2, LEVEL2_TITLE } from './components/Level2';
import { Level3, LEVEL3_TITLE } from './components/Level3';
import { LEYSNI_TITLE, LeysniScreen } from './components/LeysniScreen';
import { NAERMYND_TITLE, NaermyndScreen } from './components/NaermyndScreen';
import { VetnistengiScreen } from './components/VetnistengiScreen';
import { VETNISTENGI_TITLE } from './data/vetnistengi';

type LevelNumber = 1 | 2 | 3;
/** Every screen: the menu, and the sections by the names their addresses carry. */
const SCREENS = [
  'menu',
  'kanna',
  'naermynd',
  'leysni',
  'vetnistengi',
  'fasar',
  'lausnir',
  'level1',
  'level2',
  'level3',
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
 *
 * The three practices beside the levels keep their best count too, and the two sets of
 * predictions (Kanna and the solubility ones), which cannot end wrong, only that they were
 * finished.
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
  kannaDone?: boolean;
  leysniDone?: boolean;
  vetnistengiCorrect?: number;
  vetnistengiTotal?: number;
  fasarCorrect?: number;
  fasarTotal?: number;
  lausnirCorrect?: number;
  lausnirTotal?: number;
}

const DEFAULT_PROGRESS: Progress = {
  level1Completed: false,
  level2Completed: false,
  level3Completed: false,
};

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
const CORE = ['1. Greina kraftana', '2. Raða eftir eiginleikum'];

function App() {
  const [activeLevel, setActiveLevel] = useScreen<ActiveLevel>('menu', SCREENS);
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'imf-progress',
    DEFAULT_PROGRESS
  );

  // Each screen replaces the one before it in place, so a section tapped from a scrolled-down
  // menu opened at that same offset. Every screen switch starts at the top, at any width,
  // with its heading focused, since the button that caused the switch has unmounted and
  // focus would otherwise fall to <body>. Back on the menu, a phone reveals the first level
  // not yet done, and focus moves to it at every width.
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

  /** "6 af 10 rétt", or "Lokið" for a level finished before counts were kept. */
  const levelResult = (level: LevelNumber): string | null => {
    if (!progress[`level${level}Completed`]) return null;
    return resultLabel(progress[`level${level}Correct`], progress[`level${level}Total`]);
  };

  if (activeLevel === 'blad') return <BladScreen onBack={toMenu} />;
  if (activeLevel === 'kanna') {
    return <KannaScreen onBack={toMenu} onComplete={() => updateProgress({ kannaDone: true })} />;
  }
  if (activeLevel === 'naermynd') {
    return <NaermyndScreen onBack={toMenu} />;
  }
  if (activeLevel === 'vetnistengi') {
    return (
      <VetnistengiScreen
        onBack={toMenu}
        onComplete={(correct, total) =>
          updateProgress({
            vetnistengiCorrect: best(
              progress.vetnistengiCorrect,
              progress.vetnistengiTotal,
              correct,
              total
            ),
            vetnistengiTotal: total,
          })
        }
      />
    );
  }
  if (activeLevel === 'leysni') {
    return <LeysniScreen onBack={toMenu} onComplete={() => updateProgress({ leysniDone: true })} />;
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
  if (activeLevel === 'fasar') {
    return (
      <FasarScreen
        onBack={toMenu}
        onComplete={(correct, total) =>
          updateProgress({
            fasarCorrect: best(progress.fasarCorrect, progress.fasarTotal, correct, total),
            fasarTotal: total,
          })
        }
      />
    );
  }
  if (activeLevel === 'lausnir') {
    return (
      <LausnirScreen
        onBack={toMenu}
        onComplete={(correct, total) =>
          updateProgress({
            lausnirCorrect: best(progress.lausnirCorrect, progress.lausnirTotal, correct, total),
            lausnirTotal: total,
          })
        }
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
    !!progress.kannaDone ||
    !!progress.leysniDone ||
    progress.vetnistengiTotal !== undefined ||
    progress.fasarTotal !== undefined ||
    progress.lausnirTotal !== undefined;

  // The menu, in the order every game's menu has (docs/game-ux-standard.md): one sentence, the
  // cards (Kanna, the parts with the hydrogen bond after the first, then what the forces explain:
  // vapour, phases, solubility and, as Ítarefni, colligative properties), the reference, why it
  // matters and the course line, then the way to start over. What the forces are, which used to
  // stand above the cards, opens part 1 instead.
  // Year 2: Teal/Cyan theme.
  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100">
      <Header variant="game" backHref="/efnafraedi/2-ar/games/" gameTitle="Millisameindakraftar" />
      <div className="min-h-screen p-3 sm:p-4 md:p-8 phone:p-3">
        <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-2xl p-4 sm:p-6 md:p-8 phone:p-3">
          <p className="text-center text-warm-600 mb-8 phone:mb-3 phone:text-sm">
            Lærðu að greina krafta milli sameinda og áhrif þeirra á eðliseiginleika
          </p>

          <CoreParts titles={CORE}>
            <div className="space-y-4 phone:space-y-3">
              {/* Kanna: five predictions on boiling points, before any force has a name. They
                cannot end wrong, so the card shows only that they were finished. */}
              <MenuCard
                tone="kanna"
                data-level-card="kanna"
                onClick={() => setActiveLevel('kanna')}
                title={KANNA_TITLE}
                subtitle="Suðumark: hvað heldur sameindum saman?"
                description="Fimm spár um suðumark, frá metani til vatns, áður en kraftarnir fá nöfn."
                result={progress.kannaDone ? resultLabel() : null}
              />

              <MenuCard
                tone={1}
                icon="🧲"
                data-level-card="1"
                onClick={() => setActiveLevel('level1')}
                title={LEVEL1_TITLE}
                description="Skoðaðu sameind og veldu alla krafta sem verka á milli hennar og annarra eins."
                result={levelResult(1)}
              />

              {/* Where a hydrogen bond acts between two drawn molecules (book ch. 10.1): part 1's
                third force, by its atoms. A best count shows on the card. */}
              <MenuCard
                tone="aefing"
                icon="🔗"
                data-level-card="vetnistengi"
                onClick={() => setActiveLevel('vetnistengi')}
                title={VETNISTENGI_TITLE}
                description="Merktu atómin tvö sem vetnistengi verkar á milli, í átta pörum sameinda."
                result={
                  progress.vetnistengiTotal !== undefined
                    ? resultLabel(progress.vetnistengiCorrect, progress.vetnistengiTotal)
                    : null
                }
              />

              <MenuCard
                tone={2}
                icon="📊"
                data-level-card="2"
                onClick={() => setActiveLevel('level2')}
                title={LEVEL2_TITLE}
                description="Raðaðu efnum eftir suðumarki, seigju o.fl."
                result={levelResult(2)}
              />

              <MenuCard
                tone={3}
                icon="🧠"
                data-level-card="3"
                onClick={() => setActiveLevel('level3')}
                title={LEVEL3_TITLE}
                description="Berðu saman tvö efni og veldu rökin sem skýra muninn á þeim."
                result={levelResult(3)}
              />

              {/* Nærmynd: the vapour above a liquid, molecule by molecule. Never marked done;
                nothing in it is graded. */}
              <MenuCard
                tone="naermynd"
                data-level-card="naermynd"
                onClick={() => setActiveLevel('naermynd')}
                title={NAERMYND_TITLE}
                description="Sjáðu gufuna yfir vatni og alkóhólum og hvað er í bólunum þegar vatn sýður."
              />

              {/* Phase changes, heating curves and phase diagrams (ch. 10.3 and 10.4). */}
              <MenuCard
                tone="aefing"
                icon="🌡️"
                data-level-card="fasar"
                onClick={() => setActiveLevel('fasar')}
                title={FASAR_TITLE}
                description="Hitunarferlar, bræðsluvermi og gufunarvermi, og hvernig fasarit er lesið."
                result={
                  progress.fasarTotal !== undefined
                    ? resultLabel(progress.fasarCorrect, progress.fasarTotal)
                    : null
                }
              />

              {/* Six predictions about what dissolves in what. They cannot end wrong, so the card
                shows only that they were finished. */}
              <MenuCard
                tone="kanna"
                data-level-card="leysni"
                onClick={() => setActiveLevel('leysni')}
                title={LEYSNI_TITLE}
                description="Spáðu hvort efni leysist í vatni eða hexani: líkt leysist í líku."
                result={progress.leysniDone ? resultLabel() : null}
              />

              <PaperCard onClick={() => setActiveLevel('blad')} />
              {/* Colligative properties (ch. 11.4), beyond the course, so the last card. */}
              <MenuCard
                tone="aefing"
                icon="🧂"
                data-level-card="lausnir"
                onClick={() => setActiveLevel('lausnir')}
                title={LAUSNIR_TITLE}
                extra
                description="Gufunarþrýstingur, suðumark, frostmark og flæðiþrýstingur lausna."
                result={
                  progress.lausnirTotal !== undefined
                    ? resultLabel(progress.lausnirCorrect, progress.lausnirTotal)
                    : null
                }
              />
            </div>
          </CoreParts>

          {/* The three forces, for reference */}
          <div className="mt-6 bg-warm-50 p-4 rounded-xl phone:mt-4">
            <h2 className="font-semibold text-warm-700 mb-3">📋 Tegundir millisameindakrafta</h2>
            <div className="space-y-2 text-sm">
              <div className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-3 p-2 bg-purple-50 rounded">
                <span className="font-bold text-purple-700 w-44 shrink-0">London</span>
                <span className="text-purple-600">
                  Milli allra sameinda. Þeir styrkjast með mólmassa og snertifleti sameindanna.
                </span>
              </div>
              <div className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-3 p-2 bg-blue-50 rounded">
                <span className="font-bold text-blue-700 w-44 shrink-0">Tvískauts-tvískauts</span>
                <span className="text-blue-600">
                  Milli skautaðra sameinda: jákvæður endi (δ+) dregst að neikvæðum enda (δ−).
                </span>
              </div>
              <div className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-3 p-2 bg-teal-50 rounded">
                <span className="font-bold text-teal-800 w-44 shrink-0">Vetnistengi</span>
                <span className="text-teal-700">
                  H bundið við N, O eða F dregst að N, O eða F í næstu sameind. Oftast sterkasti
                  krafturinn af þremur.
                </span>
              </div>
            </div>
          </div>

          {/* Why this matters + curriculum */}
          <div className="mt-6 bg-amber-50 p-4 rounded-lg border border-amber-200">
            <h2 className="font-semibold text-amber-800 mb-2">Af hverju millisameindakraftar?</h2>
            <p className="text-sm text-amber-700">
              Þeir skýra af hverju vatn er fljótandi við stofuhita en metan gas, af hverju gekkóar
              geta klifrað upp veggi og af hverju ís flýtur. Suðumark, seigja og leysni ráðast af
              þeim.
            </p>
          </div>
          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> Lögmál Hess → Lífræn nafnagift → Hvarfhraði →
            Rafeindabygging → Oxun og afoxun → Lewis-myndir → VSEPR → <u>Millisameindakraftar</u>
          </div>
          <div className="mt-2 text-center text-xs text-warm-500">Kafli 10 — Efnafræði 2e</div>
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
