import { useState, type ReactNode } from 'react';

import {
  bestCorrect,
  ErrorBoundary,
  Header,
  MenuCard,
  MenuProgress,
  MoreGamesLink,
  resultLabel,
} from '@shared/components';
import type { MenuCardTone } from '@shared/components';
import { useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { HverGefurScreen } from './components/HverGefurScreen';
import { KannaScreen } from './components/KannaScreen';
import { LeidirScreen } from './components/LeidirScreen';
import { OrvarScreen } from './components/OrvarScreen';
import type { SectionProps } from './components/Section';
import { SkiptiScreen } from './components/SkiptiScreen';
import { HVER_GEFUR_TITLE } from './data/hverGefur';
import { KANNA_TITLE } from './data/kanna';
import { LEIDIR_TITLE } from './data/leidir';
import { ORVAR_TITLE } from './data/orvar';
import { SKIPTI_TITLE } from './data/skipti';

type Counted = 'hver' | 'orvar' | 'skipti' | 'leidir';
type Screen = 'menu' | 'kanna' | Counted;

/** What the game remembers: whether Kanna is done, and the best run of each counted section. */
export interface Progress {
  kanna: boolean;
  results: Partial<Record<Counted, { correct: number; total: number }>>;
}

export const PROGRESS_KEY = 'lifraen-efnahvorf-progress';
const DEFAULT_PROGRESS: Progress = { kanna: false, results: {} };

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
    id: 'hver',
    tone: 1,
    icon: '🧲',
    title: HVER_GEFUR_TITLE,
    description: 'Hver gefur rafeindapar og hver tekur við því? Stök pör, π-tengi, plús og δ+.',
    Section: HverGefurScreen,
  },
  {
    id: 'orvar',
    tone: 2,
    icon: '↪️',
    title: ORVAR_TITLE,
    description: 'Teiknaðu hvert rafeindirnar fara og sjáðu hvað örvarnar gera við sameindirnar.',
    Section: OrvarScreen,
  },
  {
    id: 'skipti',
    tone: 3,
    icon: '🔄',
    title: SKIPTI_TITLE,
    description: 'Einn hópur fer og annar kemur: alkóhól, amín, esterar og amíð.',
    Section: SkiptiScreen,
  },
  {
    id: 'leidir',
    tone: 4,
    icon: '🛤️',
    title: LEIDIR_TITLE,
    description: 'Eitt skref eða tvö? Pláss og stöðugleiki katjónar ráða leiðinni.',
    Section: LeidirScreen,
  },
];

function App() {
  const [screen, setScreen] = useState<Screen>('menu');
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    PROGRESS_KEY,
    DEFAULT_PROGRESS
  );
  const { kanna, results } = progress;
  const started = kanna || Object.keys(results).length > 0;

  // Back on the menu a phone reveals the first card not yet done, and focus goes to it.
  const nextCard = kanna ? (SECTIONS.find(({ id }) => !results[id])?.id ?? null) : 'kanna';
  useScreenTop(screen, {
    anyWidth: true,
    target: () =>
      screen === 'menu' && nextCard && started
        ? document.querySelector(`[data-level-card="${nextCard}"]`)
        : null,
  });

  const toMenu = () => setScreen('menu');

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
        ) : (
          <KannaScreen onBack={toMenu} onComplete={() => updateProgress({ kanna: true })} />
        )}
      </main>
    );
  }

  const done = SECTIONS.filter(({ id }) => results[id]).length;
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100">
      <Header variant="game" backHref="/efnafraedi/3-ar/games/" gameTitle="Lífræn efnahvörf" />
      <main className="mx-auto max-w-3xl p-4 md:p-8 phone:p-3">
        <div className="rounded-2xl bg-white p-4 shadow-2xl sm:p-6 md:p-8 phone:p-3">
          <p className="mb-8 text-center text-warm-600 phone:mb-3">
            Lífræn efni hvarfast þegar rafeindapar færist frá einu atómi til annars. Fylgdu parinu.
          </p>

          <div className="space-y-4 phone:space-y-3">
            <MenuCard
              tone="kanna"
              data-level-card="kanna"
              onClick={() => setScreen('kanna')}
              title={KANNA_TITLE}
              description="Tvö efni mætast. Finndu parið sem fer í nýja tengið."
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
          </div>

          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 phone:mt-4">
            <h2 className="mb-2 font-semibold text-amber-800">Af hverju lífræn efnahvörf?</h2>
            <p className="text-sm text-amber-700">
              Lyf, plast, ilmefni og sápa eru búin til með því að skipta um hópa á kolefniskeðjum.
              Sömu hvörf gerast í líkamanum þegar hann brýtur niður fitu og prótein.
            </p>
          </div>

          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> Lífræn nafnagift → VSEPR-rúmfræði → <u>Lífræn efnahvörf</u>
          </div>
          <div className="mt-2 text-center text-xs text-warm-400">Kafli 20 — Efnafræði 2e</div>
          <MoreGamesLink href="/efnafraedi/3-ar/games/" />

          {started && (
            <MenuProgress onReset={resetProgress} className="mt-6 phone:mt-4">
              {done} af {SECTIONS.length} hlutum lokið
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
