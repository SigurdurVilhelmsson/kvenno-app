import { useCallback, useMemo, useRef, useState } from 'react';

import {
  ErrorBoundary,
  ExtraMark,
  Header,
  MenuCard,
  MenuProgress,
  MoreGamesLink,
} from '@shared/components';
import type { MenuCardTone } from '@shared/components';
import { useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { AefaScreen } from './components/AefaScreen';
import { BeitaScreen } from './components/BeitaScreen';
import { BotnfallScreen } from './components/BotnfallScreen';
import { KannaScreen } from './components/KannaScreen';
import { NaermyndScreen } from './components/NaermyndScreen';
import { SkiljaScreen } from './components/SkiljaScreen';
import { TITLE as BOTNFALL_TITLE } from './data/botnfall';
import './styles.css';

type Screen = 'menu' | 'botnfall' | 'naermynd' | 'kanna' | 'skilja' | 'aefa' | 'beita';

/** The two phases that end in a count. */
type Counted = 'aefa' | 'beita';

interface Progress {
  completed: Screen[];
  /** The best count of each counted phase. Absent in progress saved before the counts were. */
  results?: Partial<Record<Counted, { correct: number; total: number }>>;
  /**
   * The opening search has been played to its end. Kept apart from `completed`, which counts
   * the four phases.
   */
  botnfall?: boolean;
}

const PHASES: { id: Screen; number: string; name: string; description: string; icon: string }[] = [
  {
    id: 'kanna',
    number: '1',
    name: 'Kanna',
    description: '„Torleyst“ er tala — og hún hreyfist þegar þú bætir við samjón.',

    icon: '🔍',
  },
  {
    id: 'skilja',
    number: '2',
    name: 'Skilja',
    description: 'Upplausnarjafna → Ksp → 4s³ → mólarleysni, á 2:1 salti.',

    icon: '💡',
  },
  {
    id: 'aefa',
    number: '3',
    name: 'Æfa',
    description: 'Reiknaðu mólarleysni út frá Ksp, og Ksp út frá mælingu.',

    icon: '✏️',
  },
  {
    id: 'beita',
    number: '4',
    name: 'Beita',
    description:
      'Q á móti Ksp með raunverulegri þynningu. Tvö verkefni um hlutfellingu fylgja sem ítarefni.',

    icon: '🎯',
  },
];

function App() {
  const [screen, setScreen] = useState<Screen>('menu');
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'leysnijafnvaegi-progress',
    {
      completed: [],
    }
  );

  const completed = useMemo(() => progress.completed ?? [], [progress.completed]);

  // Kanna ends on "Áfram" and Skilja on "Byrja", and each goes on to the phase
  // that follows it.
  const markCompleted = useCallback(
    (phase: Screen, next: Screen) => {
      if (!completed.includes(phase)) updateProgress({ completed: [...completed, phase] });
      setScreen(next);
    },
    [completed, updateProgress]
  );

  // Æfa and Beita end in their own result screen, which stays up: the count is
  // recorded as it opens, and the best one is kept for the menu.
  const recordResult = useCallback(
    (phase: Counted, correct: number, total: number) => {
      const best = progress.results?.[phase];
      const better = !best || best.total !== total || correct >= best.correct;
      updateProgress({
        completed: completed.includes(phase) ? completed : [...completed, phase],
        ...(better ? { results: { ...progress.results, [phase]: { correct, total } } } : {}),
      });
    },
    [completed, progress.results, updateProgress]
  );

  /** What a phase's menu card says: a count where the phase has one, `Lokið` where it has not. */
  const resultOf = (phase: Screen): string | null => {
    const counted = phase === 'aefa' || phase === 'beita' ? progress.results?.[phase] : undefined;
    if (counted) return `${counted.correct} af ${counted.total} rétt`;
    return completed.includes(phase) ? 'Lokið' : null;
  };

  const backToMenu = useCallback(() => setScreen('menu'), []);

  // Left before its end, the opening search gets the focus back on the menu; otherwise the
  // next phase does.
  const cameFromSearch = useRef(false);
  const openSearch = useCallback(() => {
    cameFromSearch.current = true;
    setScreen('botnfall');
  }, []);
  // Its last page leads into the common-ion effect, which is what Kanna opens on.
  const finishSearch = useCallback(() => {
    cameFromSearch.current = false;
    updateProgress({ botnfall: true });
    setScreen('kanna');
  }, [updateProgress]);

  // Each screen swap starts the new screen at its top with its heading focused:
  // the page would otherwise stay at the old offset, and focus would fall to
  // <body> with the button that caused the swap. At every width, since a
  // section's bar is the top of its page and "Áfram" at the foot of one section
  // opens the next. Back on the menu, the next phase not yet done is focused,
  // and on a phone revealed.
  const nextPhase = PHASES.find((phase) => !completed.includes(phase.id))?.id;
  useScreenTop(screen, {
    anyWidth: true,
    target: () => {
      if (screen !== 'menu') return null;
      const card = cameFromSearch.current ? 'botnfall' : nextPhase;
      cameFromSearch.current = false;
      return card ? document.querySelector(`[data-phase-card="${card}"]`) : null;
    },
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100">
      {/* The game's header is the menu's. A section opens with its own bar. */}
      {screen === 'menu' && (
        <Header variant="game" backHref="/efnafraedi/3-ar/games/" gameTitle="Leysnijafnvægi" />
      )}

      <a href="#main-content" className="skip-link">
        Fara beint í efni
      </a>

      <main id="main-content" className="container mx-auto px-4 py-4 sm:py-8 phone:py-3">
        {screen === 'menu' && (
          <div className="mx-auto max-w-3xl">
            {/* On a phone the card is a flex column, so the overview paragraph can
                follow the four phases: every phase shows on the first screen.
                The paragraph says what the phases will do — the rule against the
                number — rather than teaching it, and holds nothing focusable
                (design §3 Menu). Only blocks without a control move: the
                paragraph and the reading under the phases take order 1, so the
                phase buttons keep their place and the tab order is what is
                seen. */}
            <div className="rounded-2xl bg-white p-4 shadow-2xl sm:p-6 md:p-8 phone:flex phone:flex-col phone:p-3">
              <p className="mb-4 text-warm-600 phone:mb-3">
                Í fyrsta bekk var svarið „torleyst“. Hér er talan á bak við orðið — og hvenær hún
                ræður úrslitum
              </p>
              <h2 className="mb-2 text-2xl font-bold text-warm-800 phone:mb-3 phone:text-xl">
                Fjórir áfangar
              </h2>
              <p className="mb-6 text-warm-600 phone:order-1 phone:mb-0 phone:mt-4">
                Útfellingarhvörf svöruðu spurningunni eftir reglu: flettu jónunum upp í
                leysnitöflunni og segðu já eða nei. Hér er sama spurning svöruð með tölu, og svarið
                er ekki alltaf það sama — hvort botnfall myndast fer eftir því hversu sterkar
                lausnirnar voru sem þú blandaðir.
              </p>

              {/* The opening search: which number decides, and how large it is. First, because
                  Nærmynd and every phase print Ksp. None of the four phases, and nothing in
                  it is counted, so it ends `Lokið`. */}
              <MenuCard
                tone="aefing"
                icon="🧪"
                eyebrow="Æfing"
                title={BOTNFALL_TITLE}
                subtitle="Blandaðu sextán glös og finndu töluna sem ræður hvort botnfall myndast."
                result={progress.botnfall ? 'Lokið' : null}
                className="mb-4 phone:mb-3"
                data-phase-card="botnfall"
                onClick={openSearch}
              />

              {/* Nærmynd: the ions behind Ksp. Not one of the four phases and never
                  marked done; nothing in it is graded. */}
              <MenuCard
                tone="naermynd"
                icon="🔬"
                title="Nærmynd"
                subtitle="Sjáðu jónirnar: mettuð lausn, samjón, tvær lausnir blandaðar og Mohr-títrun."
                className="mb-4 phone:mb-3"
                onClick={() => setScreen('naermynd')}
              />

              <div className="grid gap-4 phone:gap-3 phone-land:grid-cols-2">
                {PHASES.map((phase, index) => (
                  <MenuCard
                    key={phase.id}
                    tone={(index + 1) as MenuCardTone}
                    icon={phase.icon}
                    title={`${phase.number}. ${phase.name}`}
                    subtitle={phase.description}
                    result={resultOf(phase.id)}
                    data-phase-card={phase.id}
                    onClick={() => setScreen(phase.id)}
                  />
                ))}
              </div>

              {(completed.length > 0 || progress.botnfall) && (
                <MenuProgress onReset={resetProgress} className="mt-6">
                  {completed.length} af 4 áföngum lokið
                </MenuProgress>
              )}

              <div className="mt-6 rounded-lg border border-warm-200 bg-warm-50 p-4 phone:order-1">
                <h3 className="mb-2 font-semibold text-warm-800">Þú lærir</h3>
                <ul className="space-y-1.5 text-sm text-warm-700">
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-orange-500">✓</span>
                    <span>Að skrifa leysnimargfeldi út frá upplausnarjöfnu</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-orange-500">✓</span>
                    <span>
                      Að reikna mólarleysni úr Ksp — og af hverju kvaðratrótin dugar bara fyrir 1:1
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-orange-500">✓</span>
                    <span>Samjónahrif: af hverju salt leysist verr í lausn sem á jónina fyrir</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-orange-500">✓</span>
                    <span>
                      Að bera Q saman við Ksp — og að þynna fyrst, sem er skrefið sem klikkar
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-orange-500">✓</span>
                    <span>
                      Hlutfellingu, þar sem lægra Ksp fellur ekki endilega út fyrst
                      <ExtraMark afterWords className="ml-2 align-middle" />
                    </span>
                  </li>
                </ul>
              </div>

              <div className="mt-6 rounded-lg bg-warm-50 p-4 phone:order-1">
                <h3 className="mb-2 font-semibold text-warm-700">📐 Lykilformúlur</h3>
                {/* Each formula wraps as a whole, onto the line below its label,
                    rather than breaking between its terms on a phone. */}
                <div className="space-y-2 font-mono text-sm text-warm-600">
                  <p>
                    <strong>Ksp:</strong>{' '}
                    <span className="whitespace-nowrap">AₓB_y(s) ⇌ xAʸ⁺ + yBˣ⁻,</span>{' '}
                    <span className="whitespace-nowrap">Ksp = [Aʸ⁺]ˣ[Bˣ⁻]ʸ</span>
                  </p>
                  <p>
                    <strong>Mólarleysni:</strong> <span className="whitespace-nowrap">s =</span>{' '}
                    <span className="whitespace-nowrap">(Ksp / (xˣ · yʸ))^(1/(x+y))</span>
                  </p>
                  <p>
                    <strong>Botnfall:</strong>{' '}
                    <span className="whitespace-nowrap">Q &gt; Ksp → fellur út</span> ·{' '}
                    <span className="whitespace-nowrap">Q &lt; Ksp → ekkert gerist</span>
                  </p>
                  <p>
                    <strong>Þynning:</strong> <span className="whitespace-nowrap">c₁V₁ = c₂V₂</span>
                    , alltaf áður en Q er reiknað
                  </p>
                </div>
              </div>

              <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 phone:order-1">
                <h3 className="mb-2 font-semibold text-amber-800">Af hverju leysnijafnvægi?</h3>
                <p className="text-sm text-amber-700">
                  Sjúklingur drekkur baríumsúlfat viljandi fyrir röntgenmyndatöku þótt baríumjónir
                  séu eitraðar, og Ksp er nákvæmlega ástæðan fyrir því að það er óhætt. Nýrnasteinar
                  eru kalsíumoxalat sem fór yfir mörkin. Kalkið í katlinum, þungmálmahreinsun í
                  skólpi, og af hverju tannkrem með flúor virkar — allt sama jafnan.
                </p>
              </div>

              <div className="mt-3 text-center text-xs text-warm-500 phone:order-1">
                <strong>Námsleiðin:</strong> Gaslögmál → Jafnvægisfastinn → Hliðrun jafnvægis →
                Sýrufastinn → Stuðpúðar → pH Títrun → <u>Leysnijafnvægi</u> → Varmafræði
              </div>
              <div className="mt-2 text-center text-xs text-warm-400 phone:order-1">
                Kafli 15 — Efnafræði 2e
              </div>
              <MoreGamesLink href="/efnafraedi/3-ar/games/" className="phone:order-1" />
            </div>
          </div>
        )}

        {screen === 'botnfall' && <BotnfallScreen onComplete={finishSearch} onBack={backToMenu} />}

        {screen === 'naermynd' && <NaermyndScreen onBack={backToMenu} />}

        {screen === 'kanna' && (
          <KannaScreen onComplete={() => markCompleted('kanna', 'skilja')} onBack={backToMenu} />
        )}

        {screen === 'skilja' && (
          <SkiljaScreen onComplete={() => markCompleted('skilja', 'aefa')} onBack={backToMenu} />
        )}

        {screen === 'aefa' && (
          <AefaScreen
            onComplete={(correct, total) => recordResult('aefa', correct, total)}
            onBack={backToMenu}
          />
        )}

        {screen === 'beita' && (
          <BeitaScreen
            onComplete={(correct, total) => recordResult('beita', correct, total)}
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
