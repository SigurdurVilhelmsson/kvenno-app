import { useCallback, useMemo, useState } from 'react';

import { ErrorBoundary, Header, MoreGamesLink } from '@shared/components';
import { useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { AefaScreen } from './components/AefaScreen';
import { BeitaScreen } from './components/BeitaScreen';
import { CombustionScreen } from './components/CombustionScreen';
import { KannaScreen } from './components/KannaScreen';
import { PercentScreen } from './components/PercentScreen';
import { SkiljaScreen } from './components/SkiljaScreen';
import './styles.css';

type Screen = 'menu' | 'kanna' | 'skilja' | 'aefa' | 'beita';

interface Progress {
  completed: Screen[];
}

const PHASES: { id: Screen; number: string; name: string; description: string; tone: string }[] = [
  {
    id: 'kanna',
    number: '1',
    name: 'Kanna',
    description: 'Massahlutfall og fjöldi frumeinda eru ekki sami hluturinn.',
    tone: 'bg-green-500 hover:bg-green-600',
  },
  {
    id: 'skilja',
    number: '2',
    name: 'Skilja',
    description: 'Fjórar súlur: prósenta → mól → hlutfall → lágstafur.',
    tone: 'bg-sky-600 hover:bg-sky-700',
  },
  {
    id: 'aefa',
    number: '3',
    name: 'Æfa',
    description: 'Fylltu töfluna sjálf/ur, súlu fyrir súlu, á átta efnum.',
    tone: 'bg-kvenno-orange hover:bg-kvenno-orange-600',
  },
  {
    id: 'beita',
    number: '4',
    name: 'Beita',
    description: 'Sameindaformúla úr mólmassa, og reynsluformúla úr brunaefnagreiningu.',
    tone: 'bg-purple-600 hover:bg-purple-700',
  },
];

function App() {
  const [screen, setScreenState] = useState<Screen>('menu');
  // Æfa's two parts: percent composition first, then the empirical table. Every
  // arrival at Æfa starts on the first part.
  const [aefaPart, setAefaPart] = useState<'percent' | 'table'>('percent');
  // Beita's two parts: molecular formulas, then combustion analysis.
  const [beitaPart, setBeitaPart] = useState<'molecular' | 'bruni'>('molecular');
  const setScreen = useCallback((next: Screen) => {
    setAefaPart('percent');
    setBeitaPart('molecular');
    setScreenState(next);
  }, []);
  const { progress, updateProgress } = useGameProgress<Progress>('reynsluformulur-progress', {
    completed: [],
  });

  const completed = useMemo(() => progress.completed ?? [], [progress.completed]);

  // Kanna and Skilja end on "Áfram í Skilja" / "Áfram í Æfa", so those two go
  // on to the phase they name; they used to drop the student on the menu.
  const markCompleted = useCallback(
    (phase: Screen, next: Screen = 'menu') => {
      if (!completed.includes(phase)) updateProgress({ completed: [...completed, phase] });
      setScreen(next);
    },
    [completed, updateProgress, setScreen]
  );

  const backToMenu = useCallback(() => setScreen('menu'), [setScreen]);

  // Every screen change replaces the whole page. On a phone the button that
  // caused it sits a screen or more down, so the new screen would otherwise
  // open part-way through; it starts at the top instead, at any width, as the
  // game's own helper did. Focus moves to the new screen's heading, since the
  // button that caused the swap has gone. Back on the menu, the next phase not
  // yet done is focused, and on a phone brought into view.
  const nextPhase = PHASES.find((phase) => !completed.includes(phase.id))?.id;
  useScreenTop(
    screen === 'aefa' ? `aefa-${aefaPart}` : screen === 'beita' ? `beita-${beitaPart}` : screen,
    {
      anyWidth: true,
      target: () =>
        screen === 'menu' && nextPhase
          ? document.querySelector(`[data-phase-card="${nextPhase}"]`)
          : null,
    }
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white">
      <Header variant="game" backHref="/efnafraedi/1-ar/games/" gameTitle="Reynsluformúlur" />

      <a href="#main-content" className="skip-link">
        Fara beint í efni
      </a>

      <main id="main-content" className="container mx-auto px-4 py-4 sm:py-8 phone:py-4">
        {screen === 'menu' && (
          <div className="mx-auto max-w-4xl">
            <p className="mb-8 text-center text-lg text-warm-600 phone:mb-3 phone:text-base">
              Efnagreining gefur þér prósentur. Formúlan er ekki í þeim — hún fæst með því að deila
              massanum burt
            </p>

            {/* On a phone the card is a flex column, so the overview paragraph can
                follow the four phases: every phase shows on the first screen.
                The paragraph says where the phases go rather than teaching
                anything, and holds nothing focusable (design §3 Menu). Only
                blocks without a control move: the paragraph and the reading
                under the phases take order 1, so the phase buttons keep their
                place and the tab order is what is seen. */}
            <div className="rounded-lg bg-white p-5 shadow-md sm:p-8 phone:flex phone:flex-col phone:p-3">
              <h2 className="mb-2 text-2xl font-bold text-warm-800 phone:mb-3 phone:text-xl">
                Fjórir áfangar
              </h2>
              <p className="mb-6 text-warm-600 phone:order-1 phone:mb-0 phone:mt-4">
                Þú kannt að reikna mólmassa út frá formúlu. Hér ferðu í hina áttina: út frá því sem
                mælitækið gefur — hversu stór hluti massans er kolefni, hversu stór hluti er vetni —
                og að formúlunni sjálfri.
              </p>

              <div className="grid gap-4 phone:gap-3 phone-land:grid-cols-2">
                {PHASES.map((phase) => (
                  <button
                    key={phase.id}
                    type="button"
                    data-phase-card={phase.id}
                    onClick={() => setScreen(phase.id)}
                    className={`game-card rounded-lg p-5 text-left text-white transition-colors sm:p-6 phone:relative phone:p-3 ${phase.tone}`}
                  >
                    <div className="mb-2 flex items-center gap-2 phone:mb-1">
                      <span className="text-2xl phone:text-xl">{phase.number}</span>
                      <h3 className="text-xl font-semibold phone:text-lg">{phase.name}</h3>
                    </div>
                    <p className="text-white/85 phone:text-sm">{phase.description}</p>
                    {/* On a phone, a badge in the corner of the title row. */}
                    {completed.includes(phase.id) && (
                      <p className="mt-2 text-sm text-white/80 phone:absolute phone:right-3 phone:top-3 phone:mt-0 phone:rounded-full phone:bg-white/20 phone:px-2 phone:py-0.5 phone:text-xs phone:font-semibold phone:text-white">
                        Lokið
                      </p>
                    )}
                  </button>
                ))}
              </div>

              <div className="mt-6 rounded-lg border border-warm-200 bg-warm-50 p-4 phone:order-1">
                <h3 className="mb-2 font-semibold text-warm-800">Þú lærir</h3>
                <ul className="space-y-1.5 text-sm text-warm-700">
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-orange-500">✓</span>
                    <span>Að massahlutfall og fjöldi frumeinda eru sitt hvor spurningin</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-orange-500">✓</span>
                    <span>Fjögurra súlna leiðina: prósenta → mól → hlutfall → lágstafur</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-orange-500">✓</span>
                    <span>
                      Að hlutfall upp á 1,5 er ekki námundunarvilla heldur helmingur — margfaldaðu,
                      ekki námunda
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-orange-500">✓</span>
                    <span>
                      Að reynsluformúlan ein og sér segir ekki hvaða efni þú ert með; til þess þarf
                      mólmassann
                    </span>
                  </li>
                </ul>
              </div>

              <div className="mt-6 rounded-lg bg-warm-50 p-4 phone:order-1">
                <h3 className="mb-2 font-semibold text-warm-700">Lykilskref</h3>
                <div className="space-y-2 font-mono text-sm text-warm-600">
                  <p>
                    <strong>Mól:</strong> mól = massi / mólmassi — prósentan er grömm í 100 g sýni
                  </p>
                  <p>
                    <strong>Hlutfall:</strong> deildu öllu með minnsta mólfjöldanum
                  </p>
                  <p>
                    <strong>Lágstafur:</strong> margfaldaðu upp í heilar tölur
                  </p>
                  <p>
                    <strong>Sameind:</strong> n = mólmassi / massi reynsluformúlu
                  </p>
                </div>
              </div>

              <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 phone:order-1">
                <h3 className="mb-2 font-semibold text-amber-800">Af hverju reynsluformúlur?</h3>
                <p className="text-sm text-amber-700">
                  Þegar nýtt efni finnst — í plöntu, í þvagsýni, í fornri leirkrukku — veit enginn
                  formúluna. Tækið brennir sýnið og mælir hvað kemur út: svo mikið kolefni, svo
                  mikið vetni. Reynsluformúlan er fyrsta svarið sem hægt er að fá úr þeirri mælingu,
                  og hún er það sem stendur í greininni þegar nýtt efnasamband er birt.
                </p>
              </div>

              <div className="mt-3 text-center text-xs text-warm-500 phone:order-1">
                <strong>Námsleiðin:</strong> Einingagreining → Lotukerfið → Nafnakerfið → Stilla
                efnajöfnur → Mólhugtakið → <u>Reynsluformúlur</u> → Takmarkandi hvarfefni →
                Útfellingarhvörf → Lausnir → Einingakeðjan
              </div>
              <div className="mt-2 text-center text-xs text-warm-400 phone:order-1">
                Kafli 3 — Efnafræði 2e
              </div>
              <MoreGamesLink href="/efnafraedi/1-ar/games/" className="phone:order-1" />
            </div>
          </div>
        )}

        {screen === 'kanna' && (
          <KannaScreen onComplete={() => markCompleted('kanna', 'skilja')} onBack={backToMenu} />
        )}

        {screen === 'skilja' && (
          <SkiljaScreen onComplete={() => markCompleted('skilja', 'aefa')} onBack={backToMenu} />
        )}

        {/* Æfa opens on percent composition, the book's first step (decision 3,
            2026-11-15), then the empirical table. Not gated: the link skips to the table. */}
        {screen === 'aefa' && aefaPart === 'percent' && (
          <PercentScreen
            onComplete={() => setAefaPart('table')}
            onSkip={() => setAefaPart('table')}
            onBack={backToMenu}
          />
        )}

        {screen === 'aefa' && aefaPart === 'table' && (
          <AefaScreen onComplete={() => markCompleted('aefa')} onBack={backToMenu} />
        )}

        {screen === 'beita' && beitaPart === 'molecular' && (
          <BeitaScreen onComplete={() => setBeitaPart('bruni')} onBack={backToMenu} />
        )}

        {screen === 'beita' && beitaPart === 'bruni' && (
          <CombustionScreen onComplete={() => markCompleted('beita')} onBack={backToMenu} />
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
