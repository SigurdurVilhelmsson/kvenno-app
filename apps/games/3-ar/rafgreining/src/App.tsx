import { type ReactNode } from 'react';

import {
  CoreParts,
  ErrorBoundary,
  Header,
  MenuCard,
  MenuProgress,
  MoreGamesLink,
  bestCorrect,
  resultLabel,
} from '@shared/components';
import type { MenuCardTone, SectionProps, UncountedProps } from '@shared/components';
import { PaperCard } from '@shared/components/PaperTasks';
import { useScreen } from '@shared/hooks';
import { useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { BladScreen } from './components/BladScreen';
import { KannaScreen } from './components/KannaScreen';
import { MassiScreen } from './components/MassiScreen';
import { RafhudunScreen } from './components/RafhudunScreen';
import { RafkeridScreen } from './components/RafkeridScreen';
import { StraumurScreen } from './components/StraumurScreen';
import { VatnslausnirScreen } from './components/VatnslausnirScreen';
import { KANNA_TITLE } from './data/kanna';
import { MASSI_TITLE } from './data/massi';
import { RAFHUDUN_TITLE } from './data/rafhudun';
import { RAFKERID_TITLE } from './data/rafkerid';
import { STRAUMUR_TITLE } from './data/straumur';
import { VATNSLAUSNIR_TITLE } from './data/vatnslausnir';

type Counted = 'rafkerid' | 'vatnslausnir' | 'straumur' | 'rafhudun';
type Uncounted = 'kanna' | 'massi';
type Screen = 'menu' | 'blad' | Uncounted | Counted;

/** What the game remembers: the two uncounted parts, and the best run of each counted one. */
export interface Progress {
  kanna: boolean;
  massi: boolean;
  results: Partial<Record<Counted, { correct: number; total: number }>>;
}

export const PROGRESS_KEY = 'rafgreining-progress';
const DEFAULT_PROGRESS: Progress = { kanna: false, massi: false, results: {} };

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

/** Every part in the order they build on each other. The second search opens the way to Q = I · t. */
const PARTS: readonly (CountedPart | UncountedPart)[] = [
  {
    id: 'kanna',
    title: KANNA_TITLE,
    description: 'Hvað gerist þegar spennugjafi ýtir á móti galvaníkeri?',
    Pages: KannaScreen,
  },
  {
    id: 'rafkerid',
    tone: 1,
    icon: '🔌',
    title: RAFKERID_TITLE,
    description: 'Hvert fara rafeindirnar og jónirnar og hvað myndast úr bráðnu salti?',
    Section: RafkeridScreen,
  },
  {
    id: 'vatnslausnir',
    tone: 2,
    icon: '💧',
    title: VATNSLAUSNIR_TITLE,
    description: 'Hvort hvarfast saltið eða vatnið? Lestu svarið úr töflu um E°.',
    Section: VatnslausnirScreen,
  },
  {
    id: 'massi',
    title: MASSI_TITLE,
    description: 'Silfraðu skeið og finndu hvað ræður því hve mikið sest á hana.',
    Pages: MassiScreen,
  },
  {
    id: 'straumur',
    tone: 3,
    icon: '⚖️',
    title: STRAUMUR_TITLE,
    description: 'Reiknaðu massa, tíma og straum, og farðu líka öfuga leið.',
    Section: StraumurScreen,
  },
  {
    id: 'rafhudun',
    tone: 4,
    icon: '🥄',
    title: RAFHUDUN_TITLE,
    description: 'Silfurhúð á skeið, hreinn kopar og ál úr súráli.',
    Section: RafhudunScreen,
  },
];
const isCounted = (part: CountedPart | UncountedPart): part is CountedPart => 'Section' in part;
const COUNTED = PARTS.filter(isCounted);

/** Every screen: the menu, and the sections by the names their addresses carry. */
const SCREENS: readonly Screen[] = ['menu', 'blad', ...PARTS.map(({ id }) => id)];

/** The parts to take first in EFNA3RL05, from the list Siggi approved (2026-12-31). */
const CORE = ['1. Rafkerið', '3. Frá straumi til massa'];

function App() {
  const [screen, setScreen] = useScreen<Screen>('menu', SCREENS);
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    PROGRESS_KEY,
    DEFAULT_PROGRESS
  );
  const { results } = progress;
  const isDone = ({ id }: CountedPart | UncountedPart) =>
    id === 'kanna' || id === 'massi' ? progress[id] : results[id] !== undefined;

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
      <Header variant="game" backHref="/efnafraedi/3-ar/games/" gameTitle="Rafgreining" />
      <main className="mx-auto max-w-3xl p-4 md:p-8 phone:p-3">
        <div className="rounded-2xl bg-white p-4 shadow-2xl sm:p-6 md:p-8 phone:p-3">
          <p className="mb-8 text-center text-warm-600 phone:mb-3">
            Rafmagn getur knúið hvörf sem gerast aldrei af sjálfu sér. Hvað myndast þá og hve mikið?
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
            <h2 className="mb-2 font-semibold text-warm-700">Helstu formúlur</h2>
            <div className="space-y-2 text-sm text-warm-600">
              <p>
                <strong>Hleðsla:</strong>{' '}
                <span className="whitespace-nowrap">Q = I · t = n(e⁻) · F</span> og F er{' '}
                <span className="whitespace-nowrap">96 485 C/mól</span>
              </p>
              <p>
                <strong>Orka:</strong> spenna sinnum hleðsla,{' '}
                <span className="whitespace-nowrap">1 V · 1 C = 1 J</span>
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 phone:mt-4">
            <h2 className="mb-2 font-semibold text-amber-800">Af hverju rafgreining?</h2>
            <p className="text-sm text-amber-700">
              Allt nýtt ál er unnið með rafgreiningu og álverin nota stóran hluta af öllu rafmagni
              sem framleitt er á Íslandi. Klór, lútur og vetni eru líka framleidd svona og í hvert
              sinn sem sími er hlaðinn er rafhlaðan rafker.
            </p>
          </div>

          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> Rafeindabygging → Lotubundnir eiginleikar → Oxun og afoxun
            → Galvaníker → <u>Rafgreining</u> → Kjarnahvörf → Helmingunartími → Kjarnorka
          </div>
          <div className="mt-2 text-center text-xs text-warm-500">Kafli 17 — Efnafræði 2e</div>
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
