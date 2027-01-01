import { Fragment, useCallback, useMemo, useRef } from 'react';

import {
  CoreParts,
  ErrorBoundary,
  ExtraMark,
  Header,
  MenuCard,
  MenuProgress,
  MoreGamesLink,
} from '@shared/components';
import type { MenuCardTone } from '@shared/components';
import { PaperCard } from '@shared/components/PaperTasks';
import { useScreen } from '@shared/hooks';
import { useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { AefaScreen } from './components/AefaScreen';
import { BeitaScreen } from './components/BeitaScreen';
import { BladScreen } from './components/BladScreen';
import { BotnfallScreen } from './components/BotnfallScreen';
import { GrammScreen } from './components/GrammScreen';
import { KannaScreen } from './components/KannaScreen';
import { NaermyndScreen } from './components/NaermyndScreen';
import { SkiljaScreen } from './components/SkiljaScreen';
import { TITLE as BOTNFALL_TITLE } from './data/botnfall';
import { GRAMM_CARD, GRAMM_TITLE } from './data/gramm';
import './styles.css';

/** Every screen: the menu, and the sections by the names their addresses carry. */
const SCREENS = [
  'menu',
  'botnfall',
  'naermynd',
  'kanna',
  'skilja',
  'aefa',
  'gramm',
  'beita',
  'blad',
] as const;
type Screen = (typeof SCREENS)[number];

/** The two phases that end in a count. */
type Counted = 'aefa' | 'gramm' | 'beita';

interface Progress {
  completed: Screen[];
  /** The best count of each counted phase. Absent in progress saved before the counts were. */
  results?: Partial<Record<Counted, { correct: number; total: number }>>;
  /**
   * The opening search has been played to its end. Kept apart from `completed`, which counts
   * `Hve mikið leysist?` and the three parts.
   */
  botnfall?: boolean;
}

const PHASES: {
  id: Screen;
  name: string;
  description: string;
  tone: MenuCardTone;
  icon?: string;
  /** Beyond the course, so the card carries the mark `Ítarefni`. */
  extra?: boolean;
}[] = [
  {
    id: 'kanna',
    name: 'Hve mikið leysist?',
    description:
      'Sölt sem kallast torleyst leysast samt svolítið. Sjáðu hvernig leysnin minnkar þegar önnur jónin er í lausninni fyrir.',
    tone: 'kanna',
  },
  {
    id: 'skilja',
    name: '1. Frá Ksp til mólarleysni',
    description: 'Eitt salt með hlutfallinu 2:1, reiknað skref fyrir skref.',
    tone: 1,
    icon: '💡',
  },
  {
    id: 'aefa',
    name: '2. Reikna mólarleysni og Ksp',
    description: 'Tíu dæmi. Önnur talan er gefin og þú reiknar hina.',
    tone: 2,
    icon: '✏️',
  },
  {
    id: 'beita',
    name: '3. Botnfall þegar lausnum er blandað',
    description:
      'Berðu Q saman við Ksp og segðu til um hvort nokkuð fellur út. Tvö verkefni um hvað fellur út fyrst fylgja á eftir.',
    tone: 3,
    icon: '🎯',
    extra: true,
  },
];

/** The core parts in EFNA3JL05, which Siggi approved on 2027-01-01. */
const CORE = ['1. Frá Ksp til mólarleysni', '2. Reikna mólarleysni og Ksp', GRAMM_TITLE];

function App() {
  const [screen, setScreen] = useScreen<Screen>('menu', SCREENS);
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'leysnijafnvaegi-progress',
    {
      completed: [],
    }
  );

  const completed = useMemo(() => progress.completed ?? [], [progress.completed]);

  // Kanna ends on "Áfram" and part 1 on "Byrja", and each goes on to the phase
  // that follows it.
  const markCompleted = useCallback(
    (phase: Screen, next: Screen) => {
      if (!completed.includes(phase)) updateProgress({ completed: [...completed, phase] });
      setScreen(next);
    },
    [completed, setScreen, updateProgress]
  );

  // Parts 2 and 3 end in their own result screen, which stays up: the count is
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
    const counted =
      phase === 'aefa' || phase === 'gramm' || phase === 'beita'
        ? progress.results?.[phase]
        : undefined;
    if (counted) return `${counted.correct} af ${counted.total} rétt`;
    return completed.includes(phase) ? 'Lokið' : null;
  };

  const backToMenu = useCallback(() => setScreen('menu'), [setScreen]);

  // Left before its end, the opening search gets the focus back on the menu; otherwise the
  // next phase does.
  const cameFromSearch = useRef(false);
  const openSearch = useCallback(() => {
    cameFromSearch.current = true;
    setScreen('botnfall');
  }, [setScreen]);
  // Its last page leads into the common-ion effect, which is what Kanna opens on.
  const finishSearch = useCallback(() => {
    cameFromSearch.current = false;
    updateProgress({ botnfall: true });
    setScreen('kanna');
  }, [setScreen, updateProgress]);

  // Each screen swap starts the new screen at its top with its heading focused:
  // the page would otherwise stay at the old offset, and focus would fall to
  // <body> with the button that caused the swap. At every width, since a
  // section's bar is the top of its page and "Áfram" at the foot of one section
  // opens the next. Back on the menu, the next phase not yet done is focused,
  // and on a phone revealed.
  const nextPhase = PHASES.find((phase) => !completed.includes(phase.id))?.id;
  /** `Hve mikið leysist?` is saved with the parts and is none of the three. */
  const partsDone = PHASES.filter(
    (phase) => phase.id !== 'kanna' && completed.includes(phase.id)
  ).length;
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
        Fara beint í efnið
      </a>

      <main id="main-content" className="container mx-auto px-4 py-4 sm:py-8 phone:py-3">
        {screen === 'menu' && (
          <div className="mx-auto max-w-3xl">
            {/* On a phone the card is a flex column, so the overview paragraph can
                follow the cards: they show on the first screen.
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
                eftir styrk lausnanna sem er blandað saman.
              </p>

              <CoreParts titles={CORE}>
                <div className="grid gap-4 phone:gap-3 phone-land:grid-cols-2">
                  {/* The opening search: which number decides, and how large it is. First, because
                    every other card prints Ksp. Nothing in it is counted, so it ends `Lokið`. */}
                  <MenuCard
                    tone="kanna"
                    title={BOTNFALL_TITLE}
                    subtitle="Blandaðu í sextán glös og finndu töluna sem ræður því hvort botnfall myndast."
                    result={progress.botnfall ? 'Lokið' : null}
                    data-phase-card="botnfall"
                    onClick={openSearch}
                  />
                  {PHASES.map((phase) => (
                    <Fragment key={phase.id}>
                      <MenuCard
                        tone={phase.tone}
                        icon={phase.icon}
                        extra={phase.extra}
                        title={phase.name}
                        subtitle={phase.description}
                        result={resultOf(phase.id)}
                        data-phase-card={phase.id}
                        onClick={() => setScreen(phase.id)}
                      />
                      {/* Nærmynd: the ions behind Ksp, after the two cards the student tries things on
                        (Siggi, 2026-12-28). Never marked done; nothing in it is graded. */}
                      {phase.id === 'kanna' && (
                        <MenuCard
                          tone="naermynd"
                          title="Nærmynd"
                          subtitle="Sjáðu jónirnar sjálfar: í mettaðri lausn, þegar tveimur lausnum er blandað og í Mohr-títrun, þar sem klóríð er mælt."
                          onClick={() => setScreen('naermynd')}
                        />
                      )}
                      {/* Part 2's practice (2027-01-01): the forms the course's tests use. */}
                      {phase.id === 'aefa' && (
                        <MenuCard
                          tone="aefing"
                          icon="⚖️"
                          title={GRAMM_TITLE}
                          subtitle={GRAMM_CARD}
                          result={resultOf('gramm')}
                          data-phase-card="gramm"
                          onClick={() => setScreen('gramm')}
                        />
                      )}
                      {phase.id === 'aefa' && <PaperCard onClick={() => setScreen('blad')} />}
                    </Fragment>
                  ))}
                </div>
              </CoreParts>

              {(completed.length > 0 || progress.botnfall) && (
                <MenuProgress onReset={resetProgress} className="mt-6">
                  {partsDone} af 3 hlutum lokið
                </MenuProgress>
              )}

              <div className="mt-6 rounded-lg border border-warm-200 bg-warm-50 p-4 phone:order-1">
                <h2 className="mb-2 font-semibold text-warm-800">Þú lærir</h2>
                <ul className="space-y-1.5 text-sm text-warm-700">
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-orange-700">✓</span>
                    <span>Að skrifa leysnimargfeldið, Ksp, út frá upplausnarjöfnu</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-orange-700">✓</span>
                    <span>
                      Að reikna mólarleysni úr Ksp og hvers vegna kvaðratrótin dugar aðeins þegar
                      hlutfall jónanna er 1:1
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-orange-700">✓</span>
                    <span>
                      Samjónahrif: hvers vegna salt leysist verr þegar önnur jón þess er í lausninni
                      fyrir
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-orange-700">✓</span>
                    <span>
                      Að reikna Q eftir blöndun og bera það saman við Ksp. Þynningin kemur fyrst og
                      hún gleymist oft
                      <ExtraMark afterWords className="ml-2 align-middle" />
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-orange-700">✓</span>
                    <span>
                      Hlutfellingu: hvaða salt fellur út fyrst þegar fleiri en eitt geta fallið út
                      <ExtraMark afterWords className="ml-2 align-middle" />
                    </span>
                  </li>
                </ul>
              </div>

              <div className="mt-6 rounded-lg bg-warm-50 p-4 phone:order-1">
                <h2 className="mb-2 font-semibold text-warm-700">📐 Helstu formúlur</h2>
                <p className="mb-2 text-sm text-warm-600">
                  s er mólarleysnin. Q er margfeldi jónastyrkjanna eins og Ksp, en reiknað úr
                  blöndunni áður en nokkuð fellur út. C er styrkur og V rúmmál.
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
                <h2 className="mb-2 font-semibold text-amber-800">Af hverju leysnijafnvægi?</h2>
                <p className="text-sm text-amber-700">
                  Sjúklingur drekkur baríumsúlfat viljandi fyrir röntgenmyndatöku þótt baríumjónir
                  séu eitraðar. Það er óhætt af því að Ksp er svo lágt að nær ekkert leysist upp.
                  Sams konar reikningar skýra kalkið í katlinum, nýrnasteina úr kalsíumoxalati og
                  hvernig þungmálmar eru felldir út úr skólpi.
                </p>
              </div>

              <div className="mt-3 text-center text-xs text-warm-500 phone:order-1">
                <strong>Námsleiðin:</strong> Gaslögmál → Jafnvægisfastinn → Hliðrun jafnvægis →
                Sýrufastinn → Stuðpúðar → pH Títrun → <u>Leysnijafnvægi</u> → Gibbs-orka
              </div>
              <div className="mt-2 text-center text-xs text-warm-500 phone:order-1">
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

        {screen === 'gramm' && (
          <GrammScreen
            onComplete={(correct, total) => recordResult('gramm', correct, total)}
            onBack={backToMenu}
          />
        )}

        {screen === 'blad' && <BladScreen onBack={backToMenu} />}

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
