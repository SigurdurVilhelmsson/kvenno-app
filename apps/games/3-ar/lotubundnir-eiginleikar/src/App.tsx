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
import type { MenuCardTone, SectionProps } from '@shared/components';
import { PaperCard } from '@shared/components/PaperTasks';
import { useScreen } from '@shared/hooks';
import { useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { BladScreen } from './components/BladScreen';
import { HledslaScreen } from './components/HledslaScreen';
import { KannaScreen } from './components/KannaScreen';
import { LinuritScreen } from './components/LinuritScreen';
import { LjosScreen } from './components/LjosScreen';
import { OrkaScreen } from './components/OrkaScreen';
import { OthekktScreen } from './components/OthekktScreen';
import { OxidScreen } from './components/OxidScreen';
import { SlaterScreen } from './components/SlaterScreen';
import { StaerdScreen } from './components/StaerdScreen';
import { HLEDSLA_TITLE } from './data/hledsla';
import { KANNA_TITLE } from './data/kanna';
import { LINURIT_TITLE } from './data/linurit';
import { LJOS_TITLE } from './data/ljos';
import { ORKA_TITLE } from './data/orka';
import { OTHEKKT_TITLE } from './data/othekkt';
import { OXID_TITLE } from './data/oxid';
import { SLATER_TITLE } from './data/slater';
import { STAERD_TITLE } from './data/staerd';

type Counted = 'hledsla' | 'slater' | 'linurit' | 'staerd' | 'orka' | 'oxid' | 'othekkt';
type Screen = 'menu' | 'blad' | 'kanna' | 'ljos' | Counted;

/** What the game remembers: the two uncounted screens, and the best run of each counted section. */
export interface Progress {
  kanna: boolean;
  ljos: boolean;
  results: Partial<Record<Counted, { correct: number; total: number }>>;
}

export const PROGRESS_KEY = 'lotubundnir-eiginleikar-progress';
const DEFAULT_PROGRESS: Progress = { kanna: false, ljos: false, results: {} };

/** The counted sections in the order they build on each other. */
const SECTIONS: readonly {
  id: Counted;
  tone: MenuCardTone;
  icon: string;
  title: string;
  description: string;
  Section: (props: SectionProps) => ReactNode;
}[] = [
  {
    id: 'hledsla',
    tone: 1,
    icon: '⚛️',
    title: HLEDSLA_TITLE,
    description: 'Hve fast heldur kjarninn ystu rafeindunum? Einföld talning fyrir atóm og jónir.',
    Section: HledslaScreen,
  },
  {
    id: 'slater',
    tone: 2,
    icon: '🧮',
    title: SLATER_TITLE,
    description: 'Reiknaðu virka kjarnhleðslu nákvæmar, með tölunum 0,35, 0,85 og 1.',
    Section: SlaterScreen,
  },
  {
    id: 'linurit',
    tone: 3,
    icon: '📈',
    title: LINURIT_TITLE,
    description: 'Settu punktana á línuritið, þekktu línurnar í sundur og útskýrðu fallið við Na.',
    Section: LinuritScreen,
  },
  {
    id: 'staerd',
    tone: 4,
    icon: '📏',
    title: STAERD_TITLE,
    description: 'Lengd tengja og hvers vegna katjónir minnka en anjónir stækka.',
    Section: StaerdScreen,
  },
  {
    id: 'orka',
    tone: 1,
    icon: '⚡',
    title: ORKA_TITLE,
    description:
      'Hvað kostar að taka rafeind af atómi og hvenær losnar orka þegar rafeind bætist við?',
    Section: OrkaScreen,
  },
  {
    id: 'oxid',
    tone: 2,
    icon: '🪨',
    title: OXID_TITLE,
    description: 'Hvers vegna eru oxíð málma basísk en oxíð málmleysingja súr?',
    Section: OxidScreen,
  },
  {
    id: 'othekkt',
    tone: 'aefing',
    icon: '🕵️',
    title: OTHEKKT_TITLE,
    description:
      'Finndu frumefnin í lotukerfinu eftir því sem sagt er um rafeindir þeirra, jónir og oxíð.',
    Section: OthekktScreen,
  },
];

/** Every screen: the menu, and the sections by the names their addresses carry. */
const SCREENS: readonly Screen[] = [
  'menu',
  'blad',
  'kanna',
  'ljos',
  ...SECTIONS.map(({ id }) => id),
];

/** The parts to take first in EFNA3RL05, from the list Siggi approved (2026-12-31). */
const CORE = [
  '2. Regla Slaters',
  '3. Línurit frá Li til Ar',
  '4. Stærð atóma og jóna',
  '5. Jónunarorka og rafeindasækni',
];

function App() {
  const [screen, setScreen] = useScreen<Screen>('menu', SCREENS);
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    PROGRESS_KEY,
    DEFAULT_PROGRESS
  );
  const { kanna, ljos, results } = progress;

  // Back on the menu a phone reveals the first card not yet done, and focus goes to it.
  const nextCard = kanna
    ? (SECTIONS.find(({ id }) => !results[id])?.id ?? (ljos ? null : 'ljos'))
    : 'kanna';
  useScreenTop(screen, {
    anyWidth: true,
    target: () =>
      screen === 'menu' && nextCard && (kanna || Object.keys(results).length > 0)
        ? document.querySelector(`[data-level-card="${nextCard}"]`)
        : null,
  });

  const toMenu = () => setScreen('menu');

  if (screen === 'blad') return <BladScreen onBack={toMenu} />;
  if (screen !== 'menu') {
    const section = SECTIONS.find(({ id }) => id === screen);
    return (
      <main className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100 px-3 py-4 sm:p-4 phone:pt-2">
        {section ? (
          <section.Section
            onBack={toMenu}
            onComplete={(correct, total) => {
              const best = results[section.id];
              updateProgress({
                results: {
                  ...results,
                  [section.id]: {
                    correct: bestCorrect(best?.correct, best?.total, correct, total),
                    total,
                  },
                },
              });
            }}
          />
        ) : screen === 'ljos' ? (
          <LjosScreen onBack={toMenu} onComplete={() => updateProgress({ ljos: true })} />
        ) : (
          <KannaScreen onBack={toMenu} onComplete={() => updateProgress({ kanna: true })} />
        )}
      </main>
    );
  }

  // The line counts the numbered parts, as in every game; a practice shows its own result.
  const parts = SECTIONS.filter(({ tone }) => typeof tone === 'number');
  const done = parts.filter(({ id }) => results[id]).length;
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100">
      <Header
        variant="game"
        backHref="/efnafraedi/3-ar/games/"
        gameTitle="Lotubundnir eiginleikar"
      />
      <main className="mx-auto max-w-3xl p-4 md:p-8 phone:p-3">
        <div className="rounded-2xl bg-white p-4 shadow-2xl sm:p-6 md:p-8 phone:p-3">
          <p className="mb-8 text-center text-warm-600 phone:mb-3">
            Atóm minnka frá vinstri til hægri í lotukerfinu, þótt rafeindunum fjölgi. Hér sérðu
            hvers vegna.
          </p>

          <CoreParts titles={CORE}>
            <div className="space-y-4 phone:space-y-3">
              <MenuCard
                tone="kanna"
                data-level-card="kanna"
                onClick={() => setScreen('kanna')}
                title={KANNA_TITLE}
                description="Atómin minnka þótt rafeindunum fjölgi. Finndu töluna sem fylgir stærðinni."
                result={kanna ? resultLabel() : null}
              />
              {SECTIONS.map(({ id, tone, icon, title, description }) => (
                <MenuCard
                  key={id}
                  tone={tone}
                  icon={icon}
                  data-level-card={id}
                  onClick={() => setScreen(id)}
                  title={title}
                  description={description}
                  result={results[id] ? resultLabel(results[id].correct, results[id].total) : null}
                />
              ))}
              <MenuCard
                tone="kanna"
                data-level-card="ljos"
                onClick={() => setScreen('ljos')}
                title={LJOS_TITLE}
                description="Hvað verður um orkuna þegar rafeind fellur niður á lægra orkustig?"
                result={ljos ? resultLabel() : null}
              />
              <PaperCard onClick={() => setScreen('blad')} />
            </div>
          </CoreParts>

          <div className="mt-6 rounded-xl bg-warm-50 p-4 phone:mt-4">
            <h2 className="mb-2 font-semibold text-warm-700">Helstu formúlur</h2>
            <div className="space-y-2 text-sm text-warm-600">
              <p>
                <strong>Einfalda aðferðin:</strong> virk kjarnhleðsla ={' '}
                <span className="whitespace-nowrap">róteindir − kjarnarafeindir</span>
              </p>
              <p>
                <strong>Regla Slaters:</strong> virk kjarnhleðsla ={' '}
                <span className="whitespace-nowrap">róteindir − S.</span> Í skermunina S leggur hver
                rafeind á sama hvolfi 0,35, á næsta hvolfi fyrir innan 0,85 og enn innar 1.
              </p>
              <p>
                <strong>Lengd tengis:</strong> um það bil summan af radíusum atómanna tveggja.
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 phone:mt-4">
            <h2 className="mb-2 font-semibold text-amber-800">Af hverju virk kjarnhleðsla?</h2>
            <p className="text-sm text-amber-700">
              Ein tala skýrir margt í lotukerfinu: hvers vegna atóm minnka frá vinstri til hægri,
              hvers vegna natríum lætur rafeind af hendi en klór tekur við henni og hvers vegna
              natríumjónin er miklu minni en atómið.
            </p>
          </div>

          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> Rafeindabygging → <u>Lotubundnir eiginleikar</u> → Oxun og
            afoxun → Galvaníker → Rafgreining → Kjarnahvörf → Helmingunartími → Kjarnorka
          </div>
          <div className="mt-2 text-center text-xs text-warm-500">Kafli 6 — Efnafræði 2e</div>
          <MoreGamesLink href="/efnafraedi/3-ar/games/" />

          {(Object.keys(results).length > 0 || kanna || ljos) && (
            <MenuProgress onReset={resetProgress} className="mt-6 phone:mt-4">
              {done} af {parts.length} hlutum lokið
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
