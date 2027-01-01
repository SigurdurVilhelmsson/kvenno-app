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

import { BilunScreen } from './components/BilunScreen';
import { BladScreen } from './components/BladScreen';
import { KannaScreen } from './components/KannaScreen';
import { KeridScreen } from './components/KeridScreen';
import { KerritunScreen } from './components/KerritunScreen';
import { KerspennaScreen } from './components/KerspennaScreen';
import { NernstScreen } from './components/NernstScreen';
import { OxararScreen } from './components/OxararScreen';
import { RafhlodurScreen } from './components/RafhlodurScreen';
import { StodvastScreen } from './components/StodvastScreen';
import { TaeringScreen } from './components/TaeringScreen';
import { BILUN_TITLE } from './data/bilun';
import { KANNA_TITLE } from './data/kanna';
import { KERID_TITLE } from './data/kerid';
import { KERRITUN_TITLE } from './data/kerritun';
import { KERSPENNA_TITLE } from './data/kerspenna';
import { NERNST_TITLE } from './data/nernst';
import { OXARAR_TITLE } from './data/oxarar';
import { RAFHLODUR_TITLE } from './data/rafhlodur';
import { STODVAST_TITLE } from './data/stodvast';
import { TAERING_TITLE } from './data/taering';

type Counted =
  'kerid' | 'kerritun' | 'oxarar' | 'kerspenna' | 'nernst' | 'taering' | 'rafhlodur' | 'bilun';
type Uncounted = 'kanna' | 'stodvast';
type Screen = 'menu' | 'blad' | Uncounted | Counted;

/** What the game remembers: the two uncounted parts, and the best run of each counted one. */
export interface Progress {
  kanna: boolean;
  stodvast: boolean;
  results: Partial<Record<Counted, { correct: number; total: number }>>;
}

export const PROGRESS_KEY = 'galvaniker-progress';
const DEFAULT_PROGRESS: Progress = { kanna: false, stodvast: false, results: {} };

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

/** Every part in the order they build on each other. The second search opens the way to Nernst. */
const PARTS: readonly (CountedPart | UncountedPart)[] = [
  {
    id: 'kanna',
    title: KANNA_TITLE,
    description:
      'Spennumælir sýnir aðeins mun á tveimur hálfkerum. Hvernig fær hvert hálfker þá sína eigin tölu?',
    Pages: KannaScreen,
  },
  {
    id: 'kerid',
    tone: 1,
    icon: '🔋',
    title: KERID_TITLE,
    description: 'Hvort raftroðið er anóða, hvert fara rafeindirnar og hvað gerir saltbrúin?',
    Section: KeridScreen,
  },
  {
    id: 'kerritun',
    tone: 2,
    icon: '✏️',
    title: KERRITUN_TITLE,
    description: 'Skrifaðu heilt ker í einni línu, frá anóðunni að katóðunni.',
    Section: KerritunScreen,
  },
  {
    id: 'oxarar',
    tone: 3,
    icon: '↕️',
    title: OXARAR_TITLE,
    description: 'Lestu úr töflu yfir E° hvaða efni geta tekið rafeindir hvert af öðru.',
    Section: OxararScreen,
  },
  {
    id: 'kerspenna',
    tone: 4,
    icon: '🧮',
    title: KERSPENNA_TITLE,
    description: 'Reiknaðu spennu, orku og jafnvægisfasta, og farðu líka öfuga leið.',
    Section: KerspennaScreen,
  },
  {
    id: 'stodvast',
    title: STODVAST_TITLE,
    description: 'Hvað gerir styrkurinn við spennuna og hvenær er kerið tómt?',
    Pages: StodvastScreen,
  },
  {
    id: 'nernst',
    tone: 1,
    icon: '📉',
    title: NERNST_TITLE,
    description: 'Finndu spennu út frá styrk og styrk eða pH út frá spennu.',
    Section: NernstScreen,
  },
  {
    id: 'taering',
    tone: 2,
    icon: '⛓️',
    title: TAERING_TITLE,
    description: 'Hvers vegna ryðgar járn og hvernig má verja það?',
    Section: TaeringScreen,
  },
  {
    id: 'rafhlodur',
    tone: 3,
    icon: '🔌',
    title: RAFHLODUR_TITLE,
    description: 'Hvað ræður spennu og endingu, og hvernig er rafhlaða ólík efnarafal?',
    Section: RafhlodurScreen,
  },
  {
    id: 'bilun',
    tone: 'aefing',
    icon: '🔧',
    title: BILUN_TITLE,
    description: 'Mælirinn sýnir ekki það sem reiknað var. Finndu hvað er að sjö kerum.',
    Section: BilunScreen,
  },
];
const isCounted = (part: CountedPart | UncountedPart): part is CountedPart => 'Section' in part;
/** The numbered parts are what the course asks for. The practice shows its own result. */
const NUMBERED = PARTS.filter(isCounted).filter(({ tone }) => tone !== 'aefing');

/** Every screen: the menu, and the sections by the names their addresses carry. */
const SCREENS: readonly Screen[] = ['menu', 'blad', ...PARTS.map(({ id }) => id)];

/** The parts to take first in EFNA3RL05, from the list Siggi approved (2026-12-31). */
const CORE = ['1. Kerið', '2. Kerritun', '4. Kerspenna, ΔG° og K', '5. Nernst-jafnan'];

function App() {
  const [screen, setScreen] = useScreen<Screen>('menu', SCREENS);
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    PROGRESS_KEY,
    DEFAULT_PROGRESS
  );
  const { results } = progress;
  const isDone = ({ id }: CountedPart | UncountedPart) =>
    id === 'kanna' || id === 'stodvast' ? progress[id] : results[id] !== undefined;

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

  const done = NUMBERED.filter(isDone).length;
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100">
      <Header variant="game" backHref="/efnafraedi/3-ar/games/" gameTitle="Galvaníker" />
      <main className="mx-auto max-w-3xl p-4 md:p-8 phone:p-3">
        <div className="rounded-2xl bg-white p-4 shadow-2xl sm:p-6 md:p-8 phone:p-3">
          <p className="mb-8 text-center text-warm-600 phone:mb-3">
            Tveir ólíkir málmar, tvær lausnir og vír á milli. Hvað ræður því hve mikla spennu kerið
            gefur?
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
                <strong>Staðalkerspenna:</strong>{' '}
                <span className="whitespace-nowrap">E°cell = E°katóða − E°anóða</span>
              </p>
              <p>
                <strong>Orka:</strong> <span className="whitespace-nowrap">ΔG° = −nFE°cell</span> og
                F er <span className="whitespace-nowrap">96 485 C/mól</span>
              </p>
              <p>
                <strong>Jafnvægisfasti við 25 °C:</strong>{' '}
                <span className="whitespace-nowrap">log K = nE°cell / 0,0592 V</span>
              </p>
              <p>
                <strong>Nernst-jafnan við 25 °C:</strong>{' '}
                <span className="whitespace-nowrap">E = E°cell − (0,0592 V / n) · log Q</span>
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 phone:mt-4">
            <h2 className="mb-2 font-semibold text-amber-800">Af hverju galvaníker?</h2>
            <p className="text-sm text-amber-700">
              Allar rafhlöður eru galvaníker, í símum jafnt sem bílum. Sömu hvörf valda því að járn
              ryðgar og Nernst-jafnan er á bak við pH-mælinn á rannsóknastofunni.
            </p>
          </div>

          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> Rafeindabygging → Lotubundnir eiginleikar → Oxun og afoxun
            → <u>Galvaníker</u> → Rafgreining → Kjarnahvörf → Helmingunartími → Kjarnorka
          </div>
          <div className="mt-2 text-center text-xs text-warm-500">Kafli 17 — Efnafræði 2e</div>
          <MoreGamesLink href="/efnafraedi/3-ar/games/" />

          {started && (
            <MenuProgress onReset={resetProgress} className="mt-6 phone:mt-4">
              {done} af {NUMBERED.length} hlutum lokið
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
