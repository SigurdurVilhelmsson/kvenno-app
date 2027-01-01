import { Fragment, useCallback, useMemo, useRef, type ReactNode } from 'react';

import {
  CoreParts,
  ErrorBoundary,
  Header,
  MenuCard,
  MenuProgress,
  MoreGamesLink,
  Unbroken,
} from '@shared/components';
import type { MenuCardTone } from '@shared/components';
import { PaperCard } from '@shared/components/PaperTasks';
import { useScreen } from '@shared/hooks';
import { useGameProgress } from '@shared/hooks';
import { useRevealTopOnDesktop, useScreenTop } from '@shared/utils';

import { AefaScreen } from './components/AefaScreen';
import { BeitaScreen } from './components/BeitaScreen';
import { BladScreen } from './components/BladScreen';
import { KannaScreen } from './components/KannaScreen';
import { NaermyndScreen } from './components/NaermyndScreen';
import { SkiljaScreen } from './components/SkiljaScreen';
import './styles.css';

/** Every screen: the menu, and the sections by the names their addresses carry. */
const SCREENS = ['menu', 'naermynd', 'kanna', 'skilja', 'aefa', 'beita', 'blad'] as const;
type Screen = (typeof SCREENS)[number];

type Counted = 'aefa' | 'beita';

interface Progress {
  completed: Screen[];
  /** The best count of each counted section. Absent in progress saved before the counts were. */
  results?: Partial<Record<Counted, { correct: number; total: number }>>;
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
    description: 'Flöskur með ólíkum blöndum. Hvaða stæða gefur alltaf sömu töluna?',
    tone: 'kanna',
  },
  {
    id: 'skilja',
    name: '1. Stæðan fyrir K',
    description:
      'Hvernig hún er skrifuð, munurinn á Kc og Kp og á Q og K, tengd jafnvægi og ICE-taflan.',
    tone: 1,
    icon: '💡',
  },
  {
    id: 'aefa',
    name: '2. Kc, Kp og hvarfstuðullinn Q',
    description:
      'Veldu efnin í stæðuna, finndu áttina, breyttu Kc í Kp og reiknaðu K fyrir nýja jöfnu.',
    tone: 2,
    icon: '✏️',
  },
  {
    id: 'beita',
    name: '3. Reikna með ICE-töflu',
    description: 'Finndu hvar blandan endar, fyrst í styrk og svo í hlutþrýstingi.',
    tone: 3,
    icon: '🎯',
  },
];

const LEARN = [
  'Að skrifa jafnvægisstæðu þar sem stuðlarnir verða veldisvísar og hvers vegna föst efni og hreinir vökvar eru ekki með',
  'Að breyta Kc í Kp með (R·T) í veldinu Δn, þar sem Δn telur aðeins gas',
  'Að bera Q saman við K og sjá í hvora áttina hvarfið gengur',
  'Að reikna K fyrir jöfnu sem er búin til úr öðrum jöfnum',
  'Að reikna styrki í jafnvægi með ICE-töflu og hvenær {5 % reglan} leyfir styttri leiðina',
];

/** A small raised letter or number, kept readable on a phone. */
function Small({ children }: { children: ReactNode }) {
  return <sup className="pointer-coarse:text-[12px]">{children}</sup>;
}

/** The core parts in EFNA3JL05, which Siggi approved on 2027-01-01. */
const CORE = ['1. Stæðan fyrir K', '2. Kc, Kp og hvarfstuðullinn Q', '3. Reikna með ICE-töflu'];

function App() {
  const [screen, setScreen] = useScreen<Screen>('menu', SCREENS);
  const mainRef = useRef<HTMLElement>(null);

  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'jafnvaegisfasti-progress',
    {
      completed: [],
    }
  );

  const completed = useMemo(() => progress.completed ?? [], [progress.completed]);

  // Kanna ends on "Áfram" and part 1 on "Byrja", and each goes on to the phase that follows
  // it, as in Sýrufastinn and Leysnijafnvægi.
  const markCompleted = useCallback(
    (phase: Screen, next: Screen) => {
      if (!completed.includes(phase)) updateProgress({ completed: [...completed, phase] });
      setScreen(next);
    },
    [completed, setScreen, updateProgress]
  );

  // Parts 2 and 3 end in their own result screen, which stays up: the count is recorded as it
  // opens, and the best one is kept for the menu.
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

  const backToMenu = useCallback(() => setScreen('menu'), [setScreen]);

  // Each screen swap starts the new screen at its top with its heading focused:
  // on a phone the page would otherwise stay at the old offset, and focus would
  // fall to <body> with the button that caused the swap. Back on the menu, the
  // next phase not yet done is brought into view on a phone and focused.
  const nextPhase = PHASES.find((phase) => !completed.includes(phase.id))?.id;
  /** Kanna is saved with the parts and is none of the three. */
  const partsDone = PHASES.filter(
    (phase) => phase.id !== 'kanna' && completed.includes(phase.id)
  ).length;
  useScreenTop(screen, {
    target: () =>
      screen === 'menu' && nextPhase
        ? document.querySelector(`[data-phase-card="${nextPhase}"]`)
        : null,
  });
  // A desktop window keeps what the game's own helper did there, at any width:
  // a phase opened from low down the menu, or the menu returned to from the
  // foot of a phase, brings the top of <main> back under the header.
  useRevealTopOnDesktop(mainRef, screen);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100">
      {/* The game's header is the menu's. A section opens with its own bar. */}
      {screen === 'menu' && (
        <Header variant="game" backHref="/efnafraedi/3-ar/games/" gameTitle="Jafnvægisfastinn" />
      )}

      <a href="#main-content" className="skip-link">
        Fara beint í efnið
      </a>

      <main
        ref={mainRef}
        id="main-content"
        className="container mx-auto px-4 py-4 sm:py-8 phone:py-3"
      >
        {screen === 'menu' && (
          <div className="mx-auto max-w-3xl">
            {/* On a phone the card is a flex column, so the overview paragraph can
                follow the cards: they show on the first screen.
                The paragraph says what the parts will do rather than teaching
                it, and holds nothing focusable (design §3 Menu). Only blocks
                without a control move: the paragraph and the reading under the
                cards take order 1, so the card buttons keep their place and
                the tab order is what is seen. */}
            <div className="rounded-2xl bg-white p-4 shadow-2xl sm:p-6 md:p-8 phone:flex phone:flex-col phone:p-3">
              <p className="mb-4 text-warm-600 phone:mb-3">
                Ein tala segir í hvora áttina hvarfið gengur og hvar blandan nær jafnvægi.
              </p>
              <p className="mb-6 text-warm-600 phone:order-1 phone:mb-0 phone:mt-4">
                Mörg efnahvörf ganga ekki alla leið. Eftir verður blanda af hvarfefnum og myndefnum
                í jafnvægi. Hér lærir þú að skrifa jafnvægisfastann, hvað hann segir um blönduna og
                hvernig styrkirnir í jafnvægi eru reiknaðir.
              </p>

              <CoreParts titles={CORE}>
                <div className="grid gap-4 phone:gap-3 phone-land:grid-cols-2">
                  {PHASES.map((phase) => (
                    <Fragment key={phase.id}>
                      <MenuCard
                        tone={phase.tone}
                        icon={phase.icon}
                        title={phase.name}
                        subtitle={phase.description}
                        result={resultOf(phase.id)}
                        data-phase-card={phase.id}
                        onClick={() => setScreen(phase.id)}
                      />
                      {/* Nærmynd draws K on its graph, and Kanna asks for it, so it stands after
                        Kanna (Siggi, 2026-12-28). Never marked done; nothing in it is graded. */}
                      {phase.id === 'kanna' && (
                        <MenuCard
                          tone="naermynd"
                          title="Nærmynd"
                          subtitle="Sameindir í tveimur flöskum. Önnur byrjar með hvarfefnunum, hin með myndefnunum. Hvar enda þær?"
                          onClick={() => setScreen('naermynd')}
                        />
                      )}
                    </Fragment>
                  ))}
                  <PaperCard onClick={() => setScreen('blad')} />
                </div>
              </CoreParts>

              {completed.length > 0 && (
                <MenuProgress onReset={resetProgress} className="mt-6">
                  {partsDone} af 3 hlutum lokið
                </MenuProgress>
              )}

              <div className="mt-6 rounded-lg border border-warm-200 bg-warm-50 p-4 phone:order-1">
                <h2 className="mb-2 font-semibold text-warm-800">Þú lærir</h2>
                <ul className="space-y-1.5 text-sm text-warm-700">
                  {LEARN.map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <span className="mt-0.5 text-orange-700">✓</span>
                      <span>
                        <Unbroken text={line} />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 rounded-lg bg-warm-50 p-4 phone:order-1">
                <h2 className="mb-2 font-semibold text-warm-700">📐 Helstu formúlur</h2>
                <div className="space-y-2 font-mono text-sm text-warm-600">
                  <p>
                    <strong>Jafnvægisstæðan</strong> fyrir aA + bB ⇌ cC + dD:{' '}
                    <span className="whitespace-nowrap">
                      Kc = [C]<Small>c</Small>[D]<Small>d</Small> / ([A]<Small>a</Small>[B]
                      <Small>b</Small>)
                    </span>
                  </p>
                  <p>
                    <strong>Hvarfstuðullinn:</strong> Q er sama stæðan, reiknuð úr hvaða blöndu sem
                    er
                  </p>
                  <p>
                    <strong>Kc og Kp:</strong>{' '}
                    <span className="whitespace-nowrap">
                      Kp = Kc · (R·T)<Small>Δn</Small>
                    </span>
                    , Δn = mól af gasi í myndefnum − mól af gasi í hvarfefnum
                  </p>
                  <p>
                    <strong>Nálgunin:</strong> sleppa má x í nefnaranum ef breytingin er minni en{' '}
                    <span className="whitespace-nowrap">5 %</span> af upphafsstyrknum
                  </p>
                </div>
              </div>

              <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 phone:order-1">
                <h2 className="mb-2 font-semibold text-amber-800">Af hverju jafnvægisfastinn?</h2>
                <p className="text-sm text-amber-700">
                  Í Haber-Bosch-ferlinu er ammóníak búið til úr nitri í andrúmsloftinu og úr því er
                  gerður áburður sem matur milljarða manna byggist á. Úr jafnvægisfastanum er
                  reiknað hve mikið ammóníak getur myndast og hve háan þrýsting þarf til. Sams konar
                  tala segir hve mikið súrefni blóðrauðinn í þér bindur og hve mikið af kalksteini
                  leysist upp í dropasteinshelli.
                </p>
              </div>

              <div className="mt-3 text-center text-xs text-warm-500 phone:order-1">
                <strong>Námsleiðin:</strong> Gaslögmál → <u>Jafnvægisfastinn</u> → Hliðrun jafnvægis
                → Sýrufastinn → Stuðpúðar → pH Títrun → Leysnijafnvægi → Gibbs-orka
              </div>
              <div className="mt-2 text-center text-xs text-warm-500 phone:order-1">
                Kafli 13 — Efnafræði 2e
              </div>
              <MoreGamesLink href="/efnafraedi/3-ar/games/" className="phone:order-1" />
            </div>
          </div>
        )}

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
