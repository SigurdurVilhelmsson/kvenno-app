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

import { BladScreen } from './components/BladScreen';
import { BreytingarScreen } from './components/BreytingarScreen';
import { JofnurScreen } from './components/JofnurScreen';
import { KannaScreen } from './components/KannaScreen';
import { RadirScreen } from './components/RadirScreen';
import { StodugleikiScreen } from './components/StodugleikiScreen';
import { TegundirScreen } from './components/TegundirScreen';
import { UranrodinScreen } from './components/UranrodinScreen';
import { BREYTINGAR_TITLE } from './data/breytingar';
import { JOFNUR_TITLE } from './data/jofnur';
import { KANNA_TITLE } from './data/kanna';
import { RADIR_TITLE } from './data/radir';
import { STODUGLEIKI_TITLE } from './data/stodugleiki';
import { TEGUNDIR_TITLE } from './data/tegundir';
import { URANRODIN_TITLE } from './data/uranrodin';

type Counted = 'jofnur' | 'stodugleiki' | 'tegundir' | 'radir' | 'breytingar';
type Uncounted = 'kanna' | 'uranrodin';
type Screen = 'menu' | 'blad' | Uncounted | Counted;

/** What the game remembers: the two uncounted parts, and the best run of each counted one. */
export interface Progress {
  kanna: boolean;
  uranrodin: boolean;
  results: Partial<Record<Counted, { correct: number; total: number }>>;
}

export const PROGRESS_KEY = 'kjarnahvorf-progress';
const DEFAULT_PROGRESS: Progress = { kanna: false, uranrodin: false, results: {} };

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

/** Every part in the order they build on each other. The series opens the way to counting them. */
const PARTS: readonly (CountedPart | UncountedPart)[] = [
  {
    id: 'kanna',
    title: KANNA_TITLE,
    description: 'Hve margar nifteindir þarf kjarni til að endast?',
    Pages: KannaScreen,
  },
  {
    id: 'jofnur',
    tone: 1,
    icon: '🧮',
    title: JOFNUR_TITLE,
    description: 'Skrifaðu kjarna og eindir með tölum og finndu það sem vantar.',
    Section: JofnurScreen,
  },
  {
    id: 'stodugleiki',
    tone: 2,
    icon: '🧲',
    title: STODUGLEIKI_TITLE,
    description: 'Hvor er geislavirkur? Hlutfallið n/p, sléttar tölur og töfratölur.',
    Section: StodugleikiScreen,
  },
  {
    id: 'tegundir',
    tone: 3,
    icon: '☢️',
    title: TEGUNDIR_TITLE,
    description: 'Hvernig sundrast kjarninn og hvað stöðvar geislunina?',
    Section: TegundirScreen,
  },
  {
    id: 'uranrodin',
    title: URANRODIN_TITLE,
    description: 'Finndu leið frá úrani-238 til blýs-206, eina sundrun í einu.',
    Pages: UranrodinScreen,
  },
  {
    id: 'radir',
    tone: 4,
    icon: '⛓️',
    title: RADIR_TITLE,
    description: 'Hve margar sundranir eru milli tveggja kjarna og hvar getur röðin endað?',
    Section: RadirScreen,
  },
  {
    id: 'breytingar',
    tone: 1,
    icon: '🎯',
    title: BREYTINGAR_TITLE,
    description: 'Eind er skotið á kjarna og nýtt frumefni verður til.',
    Section: BreytingarScreen,
  },
];
const isCounted = (part: CountedPart | UncountedPart): part is CountedPart => 'Section' in part;
const COUNTED = PARTS.filter(isCounted);

/** Every screen: the menu, and the sections by the names their addresses carry. */
const SCREENS: readonly Screen[] = ['menu', 'blad', ...PARTS.map(({ id }) => id)];

/** The parts to take first in EFNA3RL05, from the list Siggi approved (2026-12-31). */
const CORE = ['1. Kjarnajöfnur', '3. Tegundir sundrunar'];

function App() {
  const [screen, setScreen] = useScreen<Screen>('menu', SCREENS);
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    PROGRESS_KEY,
    DEFAULT_PROGRESS
  );
  const { results } = progress;
  const isDone = ({ id }: CountedPart | UncountedPart) =>
    id === 'kanna' || id === 'uranrodin' ? progress[id] : results[id] !== undefined;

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
      <Header variant="game" backHref="/efnafraedi/3-ar/games/" gameTitle="Kjarnahvörf" />
      <main className="mx-auto max-w-3xl p-4 md:p-8 phone:p-3">
        <div className="rounded-2xl bg-white p-4 shadow-2xl sm:p-6 md:p-8 phone:p-3">
          <p className="mb-8 text-center text-warm-600 phone:mb-3">
            Sumir kjarnar endast að eilífu en aðrir breytast í önnur frumefni. Hvað ræður því og
            hvað verður úr þeim?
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
            <h2 className="mb-2 font-semibold text-warm-700">Kjarnar í tölum</h2>
            <div className="space-y-2 text-sm text-warm-600">
              <p>
                <strong>Kjarni:</strong>{' '}
                <Unbroken text="í {²³⁸₉₂U} er 238 massatalan og 92 sætistalan" />
              </p>
              <p>
                <strong>Kjarnajafna:</strong> summa massatalna og summa hleðslna er sú sama báðum
                megin
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 phone:mt-4">
            <h2 className="mb-2 font-semibold text-amber-800">Af hverju kjarnahvörf?</h2>
            <p className="text-sm text-amber-700">
              Jáeindaskanninn á Landspítala finnur æxli með efni sem í er flúor-18. Það endist
              aðeins í nokkra klukkutíma, svo það er búið til hér á landi: róteindum er skotið á
              súrefni-18 í hringhraðli. Í mörgum reykskynjurum er ameríkíum-241, sem sendir frá sér
              alfaeindir.
            </p>
          </div>

          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> Rafeindabygging → Lotubundnir eiginleikar → Oxun og afoxun
            → Galvaníker → Rafgreining → <u>Kjarnahvörf</u> → Helmingunartími → Kjarnorka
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
