import { type ReactNode } from 'react';

import {
  CoreParts,
  ErrorBoundary,
  Header,
  MenuCard,
  MenuProgress,
  MoreGamesLink,
  Unbroken,
  bestCorrect,
  resultLabel,
} from '@shared/components';
import type { MenuCardTone, SectionProps, UncountedProps } from '@shared/components';
import { PaperCard } from '@shared/components/PaperTasks';
import { useScreen } from '@shared/hooks';
import { useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { BindiorkaScreen } from './components/BindiorkaScreen';
import { BladScreen } from './components/BladScreen';
import { FerillinnScreen } from './components/FerillinnScreen';
import { KannaScreen } from './components/KannaScreen';
import { KedjaScreen } from './components/KedjaScreen';
import { KjarnaeindScreen } from './components/KjarnaeindScreen';
import { KlofnunScreen } from './components/KlofnunScreen';
import { OfnScreen } from './components/OfnScreen';
import { OrkanScreen } from './components/OrkanScreen';
import { BINDIORKA_TITLE } from './data/bindiorka';
import { FERILLINN_TITLE } from './data/ferillinn';
import { KANNA_TITLE } from './data/kanna';
import { KEDJA_TITLE } from './data/kedja';
import { KJARNAEIND_TITLE } from './data/kjarnaeind';
import { KLOFNUN_TITLE } from './data/klofnun';
import { OFN_TITLE } from './data/ofn';
import { ORKAN_TITLE } from './data/orkan';

type Counted = 'bindiorka' | 'kjarnaeind' | 'klofnun' | 'orkan' | 'ofn';
type Uncounted = 'kanna' | 'ferillinn' | 'kedja';
type Screen = 'menu' | 'blad' | Uncounted | Counted;

/** What the game remembers: the uncounted parts, and the best run of each counted one. */
export interface Progress extends Record<Uncounted, boolean> {
  results: Partial<Record<Counted, { correct: number; total: number }>>;
}

export const PROGRESS_KEY = 'kjarnorka-progress';
const DEFAULT_PROGRESS: Progress = { kanna: false, ferillinn: false, kedja: false, results: {} };

interface CountedPart {
  id: Counted;
  tone: MenuCardTone;
  icon: string;
  title: string;
  description: string;
  Section: (props: SectionProps) => ReactNode;
}

interface UncountedPart {
  id: Uncounted;
  title: string;
  description: string;
  Pages: (props: UncountedProps) => ReactNode;
}

/** Every part in the order they build on each other, each search right before what it opens. */
const PARTS: readonly (CountedPart | UncountedPart)[] = [
  {
    id: 'kanna',
    title: KANNA_TITLE,
    description: 'Vega eindirnar jafnmikið og kjarninn sem er gerður úr þeim?',
    Pages: KannaScreen,
  },
  {
    id: 'bindiorka',
    tone: 1,
    icon: '⚖️',
    title: BINDIORKA_TITLE,
    description: 'Reiknaðu frá massa atóms í töflu til orkunnar sem heldur kjarnanum saman.',
    Section: BindiorkaScreen,
  },
  {
    id: 'ferillinn',
    title: FERILLINN_TITLE,
    description: 'Mældu kjarnana einn af öðrum og finndu þann fastast bundna.',
    Pages: FerillinnScreen,
  },
  {
    id: 'kjarnaeind',
    tone: 2,
    icon: '⛰️',
    title: KJARNAEIND_TITLE,
    description: 'Berðu saman stöðugleika kjarna og lestu af ferlinum.',
    Section: KjarnaeindScreen,
  },
  {
    id: 'klofnun',
    tone: 3,
    icon: '💥',
    title: KLOFNUN_TITLE,
    description: 'Stilltu hvörfin og segðu til um hvenær orka losnar.',
    Section: KlofnunScreen,
  },
  {
    id: 'orkan',
    tone: 4,
    icon: '☀️',
    title: ORKAN_TITLE,
    description: 'Hve mikil orka fæst úr einu hvarfi, úr einu grammi og á einum sólarhring?',
    Section: OrkanScreen,
  },
  {
    id: 'kedja',
    title: KEDJA_TITLE,
    description: 'Hvenær heldur hvarfið áfram af sjálfu sér og hvernig er því stýrt?',
    Pages: KedjaScreen,
  },
  {
    id: 'ofn',
    tone: 1,
    icon: '🏭',
    title: OFN_TITLE,
    description: 'Hvað gerir hver hluti ofnsins og hvað er eftir þegar slökkt er á honum?',
    Section: OfnScreen,
  },
];
const isCounted = (part: CountedPart | UncountedPart): part is CountedPart => 'Section' in part;
const COUNTED = PARTS.filter(isCounted);

/** Every screen: the menu, and the sections by the names their addresses carry. */
const SCREENS: readonly Screen[] = ['menu', 'blad', ...PARTS.map(({ id }) => id)];

/** The parts to take first in EFNA3RL05, from the list Siggi approved (2026-12-31). */
const CORE = [
  '1. Massarýrð og bindiorka',
  '2. Bindiorka á hverja kjarnaeind',
  '3. Klofnun og samruni',
];

function App() {
  const [screen, setScreen] = useScreen<Screen>('menu', SCREENS);
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    PROGRESS_KEY,
    DEFAULT_PROGRESS
  );
  const { results } = progress;
  const isDone = ({ id }: CountedPart | UncountedPart) =>
    id === 'kanna' || id === 'ferillinn' || id === 'kedja'
      ? progress[id]
      : results[id] !== undefined;

  // Back on the menu a phone reveals the first card not yet done, and focus goes to it.
  const started = PARTS.some(isDone);
  const nextCard = PARTS.find((part) => !isDone(part))?.id;
  useScreenTop(screen, {
    anyWidth: true,
    target: () =>
      screen === 'menu' && started && nextCard
        ? document.querySelector(`[data-level-card="${nextCard}"]`)
        : null,
  });

  const toMenu = () => setScreen('menu');

  if (screen === 'blad') return <BladScreen onBack={toMenu} />;
  if (screen !== 'menu') {
    const part = PARTS.find(({ id }) => id === screen)!;
    return (
      <main className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100 px-3 py-4 sm:p-4 phone:pt-2">
        {isCounted(part) ? (
          <part.Section
            onBack={toMenu}
            onComplete={(correct, total) => {
              const best = results[part.id];
              updateProgress({
                results: {
                  ...results,
                  [part.id]: {
                    correct: bestCorrect(best?.correct, best?.total, correct, total),
                    total,
                  },
                },
              });
            }}
          />
        ) : (
          <part.Pages onBack={toMenu} onComplete={() => updateProgress({ [part.id]: true })} />
        )}
      </main>
    );
  }

  // The numbered parts are what the course asks for, and here every counted part is numbered.
  const done = COUNTED.filter(isDone).length;
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100">
      <Header variant="game" backHref="/efnafraedi/3-ar/games/" gameTitle="Kjarnorka" />
      <main className="mx-auto max-w-3xl p-4 md:p-8 phone:p-3">
        <div className="rounded-2xl bg-white p-4 shadow-2xl sm:p-6 md:p-8 phone:p-3">
          <p className="mb-8 text-center text-warm-600 phone:mb-3">
            Eitt gramm af úrani gefur jafnmikla orku og rúmt tonn af jarðgasi. Hvaðan kemur hún og
            hvernig er henni stýrt?
          </p>

          <CoreParts titles={CORE}>
            <div className="space-y-4 phone:space-y-3">
              {PARTS.map((part) => {
                const counted = isCounted(part);
                const best = counted ? results[part.id] : undefined;
                return (
                  <MenuCard
                    key={part.id}
                    tone={counted ? part.tone : 'kanna'}
                    icon={counted ? part.icon : undefined}
                    data-level-card={part.id}
                    onClick={() => setScreen(part.id)}
                    title={part.title}
                    description={part.description}
                    result={isDone(part) ? resultLabel(best?.correct, best?.total) : null}
                  />
                );
              })}
              <PaperCard onClick={() => setScreen('blad')} />
            </div>
          </CoreParts>

          <div className="mt-6 rounded-xl bg-warm-50 p-4 phone:mt-4">
            <h2 className="mb-2 font-semibold text-warm-700">Jöfnurnar tvær</h2>
            <div className="space-y-2 text-sm text-warm-600">
              <p>
                <strong>Massarýrð:</strong> massi lausu eindanna − massi kjarnans
              </p>
              <p>
                <strong>Orkan:</strong> <Unbroken text="{E = Δm · c²}" />, með Δm í kg
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 phone:mt-4">
            <h2 className="mb-2 font-semibold text-amber-800">Af hverju kjarnorka?</h2>
            <p className="text-sm text-amber-700">
              Á Íslandi er ekkert kjarnorkuver, en orkan sem við notum kemur samt úr kjörnum. Sólin
              fær orku sína úr samruna og knýr regnið og fossana. Um helmingur varmans sem streymir
              upp úr jörðinni verður til þegar úran, þóríum og kalíum sundrast.
            </p>
          </div>

          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> Rafeindabygging → Lotubundnir eiginleikar → Oxun og afoxun
            → Galvaníker → Rafgreining → Kjarnahvörf → Helmingunartími → <u>Kjarnorka</u>
          </div>
          <div className="mt-2 text-center text-xs text-warm-500">Kafli 21 — Efnafræði 2e</div>
          <MoreGamesLink href="/efnafraedi/3-ar/games/" />

          {started && (
            <MenuProgress onReset={resetProgress} className="mt-6 phone:mt-4">
              {done} af {COUNTED.length} hlutum lokið
            </MenuProgress>
          )}
        </div>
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
