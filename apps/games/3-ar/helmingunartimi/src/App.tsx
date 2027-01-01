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

import { BergScreen } from './components/BergScreen';
import { BladScreen } from './components/BladScreen';
import { HeilirScreen } from './components/HeilirScreen';
import { KannaScreen } from './components/KannaScreen';
import { KlukkanScreen } from './components/KlukkanScreen';
import { KolefniScreen } from './components/KolefniScreen';
import { SkammturScreen } from './components/SkammturScreen';
import { StudullScreen } from './components/StudullScreen';
import { VirkniScreen } from './components/VirkniScreen';
import { BERG_TITLE } from './data/berg';
import { HEILIR_TITLE } from './data/heilir';
import { KANNA_TITLE } from './data/kanna';
import { KLUKKAN_TITLE } from './data/klukkan';
import { KOLEFNI_TITLE } from './data/kolefni';
import { STUDULL_TITLE } from './data/reiknad';
import { SKAMMTUR_TITLE } from './data/skammtur';
import { VIRKNI_TITLE } from './data/virkni';

type Counted = 'heilir' | 'studull' | 'virkni' | 'kolefni' | 'berg' | 'skammtur';
type Uncounted = 'kanna' | 'klukkan';
type Screen = 'menu' | 'blad' | Uncounted | Counted;

/** What the game remembers: the two uncounted parts, and the best run of each counted one. */
export interface Progress {
  kanna: boolean;
  klukkan: boolean;
  results: Partial<Record<Counted, { correct: number; total: number }>>;
}

export const PROGRESS_KEY = 'helmingunartimi-progress';
const DEFAULT_PROGRESS: Progress = { kanna: false, klukkan: false, results: {} };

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

/** Every part in the order they build on each other. The crystal opens the way to dating rock. */
const PARTS: readonly (CountedPart | UncountedPart)[] = [
  {
    id: 'kanna',
    title: KANNA_TITLE,
    description: 'Hver af 400 kjörnum sundrast næst og hve margir eru eftir?',
    Pages: KannaScreen,
  },
  {
    id: 'heilir',
    tone: 1,
    icon: '⏳',
    title: HEILIR_TITLE,
    description: 'Helmingaðu einu sinni fyrir hvern helmingunartíma, áfram og aftur á bak.',
    Section: HeilirScreen,
  },
  {
    id: 'studull',
    tone: 2,
    icon: '🧮',
    title: STUDULL_TITLE,
    description: 'Reiknaðu magn, tíma og helmingunartíma með k og ln.',
    Section: StudullScreen,
  },
  {
    id: 'virkni',
    tone: 3,
    icon: '📟',
    title: VIRKNI_TITLE,
    description: 'Hve margar sundranir á sekúndu og hvað telur Geiger-neminn?',
    Section: VirkniScreen,
  },
  {
    id: 'kolefni',
    tone: 4,
    icon: '🪵',
    title: KOLEFNI_TITLE,
    description: 'Hve langt er síðan viðurinn, beinið eða línið var lifandi?',
    Section: KolefniScreen,
  },
  {
    id: 'klukkan',
    title: KLUKKAN_TITLE,
    description: 'Láttu úran verða að blýi þar til þú veist aldur kristallanna.',
    Pages: KlukkanScreen,
  },
  {
    id: 'berg',
    tone: 1,
    icon: '🪨',
    title: BERG_TITLE,
    description: 'Reiknaðu aldur bergs úr úraninu sem er eftir og blýinu sem hefur myndast.',
    Section: BergScreen,
  },
  {
    id: 'skammtur',
    tone: 2,
    icon: '🩻',
    title: SKAMMTUR_TITLE,
    description: 'Hve mikla orku tekur líkaminn í sig og hve skaðleg er hún?',
    Section: SkammturScreen,
  },
];
const isCounted = (part: CountedPart | UncountedPart): part is CountedPart => 'Section' in part;
const COUNTED = PARTS.filter(isCounted);

/** Every screen: the menu, and the sections by the names their addresses carry. */
const SCREENS: readonly Screen[] = ['menu', 'blad', ...PARTS.map(({ id }) => id)];

/** The parts to take first in EFNA3RL05, from the list Siggi approved (2026-12-31). */
const CORE = [
  '1. Helmingað í huganum',
  '2. Reiknað með sundrunarstuðli',
  '4. Aldur með kolefni-14',
];

function App() {
  const [screen, setScreen] = useScreen<Screen>('menu', SCREENS);
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    PROGRESS_KEY,
    DEFAULT_PROGRESS
  );
  const { results } = progress;
  const isDone = ({ id }: CountedPart | UncountedPart) =>
    id === 'kanna' || id === 'klukkan' ? progress[id] : results[id] !== undefined;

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
      <Header variant="game" backHref="/efnafraedi/3-ar/games/" gameTitle="Helmingunartími" />
      <main className="mx-auto max-w-3xl p-4 md:p-8 phone:p-3">
        <div className="rounded-2xl bg-white p-4 shadow-2xl sm:p-6 md:p-8 phone:p-3">
          <p className="mb-8 text-center text-warm-600 phone:mb-3">
            Enginn veit hvenær einn kjarni sundrast, en samt er hægt að segja til um aldur steina og
            beina. Hvernig stendur á því?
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
                <strong>Sundrunarstuðull:</strong> <Unbroken text="{k = 0,693 / t½}" />
              </p>
              <p>
                <strong>Það sem er eftir:</strong> <Unbroken text="{ln(N/N₀) = −kt}" />
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 phone:mt-4">
            <h2 className="mb-2 font-semibold text-amber-800">Af hverju helmingunartími?</h2>
            <p className="text-sm text-amber-700">
              Radon myndast í bergi þegar úran sundrast og getur safnast fyrir í húsum. Á Íslandi er
              lítið af því, enda er lítið úran í berginu hér. Elsta berg á landinu er um 16 milljóna
              ára og sá aldur fékkst með því að mæla argon sem varð til úr kalíumi-40.
            </p>
          </div>

          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> Rafeindabygging → Lotubundnir eiginleikar → Oxun og afoxun
            → Galvaníker → Rafgreining → Kjarnahvörf → <u>Helmingunartími</u> → Kjarnorka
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
