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

const PHASES: {
  id: Screen;
  number: string;
  name: string;
  description: string;
  tone: MenuCardTone;
  icon?: string;
}[] = [
  {
    id: 'kanna',
    number: '1',
    name: 'Kanna',
    description:
      'Sjáðu hve mikið leysist af „torleystum“ söltum, og hvernig það minnkar þegar önnur jónin er í lausninni fyrir.',
    tone: 'kanna',
  },
  {
    id: 'skilja',
    number: '2',
    name: 'Skilja',
    description:
      'Skref fyrir skref frá leysnimargfeldinu Ksp að mólarleysni, fyrir salt með hlutfallinu 2:1.',
    tone: 2,
    icon: '💡',
  },
  {
    id: 'aefa',
    number: '3',
    name: 'Æfa',
    description: 'Reiknaðu mólarleysni út frá Ksp, og Ksp út frá mólarleysni.',
    tone: 3,
    icon: '✏️',
  },
  {
    id: 'beita',
    number: '4',
    name: 'Beita',
    description:
      'Reiknaðu hvort botnfall myndast þegar tveimur lausnum er blandað. Tvö verkefni um hvað fellur út fyrst fylgja sem ítarefni.',
    tone: 4,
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
                Í Útfellingarhvörfum flettirðu upp hvort salt er auðleyst eða torleyst. Hér reiknar
                þú hve mikið leysist og hvenær botnfall myndast.
              </p>
              <p className="mb-6 text-warm-600 phone:order-1 phone:mb-0 phone:mt-4">
                Leysnireglurnar segja aðeins já eða nei. Þegar þú reiknar sérðu að svarið fer líka
                eftir því hve sterkum lausnum er blandað saman.
              </p>

              {/* The opening search: which number decides, and how large it is. First, because
                  Nærmynd and every phase print Ksp. None of the four phases, and nothing in
                  it is counted, so it ends `Lokið`. */}
              <MenuCard
                tone="kanna"
                title={BOTNFALL_TITLE}
                subtitle="Blandaðu í sextán glös og finndu töluna sem ræður hvort botnfall myndast."
                result={progress.botnfall ? 'Lokið' : null}
                className="mb-4 phone:mb-3"
                data-phase-card="botnfall"
                onClick={openSearch}
              />

              {/* Nærmynd: the ions behind Ksp. Not one of the four phases and never
                  marked done; nothing in it is graded. */}
              <MenuCard
                tone="naermynd"
                title="Nærmynd"
                subtitle="Sjáðu jónirnar sjálfar: í mettaðri lausn, þegar tveimur lausnum er blandað og í Mohr-títrun, þar sem klóríð er mælt."
                className="mb-4 phone:mb-3"
                onClick={() => setScreen('naermynd')}
              />

              {/* The heading stands over the four it counts, not over the two cards above. */}
              <h2 className="mb-3 mt-6 text-2xl font-bold text-warm-800 phone:mb-2 phone:mt-1 phone:text-xl">
                Fjórir áfangar
              </h2>
              <div className="grid gap-4 phone:gap-3 phone-land:grid-cols-2">
                {PHASES.map((phase) => (
                  <MenuCard
                    key={phase.id}
                    tone={phase.tone}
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
                    <span>Að skrifa leysnimargfeldið, Ksp, út frá upplausnarjöfnu</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-orange-500">✓</span>
                    <span>
                      Að reikna mólarleysni úr Ksp, og hvers vegna kvaðratrótin dugar aðeins þegar
                      hlutfall jónanna er 1:1
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-orange-500">✓</span>
                    <span>
                      Samjónahrif: hvers vegna salt leysist verr þegar önnur jón þess er í lausninni
                      fyrir
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-orange-500">✓</span>
                    <span>
                      Að reikna Q eftir blöndun og bera það saman við Ksp. Þynningin kemur fyrst, og
                      hún gleymist oft
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-orange-500">✓</span>
                    <span>
                      Hlutfellingu: hvaða salt fellur út fyrst þegar fleiri en eitt geta fallið út
                      <ExtraMark afterWords className="ml-2 align-middle" />
                    </span>
                  </li>
                </ul>
              </div>

              <div className="mt-6 rounded-lg bg-warm-50 p-4 phone:order-1">
                <h3 className="mb-2 font-semibold text-warm-700">📐 Lykilformúlur</h3>
                <p className="mb-2 text-sm text-warm-600">
                  s er mólarleysnin. Q er margfeldi jónastyrkjanna eins og Ksp, en reiknað úr
                  blöndunni áður en nokkuð fellur út. c er styrkur og V rúmmál.
                </p>
                {/* Each formula wraps as a whole, onto the line below its label,
                    rather than breaking between its terms on a phone. */}
                <div className="space-y-2 font-mono text-sm text-warm-600">
                  <p>
                    <strong>Leysnimargfeldi,</strong> dæmi:{' '}
                    <span className="whitespace-nowrap">CaF₂(s) ⇌ Ca²⁺(aq) + 2F⁻(aq),</span>{' '}
                    <span className="whitespace-nowrap">Ksp = [Ca²⁺][F⁻]²</span>
                  </p>
                  <p>
                    <strong>Mólarleysni, hlutfall 1:1:</strong>{' '}
                    <span className="whitespace-nowrap">Ksp = s²,</span>{' '}
                    <span className="whitespace-nowrap">s = √Ksp</span>
                  </p>
                  <p>
                    <strong>Mólarleysni, hlutfall 1:2 eða 2:1:</strong>{' '}
                    <span className="whitespace-nowrap">Ksp = 4s³,</span>{' '}
                    <span className="whitespace-nowrap">s = ∛(Ksp / 4)</span>
                  </p>
                  <p>
                    <strong>Botnfall:</strong> myndast ef{' '}
                    <span className="whitespace-nowrap">Q &gt; Ksp</span>, en ekki ef{' '}
                    <span className="whitespace-nowrap">Q &lt; Ksp</span>
                  </p>
                  <p>
                    <strong>Þynning:</strong> <span className="whitespace-nowrap">C₁V₁ = C₂V₂</span>
                    , alltaf áður en Q er reiknað
                  </p>
                </div>
              </div>

              <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 phone:order-1">
                <h3 className="mb-2 font-semibold text-amber-800">Af hverju leysnijafnvægi?</h3>
                <p className="text-sm text-amber-700">
                  Sjúklingur drekkur baríumsúlfat viljandi fyrir röntgenmyndatöku þótt baríumjónir
                  séu eitraðar. Það er óhætt af því að Ksp er svo lágt að nær ekkert leysist upp.
                  Sams konar reikningar skýra kalkið í katlinum, nýrnasteina úr kalsíumoxalati og
                  hvernig þungmálmar eru felldir út úr skólpi.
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
