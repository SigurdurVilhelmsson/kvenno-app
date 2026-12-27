import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';

import {
  ErrorBoundary,
  Header,
  MenuCard,
  MenuProgress,
  MoreGamesLink,
  Unbroken,
} from '@shared/components';
import type { MenuCardTone } from '@shared/components';
import { useGameProgress } from '@shared/hooks';
import { useRevealTopOnDesktop, useScreenTop } from '@shared/utils';

import { AefaScreen } from './components/AefaScreen';
import { BeitaScreen } from './components/BeitaScreen';
import { KannaScreen } from './components/KannaScreen';
import { NaermyndScreen } from './components/NaermyndScreen';
import { SkiljaScreen } from './components/SkiljaScreen';
import './styles.css';

type Screen = 'menu' | 'naermynd' | 'kanna' | 'skilja' | 'aefa' | 'beita';

type Counted = 'aefa' | 'beita';

interface Progress {
  completed: Screen[];
  /** The best count of each counted section. Absent in progress saved before the counts were. */
  results?: Partial<Record<Counted, { correct: number; total: number }>>;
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
    description: 'Flöskur með ólíkum blöndum. Hvaða stæða gefur alltaf sömu töluna?',
    tone: 'kanna',
  },
  {
    id: 'skilja',
    number: '2',
    name: 'Skilja',
    description: 'Stæðan fyrir K, Kc og Kp, munurinn á Q og K, tengd jafnvægi og ICE-taflan.',
    tone: 2,
    icon: '💡',
  },
  {
    id: 'aefa',
    number: '3',
    name: 'Æfa',
    description:
      'Veldu efnin í stæðuna, finndu áttina, breyttu Kc í Kp og reiknaðu K fyrir nýja jöfnu.',
    tone: 3,
    icon: '✏️',
  },
  {
    id: 'beita',
    number: '4',
    name: 'Beita',
    description: 'Reiknaðu hvar blandan endar með ICE-töflu, í styrk og í hlutþrýstingi.',
    tone: 4,
    icon: '🎯',
  },
];

const LEARN = [
  'Að skrifa jafnvægisstæðu þar sem stuðlarnir verða veldisvísar, og hvers vegna föst efni og hreinir vökvar eru ekki með',
  'Að breyta Kc í Kp með (R·T) í veldinu Δn, þar sem Δn telur aðeins gas',
  'Að bera Q saman við K og sjá í hvora áttina hvarfið gengur',
  'Að reikna K fyrir jöfnu sem er búin til úr öðrum jöfnum',
  'Að reikna styrki í jafnvægi með ICE-töflu, og hvenær {5 % reglan} leyfir styttri leiðina',
];

/** A small raised letter or number, kept readable on a phone. */
function Small({ children }: { children: ReactNode }) {
  return <sup className="pointer-coarse:text-[12px]">{children}</sup>;
}

function App() {
  const [screen, setScreen] = useState<Screen>('menu');
  const mainRef = useRef<HTMLElement>(null);

  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'jafnvaegisfasti-progress',
    {
      completed: [],
    }
  );

  const completed = useMemo(() => progress.completed ?? [], [progress.completed]);

  // Kanna ends on "Áfram" and Skilja on "Byrja", and each goes on to the phase that follows
  // it, as in Sýrufastinn and Leysnijafnvægi.
  const markCompleted = useCallback(
    (phase: Screen, next: Screen) => {
      if (!completed.includes(phase)) updateProgress({ completed: [...completed, phase] });
      setScreen(next);
    },
    [completed, updateProgress]
  );

  // Æfa and Beita end in their own result screen, which stays up: the count is recorded as it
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

  const backToMenu = useCallback(() => setScreen('menu'), []);

  // Each screen swap starts the new screen at its top with its heading focused:
  // on a phone the page would otherwise stay at the old offset, and focus would
  // fall to <body> with the button that caused the swap. Back on the menu, the
  // next phase not yet done is brought into view on a phone and focused.
  const nextPhase = PHASES.find((phase) => !completed.includes(phase.id))?.id;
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
        Fara beint í efni
      </a>

      <main
        ref={mainRef}
        id="main-content"
        className="container mx-auto px-4 py-4 sm:py-8 phone:py-3"
      >
        {screen === 'menu' && (
          <div className="mx-auto max-w-3xl">
            {/* On a phone the card is a flex column, so the overview paragraph can
                follow the four phases: every phase shows on the first screen.
                The paragraph says what the phases will do rather than teaching
                it, and holds nothing focusable (design §3 Menu). Only blocks
                without a control move: the paragraph and the reading under the
                phases take order 1, so the phase buttons keep their place and
                the tab order is what is seen. */}
            <div className="rounded-2xl bg-white p-4 shadow-2xl sm:p-6 md:p-8 phone:flex phone:flex-col phone:p-3">
              <p className="mb-4 text-warm-600 phone:mb-3">
                Ein tala segir í hvora áttina hvarfið gengur og hvar blandan nær jafnvægi.
              </p>
              <h2 className="mb-2 text-2xl font-bold text-warm-800 phone:mb-2 phone:text-xl">
                Fjórir áfangar
              </h2>
              <p className="mb-6 text-warm-600 phone:order-1 phone:mb-0 phone:mt-4">
                Mörg efnahvörf ganga ekki alla leið. Eftir verður blanda af hvarfefnum og myndefnum
                í jafnvægi. Hér lærir þú að skrifa jafnvægisfastann, hvað hann segir um blönduna og
                hvernig styrkirnir í jafnvægi eru reiknaðir.
              </p>

              {/* Nærmynd: the approach to equilibrium, drawn. Not one of the four phases
                  and never marked done; nothing in it is graded. */}
              <MenuCard
                tone="naermynd"
                title="Nærmynd"
                subtitle="Sameindir í tveimur flöskum. Önnur byrjar með hvarfefnunum, hin með myndefnunum. Hvar enda þær?"
                className="mb-4 phone:mb-3"
                onClick={() => setScreen('naermynd')}
              />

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

              {completed.length > 0 && (
                <MenuProgress onReset={resetProgress} className="mt-6">
                  {completed.length} af 4 áföngum lokið
                </MenuProgress>
              )}

              <div className="mt-6 rounded-lg border border-warm-200 bg-warm-50 p-4 phone:order-1">
                <h3 className="mb-2 font-semibold text-warm-800">Þú lærir</h3>
                <ul className="space-y-1.5 text-sm text-warm-700">
                  {LEARN.map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <span className="mt-0.5 text-orange-500">✓</span>
                      <span>
                        <Unbroken text={line} />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 rounded-lg bg-warm-50 p-4 phone:order-1">
                <h3 className="mb-2 font-semibold text-warm-700">📐 Lykilformúlur</h3>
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
                <h3 className="mb-2 font-semibold text-amber-800">Af hverju jafnvægisfastinn?</h3>
                <p className="text-sm text-amber-700">
                  Í Haber-Bosch-ferlinu er ammóníak búið til úr nitri í andrúmsloftinu, og úr því er
                  gerður áburður sem matur milljarða manna byggist á. Úr jafnvægisfastanum er
                  reiknað hve mikið ammóníak getur myndast og hve háan þrýsting þarf til. Sams konar
                  tala segir hve mikið súrefni blóðrauðinn í þér bindur og hve mikið af kalksteini
                  leysist upp í dropasteinshelli.
                </p>
              </div>

              <div className="mt-3 text-center text-xs text-warm-500 phone:order-1">
                <strong>Námsleiðin:</strong> Gaslögmál → <u>Jafnvægisfastinn</u> → Hliðrun jafnvægis
                → Sýrufastinn → Stuðpúðar → pH Títrun → Leysnijafnvægi → Varmafræði
              </div>
              <div className="mt-2 text-center text-xs text-warm-400 phone:order-1">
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
