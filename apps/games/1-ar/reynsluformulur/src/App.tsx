import { useCallback, useMemo } from 'react';

import {
  CoreParts,
  ErrorBoundary,
  Header,
  MenuCard,
  MenuReset,
  MoreGamesLink,
  bestCorrect,
  resultLabel,
} from '@shared/components';
import type { MenuCardTone } from '@shared/components';
import { PaperCard } from '@shared/components/PaperTasks';
import { useScreen } from '@shared/hooks';
import { useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { AefaScreen } from './components/AefaScreen';
import { BeitaScreen } from './components/BeitaScreen';
import { BladScreen } from './components/BladScreen';
import { KannaScreen } from './components/KannaScreen';
import { SkiljaScreen } from './components/SkiljaScreen';
import './styles.css';

/** Every screen: the menu, and the sections by the names their addresses carry. */
const SCREENS = ['menu', 'kanna', 'skilja', 'aefa', 'beita', 'blad'] as const;
type Screen = (typeof SCREENS)[number];
type Counted = 'aefa' | 'beita';

interface Progress {
  completed: Screen[];
  /** The best run of each counted phase, shown on its card as "N af M rétt". */
  aefaCorrect?: number;
  aefaTotal?: number;
  beitaCorrect?: number;
  beitaTotal?: number;
}

const PHASES: {
  id: Screen;
  name: string;
  description: string;
  tone: MenuCardTone;
  icon?: string;
}[] = [
  {
    id: 'kanna',
    name: 'Kanna',
    description: 'Magnesíum er brennt og vigtað. Hvað segir massinn um fjölda atóma?',
    tone: 'kanna',
  },
  {
    id: 'skilja',
    name: '1. Frá massa að formúlu',
    description: 'Fjögur skref, sýnd með einu efni: ryði.',
    tone: 1,
    icon: '💡',
  },
  {
    id: 'aefa',
    name: '2. Reikna reynsluformúlu',
    description: 'Reiknaðu formúluna út frá massanum, einn dálk í einu.',
    tone: 2,
    icon: '✏️',
  },
  {
    id: 'beita',
    name: '3. Sameindaformúla og bruni',
    description:
      'Finndu sameindaformúlu út frá mólmassa. Þrjú verkefni um brunagreiningu fylgja sem ítarefni.',
    tone: 3,
    icon: '🎯',
  },
];

/** The parts to take first in EFNA2MH03, from the list Siggi approved (2026-12-31). */
const CORE = ['1. Frá massa að formúlu', '2. Reikna reynsluformúlu', '3. Sameindaformúla og bruni'];

function App() {
  const [screen, setScreen] = useScreen<Screen>('menu', SCREENS);
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'reynsluformulur-progress',
    {
      completed: [],
    }
  );

  const completed = useMemo(() => progress.completed ?? [], [progress.completed]);

  // Kanna ends on Áfram and part 1 on Byrja, and each goes on to the phase
  // that follows it; they used to drop the student on the menu.
  const markCompleted = useCallback(
    (phase: Screen, next: Screen = 'menu') => {
      if (!completed.includes(phase)) updateProgress({ completed: [...completed, phase] });
      setScreen(next);
    },
    [completed, setScreen, updateProgress]
  );

  /** A counted phase is recorded as its result screen opens; the best run is kept, among
   *  runs over the same number of problems: part 3 counted seven until 2026-12-31. */
  const recordRun = useCallback(
    (phase: Counted, correct: number, total: number) => {
      updateProgress({
        completed: completed.includes(phase) ? completed : [...completed, phase],
        [`${phase}Correct`]: bestCorrect(
          progress[`${phase}Correct`],
          progress[`${phase}Total`],
          correct,
          total
        ),
        [`${phase}Total`]: total,
      } as Partial<Progress>);
    },
    [completed, progress, updateProgress]
  );

  const anyProgress = completed.length > 0;

  const backToMenu = useCallback(() => setScreen('menu'), [setScreen]);

  /**
   * "N af M rétt" for parts 2 and 3, "Lokið" for Kanna and part 1, which cannot
   * end wrong, and for a phase finished before counts were kept.
   */
  const phaseResult = (phase: Screen): string | null => {
    if (!completed.includes(phase)) return null;
    if (phase === 'aefa') return resultLabel(progress.aefaCorrect, progress.aefaTotal);
    if (phase === 'beita') return resultLabel(progress.beitaCorrect, progress.beitaTotal);
    return resultLabel();
  };

  // Every screen change replaces the whole page. On a phone the button that
  // caused it sits a screen or more down, so the new screen would otherwise
  // open part-way through; it starts at the top instead, at any width, as the
  // game's own helper did. Focus moves to the new screen's heading, since the
  // button that caused the swap has gone. Back on the menu, the next phase not
  // yet done is focused, and on a phone brought into view.
  const nextPhase = PHASES.find((phase) => !completed.includes(phase.id))?.id;
  useScreenTop(screen, {
    anyWidth: true,
    target: () =>
      screen === 'menu' && nextPhase
        ? document.querySelector(`[data-phase-card="${nextPhase}"]`)
        : null,
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white">
      {/* The site header is the menu's. A section screen has one bar, its
          `SectionBar`, and so one way back; it also starts at the top of the
          window, which is part of what lets a laptop show a verdict and its
          action row without scrolling. */}
      {screen === 'menu' && (
        <>
          <Header variant="game" backHref="/efnafraedi/1-ar/games/" gameTitle="Reynsluformúlur" />

          <a href="#main-content" className="skip-link">
            Fara beint í efnið
          </a>
        </>
      )}

      <main
        id="main-content"
        className={`container mx-auto px-4 py-4 phone:py-3 ${screen === 'menu' ? 'sm:py-8' : ''}`}
      >
        {/* The menu, in the order every game's menu has (docs/game-ux-standard.md):
            one sentence, Kanna, the three parts, why it matters, where it sits. */}
        {screen === 'menu' && (
          <div className="mx-auto max-w-2xl">
            <p className="mb-8 text-center text-lg text-warm-600 phone:sr-only">
              Reynsluformúla sýnir hlutfall atómanna í efni með lægstu heilu tölum. Þú finnur hana
              með því að vigta.
            </p>

            <CoreParts titles={CORE}>
              <div className="space-y-4 phone:space-y-3">
                {PHASES.map((phase) => (
                  <MenuCard
                    key={phase.id}
                    tone={phase.tone}
                    icon={phase.icon}
                    title={phase.name}
                    subtitle={phase.description}
                    result={phaseResult(phase.id)}
                    data-phase-card={phase.id}
                    onClick={() => setScreen(phase.id)}
                  />
                ))}

                <PaperCard onClick={() => setScreen('blad')} />
              </div>
            </CoreParts>

            <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4">
              <h2 className="mb-2 font-semibold text-amber-800">Af hverju reynsluformúlur?</h2>
              <p className="text-sm text-amber-700">
                Þegar nýtt efni finnst, til dæmis í plöntu, þekkir enginn formúlu þess. Sýni er
                brennt og myndefnin vigtuð og þá sést hve stór hluti massans er kolefni og hve stór
                vetni. Út frá því er reynsluformúlan reiknuð.
              </p>
            </div>

            <div className="mt-3 text-center text-xs text-warm-500">
              <strong>Námsleiðin:</strong> Einingagreining → Lotukerfið → Nafnakerfið → Stilla
              efnajöfnur → Mólhugtakið → <u>Reynsluformúlur</u> → Takmarkandi hvarfefni →
              Útfellingarhvörf → Lausnir → Einingakeðjan
            </div>
            <div className="mt-2 text-center text-xs text-warm-500">Kafli 3 — Efnafræði 2e</div>
            <MoreGamesLink href="/efnafraedi/1-ar/games/" />

            {anyProgress && (
              <div className="mt-6 flex justify-center">
                <MenuReset onReset={resetProgress} />
              </div>
            )}
          </div>
        )}

        {screen === 'blad' && <BladScreen onBack={backToMenu} />}

        {screen === 'kanna' && (
          <KannaScreen onComplete={() => markCompleted('kanna', 'skilja')} onBack={backToMenu} />
        )}

        {screen === 'skilja' && (
          <SkiljaScreen onComplete={() => markCompleted('skilja', 'aefa')} onBack={backToMenu} />
        )}

        {screen === 'aefa' && (
          <AefaScreen
            onComplete={(correct, total) => recordRun('aefa', correct, total)}
            onBack={backToMenu}
          />
        )}

        {screen === 'beita' && (
          <BeitaScreen
            onComplete={(correct, total) => recordRun('beita', correct, total)}
            onBack={backToMenu}
          />
        )}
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
