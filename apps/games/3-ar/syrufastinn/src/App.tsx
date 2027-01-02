import { Fragment, useCallback, useMemo, useRef } from 'react';

import {
  CoreParts,
  ErrorBoundary,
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

import { RodunScreen, UpphafScreen } from './components/Aefingar';
import { ApplyScreen } from './components/ApplyScreen';
import { BladScreen } from './components/BladScreen';
import { ExploreScreen } from './components/ExploreScreen';
import { GrunnurScreen } from './components/GrunnurScreen';
import { NaermyndScreen } from './components/NaermyndScreen';
import { PracticeScreen } from './components/PracticeScreen';
import { UnderstandScreen } from './components/UnderstandScreen';
import { GRUNNUR_SUBTITLE, GRUNNUR_TITLE } from './data/grunnur';
import { PRACTICE_PROBLEMS } from './data/problems';
import { RODUN_CARD, RODUN_TITLE } from './data/rodun';
import { UPPHAF_CARD, UPPHAF_TITLE } from './data/upphafsstyrkur';
import './styles.css';

/** Every screen: the menu, and the sections by the names their addresses carry. */
const SCREENS = [
  'menu',
  'naermynd',
  'grunnur',
  'kanna',
  'skilja',
  'rodun',
  'aefa',
  'upphaf',
  'beita',
  'blad',
] as const;
type Screen = (typeof SCREENS)[number];
/** The sections that end in a count: the practice before the phases, and two of the phases. */
type Counted = 'grunnur' | 'rodun' | 'aefa' | 'upphaf' | 'beita';
const COUNTED: readonly Screen[] = [
  'grunnur',
  'rodun',
  'aefa',
  'upphaf',
  'beita',
] satisfies Counted[];

interface Progress {
  completed: Screen[];
  /** The best count of each counted phase. Absent in progress saved before the counts were. */
  results?: Partial<Record<Counted, { correct: number; total: number }>>;
}

const NUMBER_WORDS = ['Núll', 'Eitt', 'Tvö', 'Þrjú', 'Fjögur', 'Fimm', 'Sex', 'Sjö', 'Átta', 'Níu'];

/** The practice that follows a part (2027-01-01): what the course's tests ask of it. */
const PRACTICE_AFTER: Partial<
  Record<Screen, { id: 'rodun' | 'upphaf'; icon: string; title: string; subtitle: string }>
> = {
  skilja: { id: 'rodun', icon: '📶', title: RODUN_TITLE, subtitle: RODUN_CARD },
  aefa: { id: 'upphaf', icon: '⏪', title: UPPHAF_TITLE, subtitle: UPPHAF_CARD },
};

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
    description: 'Mældu pH í sömu sýru við ólíkan styrk. Ekkert rétt eða rangt.',
    tone: 'kanna',
  },
  {
    id: 'skilja',
    name: '1. Sýrufastajafnan',
    description: 'ICE-taflan sett upp og hvaðan nálgunin kemur.',
    tone: 1,
    icon: '💡',
  },
  {
    id: 'aefa',
    name: '2. pH veikrar sýru',
    // The count is the data's: the card said five for two months after the set grew to seven.
    description: `${NUMBER_WORDS[PRACTICE_PROBLEMS.length] ?? PRACTICE_PROBLEMS.length} dæmi í þremur skrefum, með vísbendingum og 5 % reglunni.`,
    tone: 2,
    icon: '✏️',
  },
  {
    id: 'beita',
    name: '3. Ka, Kb og klofnunarhlutfall',
    description: 'Blönduð dæmi. Í sumum þeirra bregst nálgunin.',
    tone: 3,
    icon: '🎯',
  },
];

/** The core parts in EFNA3JL05, which Siggi approved on 2027-01-01. */
const CORE = [
  'Sýrur, basar og pH',
  '1. Sýrufastajafnan',
  RODUN_TITLE,
  '2. pH veikrar sýru',
  UPPHAF_TITLE,
  '3. Ka, Kb og klofnunarhlutfall',
];

function App() {
  const [screen, setScreen] = useScreen<Screen>('menu', SCREENS);
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'syrufastinn-progress',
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
    const counted = COUNTED.includes(phase) ? progress.results?.[phase as Counted] : undefined;
    if (counted) return `${counted.correct} af ${counted.total} rétt`;
    return completed.includes(phase) ? 'Lokið' : null;
  };

  const practiceCard = (after: Screen) => {
    const practice = PRACTICE_AFTER[after];
    if (!practice) return null;
    const { id, icon, title, subtitle } = practice;
    return (
      <MenuCard
        tone="aefing"
        icon={icon}
        title={title}
        subtitle={subtitle}
        result={resultOf(id)}
        data-phase-card={id}
        onClick={() => openSection(id)}
      />
    );
  };

  const backToMenu = useCallback(() => setScreen('menu'), [setScreen]);

  // The practice before the phases is no phase. Left unfinished, it is the card the menu
  // returns to; once it has a count, the menu goes on to the next phase as from any other.
  const leftFrom = useRef<Screen>('menu');
  const openSection = useCallback(
    (section: Screen) => {
      leftFrom.current = section;
      setScreen(section);
    },
    [setScreen]
  );

  // Each screen swap starts the new screen at its top with its heading focused:
  // the page would otherwise stay at the old offset, and focus would fall to
  // <body> with the button that caused the swap. At every width, since a
  // section's bar is the top of its page and "Áfram" at the foot of one section
  // opens the next. Back on the menu, the next phase not yet done is focused,
  // and on a phone revealed.
  const nextPhase = PHASES.find((phase) => !completed.includes(phase.id))?.id;
  /** Kanna and the practice before it are saved with the parts and are none of the three. */
  const partsDone = PHASES.filter(
    (phase) => phase.id !== 'kanna' && completed.includes(phase.id)
  ).length;
  useScreenTop(screen, {
    anyWidth: true,
    target: () => {
      if (screen !== 'menu') return null;
      const card =
        leftFrom.current === 'grunnur' && !completed.includes('grunnur') ? 'grunnur' : nextPhase;
      return card ? document.querySelector(`[data-phase-card="${card}"]`) : null;
    },
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100">
      {/* The game's header is the menu's. A section opens with its own bar. */}
      {screen === 'menu' && (
        <Header variant="game" backHref="/efnafraedi/3-ar/games/" gameTitle="Sýrufastinn" />
      )}

      <a href="#main-content" className="skip-link">
        Fara beint í efnið
      </a>

      <main id="main-content" className="container mx-auto px-4 py-4 sm:py-8 phone:py-3">
        {screen === 'menu' && (
          <div className="mx-auto max-w-3xl">
            {/* On a phone the card is a flex column, so the overview paragraph can
                follow the cards: they show on the first screen.
                The paragraph says what the parts will do rather than teaching
                anything, and holds nothing focusable (design §3 Menu). Only
                blocks without a control move: the paragraph and the reading
                under the phases take order 1, so the phase buttons keep their
                place and the tab order is what is seen. */}
            <div className="rounded-2xl bg-white p-4 shadow-2xl sm:p-6 md:p-8 phone:flex phone:flex-col phone:p-3">
              <p className="mb-4 text-warm-600 phone:mb-3">
                Sýrufastinn Ka segir til um hve mikið veik sýra klofnar í vatni. Hér reiknar þú hann
                úr mælingum og notar hann svo til að finna pH.
              </p>
              <p className="mb-6 text-warm-600 phone:order-1 phone:mb-0 phone:mt-4">
                Í pH Títrun og Stuðpúðum færðu pKa gefið upp í dæmum. Hér kemur talan sjálf: hvaðan
                hún fæst, af hverju hún breytist ekki með styrknum og hvers vegna nálgunin sem allir
                nota stenst næstum alltaf en ekki alveg alltaf.
              </p>

              <CoreParts titles={CORE}>
                <div className="grid gap-4 phone:gap-3 phone-land:grid-cols-2">
                  {/* Sýrur, basar og pH: the first half of the chapter, which the rest takes as
                    known, so it opens the menu (Siggi, 2026-12-28). A practice with a count of its
                    own, and none of the three parts. */}
                  <MenuCard
                    tone="aefing"
                    icon="🍋"
                    title={GRUNNUR_TITLE}
                    subtitle={GRUNNUR_SUBTITLE}
                    result={resultOf('grunnur')}
                    data-phase-card="grunnur"
                    onClick={() => openSection('grunnur')}
                  />
                  {PHASES.map((phase) => (
                    <Fragment key={phase.id}>
                      <MenuCard
                        tone={phase.tone}
                        icon={phase.icon}
                        title={phase.name}
                        subtitle={phase.description}
                        result={resultOf(phase.id)}
                        data-phase-card={phase.id}
                        onClick={() => openSection(phase.id)}
                      />
                      {/* Nærmynd gives the answer Kanna asks for, so it stands after Kanna (Siggi,
                        2026-12-28). Never marked done; nothing in it is graded. */}
                      {phase.id === 'kanna' && (
                        <MenuCard
                          tone="naermynd"
                          title="Nærmynd"
                          subtitle="Sjáðu sameindirnar: veik sýra þynnt og veik sýra borin saman við sterka."
                          onClick={() => openSection('naermynd')}
                        />
                      )}
                      {practiceCard(phase.id)}
                    </Fragment>
                  ))}
                  <PaperCard onClick={() => openSection('blad')} />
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
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-orange-700">✓</span>
                    <span>
                      Hvað sýrufastinn Ka segir um veika sýru og hvernig hann er reiknaður úr mældu
                      pH
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-orange-700">✓</span>
                    <span>Að reikna pH veikrar sýru með nálguninni x = √(Ka · C)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-orange-700">✓</span>
                    <span>
                      Að athuga með 5 % reglunni hvort nálgunin dugir og hvað er til ráða ef hún
                      dugir ekki
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 text-orange-700">✓</span>
                    <span>Að finna basafasta Kb fyrir samoka basa sýrunnar út frá Ka</span>
                  </li>
                </ul>
              </div>

              <div className="mt-6 rounded-lg bg-warm-50 p-4 phone:order-1">
                <h2 className="mb-2 font-semibold text-warm-700">📐 Helstu formúlur</h2>
                {/* A formula wraps as a whole, onto the line below its label, rather
                    than breaking between its terms on a phone. */}
                <p className="mb-2 text-sm text-warm-600">
                  C er styrkur sýrunnar í upphafi og x er styrkur H⁺ þegar jafnvægi er náð.
                </p>
                <div className="space-y-2 font-mono text-sm text-warm-600">
                  <p>
                    <strong>Sýrufasti:</strong>{' '}
                    <span className="whitespace-nowrap">Ka = x² / (C − x)</span>
                  </p>
                  <p>
                    <strong>Nákvæm lausn:</strong>{' '}
                    <span className="whitespace-nowrap">x² + Ka·x − Ka·C = 0</span>
                  </p>
                  <p>
                    <strong>Nálgun:</strong>{' '}
                    <span className="whitespace-nowrap">x ≈ √(Ka · C)</span>, gildir ef{' '}
                    <span className="whitespace-nowrap">x/C &lt; 5 %</span>
                  </p>
                  <p>
                    <strong>Samoka par:</strong>{' '}
                    <span className="whitespace-nowrap">Ka · Kb = Kw</span>{' '}
                    <span className="whitespace-nowrap">= 1,0 × 10⁻¹⁴</span>
                  </p>
                </div>
              </div>

              <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 phone:order-1">
                <h2 className="mb-2 font-semibold text-amber-800">Af hverju sýrufastinn?</h2>
                <p className="text-sm text-amber-700">
                  pH blóðsins helst við 7,4 af því að kolsýra og bíkarbónat eru í jafnvægi sem
                  sýrufastinn ákveður. Sýrufasti ræður því líka hversu mikið af lyfi kemst gegnum
                  magavegginn, af hverju súrt regn leysir upp kalkstein og hvers vegna edik bragðast
                  súrt en er samt innan við eitt prósent klofið. Ka er talan sem gerir „veik sýra“
                  að mælanlegri stærð í stað lýsingarorðs.
                </p>
              </div>

              <div className="mt-3 text-center text-xs text-warm-500 phone:order-1">
                <strong>Námsleiðin:</strong> Gaslögmál → Jafnvægisfastinn → Hliðrun jafnvægis →{' '}
                <u>Sýrufastinn</u> → Stuðpúðar → pH Títrun → Leysnijafnvægi → Gibbs-orka
              </div>
              <div className="mt-2 text-center text-xs text-warm-500 phone:order-1">
                Kafli 14 — Efnafræði 2e
              </div>
              <MoreGamesLink href="/efnafraedi/3-ar/games/" className="phone:order-1" />
            </div>
          </div>
        )}

        {screen === 'naermynd' && <NaermyndScreen onBack={backToMenu} />}

        {screen === 'grunnur' && (
          <GrunnurScreen
            onComplete={(correct, total) => recordResult('grunnur', correct, total)}
            onBack={backToMenu}
          />
        )}

        {screen === 'kanna' && (
          <ExploreScreen onComplete={() => markCompleted('kanna', 'skilja')} onBack={backToMenu} />
        )}

        {screen === 'skilja' && (
          <UnderstandScreen
            onComplete={() => markCompleted('skilja', 'aefa')}
            onBack={backToMenu}
          />
        )}

        {screen === 'rodun' && (
          <RodunScreen
            onComplete={(correct, total) => recordResult('rodun', correct, total)}
            onBack={backToMenu}
          />
        )}

        {screen === 'upphaf' && (
          <UpphafScreen
            onComplete={(correct, total) => recordResult('upphaf', correct, total)}
            onBack={backToMenu}
          />
        )}

        {screen === 'aefa' && (
          <PracticeScreen
            onComplete={(correct, total) => recordResult('aefa', correct, total)}
            onBack={backToMenu}
          />
        )}

        {screen === 'blad' && <BladScreen onBack={backToMenu} />}

        {screen === 'beita' && (
          <ApplyScreen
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
