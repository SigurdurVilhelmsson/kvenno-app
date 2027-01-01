import { Fragment } from 'react';

import {
  CoreParts,
  ErrorBoundary,
  Header,
  MenuCard,
  MenuReset,
  MoreGamesLink,
  resultLabel,
} from '@shared/components';
import { PaperCard } from '@shared/components/PaperTasks';
import { useScreen } from '@shared/hooks';
import { useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { BladScreen } from './components/BladScreen';
import { JonirILausn } from './components/JonirILausn';
import { KannaLeysni } from './components/KannaLeysni';
import { Lausnabekkur } from './components/Lausnabekkur';
import { Level0Electrolytes } from './components/Level0Electrolytes';
import { Level1 } from './components/Level1';
import { Level2 } from './components/Level2';
import { Level3 } from './components/Level3';
import { NaermyndElectrolytes } from './components/NaermyndElectrolytes';
import { KANNA_LEYSNI_TITLE } from './components/SolubilityExplorer';
import { JONIR_TITLE } from './data/jonir';
import { LAUSNABEKKUR_TITLE } from './data/lausnabekkur';

/** Every screen: the menu, and the sections by the names their addresses carry. */
const SCREENS = [
  'menu',
  'naermynd',
  'level0',
  'level1',
  'kannaleysni',
  'level2',
  'level3',
  'jonir',
  'lausnabekkur',
  'blad',
] as const;
type Screen = (typeof SCREENS)[number];

/**
 * What the game remembers: which levels are done, and the best count of right
 * answers in each. There is no score — points were dropped from every level
 * (mobile-pass decisions 1 (b) and 58 (b)), and a hint never changes a count.
 *
 * Part 1 keeps no count: every challenge ends at the right concentration, so
 * it reports completion. Progress saved before counts were kept carries
 * `levelNScore` in points and no `levelNCorrect`; those levels show as done
 * with no count, rather than reading old points as a number of right answers.
 *
 * Lausnatilraunin is not a level: it keeps the best count of its run and is
 * never marked done, so the menu's way on does not wait for it.
 *
 * Kanna leysni, the page in front of part 2, counts nothing: it is done or not.
 */
interface Progress {
  level0Completed: boolean;
  level0Correct?: number;
  level0Total?: number;
  level1Completed: boolean;
  kannaLeysniCompleted?: boolean;
  level2Completed: boolean;
  level2Correct?: number;
  level2Total?: number;
  level3Completed: boolean;
  level3Correct?: number;
  level3Total?: number;
  /** Jónir í lausn, the practice after part 3 (2026-12-30): its best run. */
  jonirCorrect?: number;
  jonirTotal?: number;
  lausnabekkurCorrect?: number;
  lausnabekkurTotal?: number;
}

type Level = 0 | 1 | 2 | 3;
type CountedLevel = 0 | 2 | 3;

const LEVELS: Level[] = [0, 1, 2, 3];
const LEVEL_ICONS = { 1: '💧', 2: '🤔', 3: '📐' } as const;
/** The menu cards of parts 1 to 3: the name, the line under it and the longer line. */
const LEVEL_TEXT = {
  1: {
    name: '1. Styrkur lausnar',
    description: 'Stilltu styrkinn í bikarglasi, án útreikninga',
    details: 'Bættu við efni eða vatni og sjáðu hvað verður um styrkinn.',
  },
  2: {
    name: '2. Hvað breytir styrk og leysni?',
    description: 'Hvað verður um styrkinn og leysnina?',
    details:
      'Vatni er bætt við, lausnum blandað saman eða hitanum breytt. Þú velur svar og færð skýringu.',
  },
  3: {
    name: '3. Reikna styrk og þynningu',
    description: 'Reiknaðu styrk, massa og rúmmál',
    details:
      'Mólstyrkur, þynning, massaprósenta og mólhlutfall, með formúlukorti til hliðar. Eitt dæmi í ppm eða ppb fylgir sem ítarefni.',
  },
} as const;

const DEFAULT_PROGRESS: Progress = {
  level0Completed: false,
  level1Completed: false,
  level2Completed: false,
  level3Completed: false,
};

/** The parts to take first in EFNA2MH03, from the list Siggi approved (2026-12-31). */
const CORE = ['Rafkleyfi', '3. Reikna styrk og þynningu', 'Jónir í lausn'];

function App() {
  const [screen, setScreen] = useScreen<Screen>('menu', SCREENS);
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'lausnirProgress',
    DEFAULT_PROGRESS
  );

  // Each screen replaces the one before it in place, so the scroll position
  // would carry over: a student who scrolled down the menu to a level card
  // would start that level a screen or more below its top. Every screen starts
  // at the top, at every width (`anyWidth`), and its heading takes focus: the
  // button that caused the swap has unmounted. Back on the menu, a phone
  // reveals the first level not yet done (Rafkleyfi once all are done), and focus
  // goes to it at every width. Kanna leysni comes before part 2 for a student
  // who has done neither; one who finished part 2 before the page had a card
  // is not sent back to it.
  const nextLevel = LEVELS.find((level) => !progress[`level${level}Completed`]) ?? 0;
  const nextCard = nextLevel === 2 && !progress.kannaLeysniCompleted ? 'kannaleysni' : nextLevel;
  useScreenTop(screen, {
    anyWidth: true,
    target: () =>
      screen === 'menu' ? document.querySelector(`[data-level-card="${nextCard}"]`) : null,
  });

  const backToMenu = () => setScreen('menu');

  /** A counted level is recorded as its result screen opens; the best run is kept. */
  const recordCount = (level: CountedLevel, correct: number, total: number) => {
    const key = `level${level}` as const;
    // A count out of another total (a set of another length) is not comparable.
    const best = progress[`${key}Total`] === total ? (progress[`${key}Correct`] ?? 0) : 0;
    updateProgress({
      [`${key}Completed`]: true,
      [`${key}Correct`]: Math.max(best, correct),
      [`${key}Total`]: total,
    } as Partial<Progress>);
  };

  /** "6 af 8 rétt", or "Lokið" for part 1 and for a level finished before counts were kept. */
  const levelResult = (level: Level): string | null => {
    if (!progress[`level${level}Completed`]) return null;
    if (level === 1) return resultLabel();
    return resultLabel(progress[`level${level}Correct`], progress[`level${level}Total`]);
  };

  /** The bench's result is recorded as it opens; the best run is kept. */
  const recordBench = (correct: number, total: number) => {
    const best = progress.lausnabekkurTotal === total ? (progress.lausnabekkurCorrect ?? 0) : 0;
    updateProgress({ lausnabekkurCorrect: Math.max(best, correct), lausnabekkurTotal: total });
  };

  const recordJonir = (correct: number, total: number) => {
    const best = progress.jonirTotal === total ? (progress.jonirCorrect ?? 0) : 0;
    updateProgress({ jonirCorrect: Math.max(best, correct), jonirTotal: total });
  };

  const anyProgress =
    LEVELS.some((level) => progress[`level${level}Completed`]) ||
    !!progress.kannaLeysniCompleted ||
    progress.jonirTotal !== undefined ||
    progress.lausnabekkurTotal !== undefined;

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white">
      {/* The site header is the menu's. A section screen has one bar, its
          `SectionBar`, and so one way back; it also starts at the top of the
          window, which is part of what lets a laptop show a verdict and its
          action row without scrolling. */}
      {screen === 'menu' && (
        <Header variant="game" backHref="/efnafraedi/1-ar/games/" gameTitle="Lausnir" />
      )}

      <main
        className={`container mx-auto px-4 py-4 phone:py-3 ${screen === 'menu' ? 'sm:py-8' : ''}`}
      >
        {/* The menu, in the order every game's menu has (docs/game-ux-standard.md):
            one sentence, Nærmynd, Rafkleyfi, the three parts with Kanna leysni in
            front of part 2, the lab's bench, why it matters, where it sits, the reset
            link. */}
        {screen === 'menu' && (
          <div className="mx-auto max-w-2xl">
            <p className="mb-8 text-center text-warm-600 phone:sr-only">
              Lærðu um mólstyrk, þynningu og lausnir
            </p>

            <CoreParts titles={CORE}>
              <div className="space-y-4 phone:space-y-3">
                {/* Nærmynd: the particles behind Rafkleyfi's three bulbs. Nothing in
                  it is graded or stored. */}
                <MenuCard
                  tone="naermynd"
                  data-level-card="naermynd"
                  onClick={() => setScreen('naermynd')}
                  title="Nærmynd"
                  subtitle="Sjáðu jónirnar í natríumklóríði, ediksýru og glúkósa, eind fyrir eind, og hvers vegna peran logar skært, dauft eða alls ekki."
                />

                {/* Rafkleyfi (book ch. 11): what a solute becomes in water, before its amount is
                  asked for. A practice, not a numbered part (Siggi, 2026-12-28). */}
                <MenuCard
                  tone="aefing"
                  icon="💡"
                  data-level-card={0}
                  onClick={() => setScreen('level0')}
                  title="Rafkleyfi"
                  subtitle="Hvað verður um efnið þegar það leysist upp og leiðir lausnin rafstraum?"
                  description="Sterkur rafkleyfi, veikur rafkleyfi, órafkleyft efni"
                  result={levelResult(0)}
                />

                {([1, 2, 3] as const).map((level) => (
                  <Fragment key={level}>
                    {/* Kanna leysni: the solubility curves part 2's temperature
                      questions are read off, as a page to try things on. A card
                      of its own since 2026-12-24 (Siggi); nothing in it is
                      graded, so it shows `Lokið`. */}
                    {level === 2 && (
                      <MenuCard
                        tone="kanna"
                        data-level-card="kannaleysni"
                        onClick={() => setScreen('kannaleysni')}
                        title={KANNA_LEYSNI_TITLE}
                        subtitle="Sjáðu hvernig hiti breytir leysni fastra efna og lofttegunda."
                        result={progress.kannaLeysniCompleted ? resultLabel() : null}
                      />
                    )}
                    <MenuCard
                      tone={level}
                      icon={LEVEL_ICONS[level]}
                      data-level-card={level}
                      onClick={() => setScreen(`level${level}`)}
                      title={LEVEL_TEXT[level].name}
                      subtitle={LEVEL_TEXT[level].description}
                      description={LEVEL_TEXT[level].details}
                      result={levelResult(level)}
                    />
                  </Fragment>
                ))}

                {/* After part 3: the molarity of a salt is known, and here that of its ions. */}
                <MenuCard
                  tone="aefing"
                  icon="🧂"
                  data-level-card="jonir"
                  onClick={() => setScreen('jonir')}
                  title={JONIR_TITLE}
                  subtitle="Hve margar jónir koma úr saltinu og hver er styrkur þeirra?"
                  result={
                    progress.jonirTotal !== undefined
                      ? resultLabel(progress.jonirCorrect, progress.jonirTotal)
                      : null
                  }
                />

                <PaperCard onClick={() => setScreen('blad')} />

                {/* The bench for the class lab Blöndun lausna (April). Not a level:
                  it is never marked done. */}
                <MenuCard
                  tone="tilraun"
                  data-level-card="lausnabekkur"
                  onClick={() => setScreen('lausnabekkur')}
                  title={LAUSNABEKKUR_TITLE}
                  subtitle="Verkleg æfing: Blöndun lausna"
                  description="Æfðu þig fyrir tilraunina: búðu til 0,1 M lausn úr föstu salti í mæliflösku, taktu svo hluta af henni með pípettu og þynntu upp í 250 mL."
                  result={
                    progress.lausnabekkurTotal !== undefined
                      ? resultLabel(progress.lausnabekkurCorrect, progress.lausnabekkurTotal)
                      : null
                  }
                />
              </div>
            </CoreParts>

            <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4">
              <h2 className="mb-2 font-semibold text-amber-800">Af hverju lausnir?</h2>
              <p className="text-sm text-amber-700">
                Læknar og hjúkrunarfræðingar reikna styrk lyfjalausna fyrir sjúklinga.
                Hafefnafræðingar mæla styrk mengunarefna í vatni. Rétt reiknaður styrkur getur
                bjargað mannslífi.
              </p>
            </div>
            <div className="mt-3 text-center text-xs text-warm-500">
              <strong>Námsleiðin:</strong> Einingagreining → Lotukerfið → Nafnakerfið → Stilla
              efnajöfnur → Mólhugtakið → Reynsluformúlur → Takmarkandi hvarfefni → Útfellingarhvörf
              → <u>Lausnir</u> → Einingakeðjan
            </div>
            <div className="mt-2 text-center text-xs text-warm-500">
              Kaflar 3 og 11 — Efnafræði 2e
            </div>
            <MoreGamesLink href="/efnafraedi/1-ar/games/" />

            {anyProgress && (
              <div className="mt-6 flex justify-center">
                <MenuReset onReset={resetProgress} />
              </div>
            )}
          </div>
        )}

        {screen === 'blad' && <BladScreen onBack={backToMenu} />}

        {screen === 'naermynd' && <NaermyndElectrolytes onBack={backToMenu} />}

        {screen === 'level0' && (
          <Level0Electrolytes
            onComplete={(correct, total) => recordCount(0, correct, total)}
            onBack={backToMenu}
          />
        )}

        {screen === 'level1' && (
          <Level1
            onComplete={() => updateProgress({ level1Completed: true })}
            onBack={backToMenu}
          />
        )}

        {/* `Byrja` marks the page done and opens part 2, the practice it stands
            in front of. */}
        {screen === 'kannaleysni' && (
          <KannaLeysni
            onComplete={() => {
              updateProgress({ kannaLeysniCompleted: true });
              setScreen('level2');
            }}
            onBack={backToMenu}
          />
        )}

        {screen === 'level2' && (
          <Level2
            onComplete={(correct, total) => recordCount(2, correct, total)}
            onBack={backToMenu}
          />
        )}

        {screen === 'level3' && (
          <Level3
            onComplete={(correct, total) => recordCount(3, correct, total)}
            onBack={backToMenu}
          />
        )}

        {screen === 'jonir' && <JonirILausn onComplete={recordJonir} onBack={backToMenu} />}

        {screen === 'lausnabekkur' && <Lausnabekkur onComplete={recordBench} onBack={backToMenu} />}
      </main>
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
