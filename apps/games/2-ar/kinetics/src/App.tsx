import {
  CoreParts,
  bestCorrect,
  ErrorBoundary,
  Header,
  MenuCard,
  MenuProgress,
  MoreGamesLink,
  resultLabel,
} from '@shared/components';
import { useScreen } from '@shared/hooks';
import { useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { BladScreen } from './components/BladScreen';
import { ARRHENIUS_TITLE, HEILDUN_TITLE, HeildunScreen } from './components/HeildunScreen';
import { HRADABEKKUR_TITLE, Hradabekkur } from './components/Hradabekkur';
import { LEVEL1_TITLE, Level1 } from './components/Level1';
import { LEVEL2_TITLE, Level2 } from './components/Level2';
import { LEVEL3_TITLE, Level3 } from './components/Level3';
import { NaermyndScreen } from './components/NaermyndScreen';
import { OrkuritScreen } from './components/OrkuritScreen';
import { BLAD_TITLE } from './data/bladaverkefni';
import { ORKURIT_TITLE } from './data/orkurit';

type LevelNumber = 1 | 2 | 3;
/** Every screen: the menu, and the sections by the names their addresses carry. */
const SCREENS = [
  'menu',
  'naermynd',
  'arrhenius',
  'heildun',
  'orkurit',
  'blad',
  'hradabekkur',
  'level1',
  'level2',
  'level3',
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
 * The practices beside the levels, Arrheniusarjafnan, Orkurit með mörgum skrefum and Heildað
 * hraðalögmál, keep their best counts too. They are not levels, so they are not part of "N af 3 hlutum lokið". The first and
 * the last were one practice of ten items until 2026-12-30; a count saved then stands on Heildað hraðalögmál
 * until its next run. Nor is Hraðatilraunin, the bench for the class lab
 * Tilraun 2: it completes nothing, and the menu shows only its best run.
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
  arrheniusCorrect?: number;
  arrheniusTotal?: number;
  heildunCorrect?: number;
  heildunTotal?: number;
  orkuritCorrect?: number;
  orkuritTotal?: number;
  hradabekkurCorrect?: number;
  hradabekkurTotal?: number;
}

const DEFAULT_PROGRESS: Progress = {
  level1Completed: false,
  level2Completed: false,
  level3Completed: false,
};

/** The parts to take first in EFNA2EH05, from the list Siggi approved (2026-12-31). */
const CORE = [
  '2. Hraðalögmál',
  'Arrheniusarjafnan',
  '3. Hvarfgangur',
  'Orkurit með mörgum skrefum',
];

function App() {
  const [activeLevel, setActiveLevel] = useScreen<ActiveLevel>('menu', SCREENS);
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'kinetics-progress',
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
      [`${key}Correct`]: Math.max(progress[`${key}Correct`] ?? 0, correct),
      [`${key}Total`]: total,
    } as Partial<Progress>);
  };

  /** "5 af 6 rétt", or "Lokið" for a level finished before counts were kept. */
  const levelResult = (level: LevelNumber): string | null => {
    if (!progress[`level${level}Completed`]) return null;
    return resultLabel(progress[`level${level}Correct`], progress[`level${level}Total`]);
  };

  // Render active level
  if (activeLevel === 'arrhenius' || activeLevel === 'heildun') {
    const part = activeLevel;
    return (
      <HeildunScreen
        key={part}
        part={part}
        onBack={toMenu}
        onComplete={(correct, total) =>
          updateProgress({
            [`${part}Correct`]: bestCorrect(
              progress[`${part}Correct`],
              progress[`${part}Total`],
              correct,
              total
            ),
            [`${part}Total`]: total,
          } as Partial<Progress>)
        }
      />
    );
  }
  if (activeLevel === 'orkurit') {
    return (
      <OrkuritScreen
        onBack={toMenu}
        onComplete={(correct, total) =>
          updateProgress({
            orkuritCorrect: bestCorrect(
              progress.orkuritCorrect,
              progress.orkuritTotal,
              correct,
              total
            ),
            orkuritTotal: total,
          })
        }
      />
    );
  }
  if (activeLevel === 'blad') return <BladScreen onBack={toMenu} />;
  if (activeLevel === 'naermynd') {
    return <NaermyndScreen onBack={toMenu} />;
  }
  // The bench for the class lab Tilraun 2, Hraði efnahvarfa. It opens with its own SectionBar
  // and brings no page frame of its own, so the frame is here.
  if (activeLevel === 'hradabekkur') {
    return (
      <main className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 px-3 py-4 sm:p-4 phone:pt-2">
        <Hradabekkur
          onBack={toMenu}
          onComplete={(correct, total) =>
            updateProgress({
              hradabekkurCorrect: Math.max(progress.hradabekkurCorrect ?? 0, correct),
              hradabekkurTotal: total,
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
    return <Level3 onBack={toMenu} onComplete={(c, t) => recordLevel(3, c, t)} />;
  }

  // Main menu
  const levelsCompleted = [
    progress.level1Completed,
    progress.level2Completed,
    progress.level3Completed,
  ].filter(Boolean).length;
  const anyProgress =
    levelsCompleted > 0 ||
    progress.arrheniusTotal !== undefined ||
    progress.heildunTotal !== undefined ||
    progress.orkuritTotal !== undefined ||
    progress.hradabekkurTotal !== undefined;

  // The menu, in the order every game's menu has (docs/game-ux-standard.md): one sentence, the
  // cards (the parts, with the practice on activation energy after the rate laws, then the class
  // lab, then the Ítarefni: Nærmynd on half-life and the practice it prepares for), why it matters and the course line, then the way to start over. What
  // a rate is, which used to stand above the cards, opens part 1 instead. Year 2: Teal/Cyan theme.
  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100">
      <Header variant="game" backHref="/efnafraedi/2-ar/games/" gameTitle="Hvarfhraði" />
      <div className="min-h-screen flex items-center justify-center p-4 md:p-8">
        <div className="max-w-3xl w-full mx-auto bg-white rounded-2xl shadow-2xl p-4 sm:p-6 md:p-8 phone:p-3">
          <p className="text-center text-warm-600 mb-8 phone:mb-3">
            Lærðu um hraða efnahvarfa, hraðalögmál og hvarfgang
          </p>

          <CoreParts titles={CORE}>
            <div className="space-y-4 phone:space-y-3">
              <MenuCard
                tone={1}
                icon="🌡️"
                data-level-card="1"
                onClick={() => setActiveLevel('level1')}
                title={LEVEL1_TITLE}
                subtitle="Styrkur, hitastig, hvatar og yfirborð"
                description="Sjáðu hvernig hver þáttur breytir hraðanum."
                result={levelResult(1)}
              />

              <MenuCard
                tone={2}
                icon="📊"
                data-level-card="2"
                onClick={() => setActiveLevel('level2')}
                title={LEVEL2_TITLE}
                description="Notaðu gögn til að finna stig efnahvarfsins og hraðafastann."
                result={levelResult(2)}
              />

              {/* Not a level: the activation energy from k at two temperatures. Its best count shows
                on the card and counts toward nothing else. */}
              <MenuCard
                tone="aefing"
                icon="📈"
                data-level-card="arrhenius"
                onClick={() => setActiveLevel('arrhenius')}
                title={ARRHENIUS_TITLE}
                description="Finndu virkjunarorku út frá hraðaföstum við tvö hitastig."
                result={
                  progress.arrheniusTotal !== undefined
                    ? resultLabel(progress.arrheniusCorrect, progress.arrheniusTotal)
                    : null
                }
              />

              <MenuCard
                tone={3}
                icon="⚙️"
                data-level-card="3"
                onClick={() => setActiveLevel('level3')}
                title={LEVEL3_TITLE}
                subtitle="Grunnskref og hraðatakmarkandi skref"
                description="Greindu hvarfganga, sameindatölu og milliefni."
                result={levelResult(3)}
              />

              {/* The energy profile of a reaction in several steps, which the weekly plan and the
                class work ask for (2026-12-30). Counts toward nothing else. */}
              <MenuCard
                tone="aefing"
                icon="⛰️"
                data-level-card="orkurit"
                onClick={() => setActiveLevel('orkurit')}
                title={ORKURIT_TITLE}
                description="Lestu skref, milliefni, virkjunarorku og ΔH af orkuriti."
                result={
                  progress.orkuritTotal !== undefined
                    ? resultLabel(progress.orkuritCorrect, progress.orkuritTotal)
                    : null
                }
              />

              {/* A sample (2026-12-31): tasks solved on paper and compared with a model answer. It
                has no count and saves none. */}
              <MenuCard
                tone="aefing"
                icon="📝"
                data-level-card="blad"
                onClick={() => setActiveLevel('blad')}
                title={BLAD_TITLE}
                subtitle="Þú þarft blað, blýant og reiknivél"
                description="Reiknaðu, teiknaðu og útskýrðu eins og á prófi. Berðu svo blaðið saman við lausn."
              />

              {/* The bench for the class lab Tilraun 2, Hraði efnahvarfa (February). Not a level:
                it is never marked done and counts toward nothing. */}
              <MenuCard
                tone="tilraun"
                data-level-card="hradabekkur"
                onClick={() => setActiveLevel('hradabekkur')}
                title={HRADABEKKUR_TITLE}
                subtitle="Tilraun 2: Hraði efnahvarfa"
                description="Æfðu þig fyrir tilraunina: helltu Na₂S₂O₃ og saltsýru saman, taktu tímann þar til krossinn hverfur og finndu hraðalögmálið og hraðafastann."
                result={
                  progress.hradabekkurTotal !== undefined
                    ? resultLabel(progress.hradabekkurCorrect, progress.hradabekkurTotal)
                    : null
                }
              />

              {/* Beyond the course, which skips integrated rate laws and half-life (Siggi,
                2026-12-30): Nærmynd shows half-life particle by particle and is never marked
                done; the practice after it works it out. */}
              <MenuCard
                tone="naermynd"
                extra
                data-level-card="naermynd"
                onClick={() => setActiveLevel('naermynd')}
                title="Nærmynd"
                description="Sjáðu helmingunartíma: fyrsta stigs hvarf helmingast aftur og aftur, núllta stigs hvarf klárast."
              />
              <MenuCard
                tone="aefing"
                icon="📉"
                extra
                data-level-card="heildun"
                onClick={() => setActiveLevel('heildun')}
                title={HEILDUN_TITLE}
                description="Reiknaðu [A] eftir tímann t og helmingunartíma."
                result={
                  progress.heildunTotal !== undefined
                    ? resultLabel(progress.heildunCorrect, progress.heildunTotal)
                    : null
                }
              />
            </div>
          </CoreParts>

          {/* Formula reference */}
          <div className="mt-6 bg-warm-50 p-4 rounded-xl phone:mt-4">
            <h2 className="font-semibold text-warm-700 mb-2">📐 Helstu formúlur</h2>
            <div className="font-mono text-sm space-y-2 text-warm-600">
              <p>
                <strong>Meðalhraði:</strong> hraði = −Δ[hvarfefni]/Δt = +Δ[myndefni]/Δt
              </p>
              <p>
                <strong>Hraðalögmál:</strong> hraði = k[A]<sup>m</sup>[B]<sup>n</sup>
              </p>
              <p>
                <strong>Stig efnahvarfs:</strong> m + n = heildarstig
              </p>
              <p>
                <strong>Arrheniusarjafnan:</strong> k = Ae
                <sup>
                  −E<sub>a</sub>/RT
                </sup>
              </p>
            </div>
          </div>

          {/* Why this matters + curriculum */}
          <div className="mt-6 bg-amber-50 p-4 rounded-lg border border-amber-200">
            <h2 className="font-semibold text-amber-800 mb-2">Af hverju hvarfhraði?</h2>
            <p className="text-sm text-amber-700">
              Hvarfhraði ræður hversu hratt lyf virka, hversu lengi matvæli geymast og hversu hratt
              járn ryðgar. Sá sem skilur hvað ræður hraðanum getur stýrt efnahvörfum.
            </p>
          </div>
          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> Lögmál Hess → Lífræn nafnagift → <u>Hvarfhraði</u> →
            Rafeindabygging → Oxun og afoxun → Lewis-myndir → VSEPR → Millisameindakraftar
          </div>
          <div className="mt-2 text-center text-xs text-warm-500">Kafli 12 — Efnafræði 2e</div>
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
