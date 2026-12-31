import { useCallback, useMemo } from 'react';

import {
  CoreParts,
  ErrorBoundary,
  Header,
  MenuCard,
  MenuReset,
  MoreGamesLink,
  resultLabel,
} from '@shared/components';
import type { MenuCardTone } from '@shared/components';
import { PaperCard } from '@shared/components/PaperTasks';
import { useScreen } from '@shared/hooks';
import { useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { BladScreen } from './components/BladScreen';
import { ChainBuilder } from './components/ChainBuilder';
import { ExploreScreen } from './components/ExploreScreen';
import { LeidakortScreen } from './components/LeidakortScreen';
import { SOLUTIONS_TITLE, SolutionsSet } from './components/SolutionsSet';
import { StenstScreen } from './components/StenstScreen';
import { UnderstandScreen } from './components/UnderstandScreen';
import { LEIDAKORT_TITLE } from './data/leidakort';
import { problemsForSet, SETS } from './data/problems';
import { STENST_ITEMS, STENST_TITLE } from './data/stenst';
import { leaveFor, TITRATION_GAME_HREF } from './leave';

/** Every screen: the menu, and the sections by the names their addresses carry. */
const SCREENS = [
  'menu',
  'kanna',
  'skilja',
  'leidakort',
  'aefa',
  'beita',
  'stenst',
  'lausnir',
  'titrun',
  'blad',
] as const;
type Screen = (typeof SCREENS)[number];

interface Progress {
  completed: Screen[];
  /** The best run of the one counted practice, `Getur svarið staðist?`. */
  stenstCorrect?: number;
}

/** A number as the menu writes it at the start of a sentence. */
const COUNT_WORDS: Record<number, string> = {
  2: 'Tvö',
  3: 'Þrjú',
  4: 'Fjögur',
  5: 'Fimm',
  8: 'Átta',
};
const countWord = (n: number) => COUNT_WORDS[n] ?? String(n);

/**
 * The menu's cards, in the order every game's menu has
 * (`docs/game-ux-standard.md`): Kanna, the three parts with the route map between
 * parts 1 and 2, then the practices. A set says how
 * many problems it holds from the data, so the sentence cannot fall out of
 * step with the set.
 */
const CARDS: {
  id: Screen;
  tone: MenuCardTone;
  icon?: string;
  title: string;
  description: string;
}[] = [
  {
    id: 'kanna',
    tone: 'kanna',
    title: 'Kanna',
    description: 'Prófaðu þig áfram með hlutföll. Ekkert rétt eða rangt.',
  },
  {
    id: 'skilja',
    tone: 1,
    icon: '💡',
    title: '1. Hlutfall sem brot',
    description: 'Mólmassa, eðlismassa og stuðla í efnajöfnu má skrifa sem brot á tvo vegu.',
  },
  {
    id: 'leidakort',
    tone: 'kanna',
    title: LEIDAKORT_TITLE,
    description: 'Finndu leiðina milli eininga og efna áður en þú setur tölurnar inn.',
  },
  {
    id: 'aefa',
    tone: 2,
    icon: '✏️',
    title: '2. Keðjur í tveimur skrefum',
    description: `${countWord(SETS.aefa.length)} dæmi með vísbendingum og spá um útkomuna.`,
  },
  {
    id: 'beita',
    tone: 3,
    icon: '🎯',
    title: '3. Lengri keðjur með efnajöfnum',
    description: `${countWord(SETS.beita.length)} dæmi í þremur til fjórum skrefum, með efnajöfnum og fleiri hlutföllum.`,
  },
  {
    id: 'stenst',
    tone: 'aefing',
    icon: '🤔',
    title: STENST_TITLE,
    description: `${countWord(STENST_ITEMS.length)} svör sem einhver reiknaði. Er einingin rétt, efnið og stærðin?`,
  },
  {
    id: 'lausnir',
    tone: 'aefing',
    icon: '💧',
    title: SOLUTIONS_TITLE,
    description: `${countWord(SETS.lausnir.length)} dæmi um efni í lausn. Taktu þau þegar þú hefur lært um mólstyrk.`,
  },
];

/** The set with titration, which year 3 opens by its address and no menu card shows. */
const TITRATION_TITLE = 'Keðjur í títrun';

/**
 * The titration problems are third-year material (Siggi, 2026-12-22), so the
 * first-year menu does not offer them. They open at `?sett=titrun`, the address
 * pH Títrun links to, and the set's way back leads to that game
 * (`TITRATION_GAME_HREF`).
 */
const openingScreen = (): Screen =>
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('sett') === 'titrun'
    ? 'titrun'
    : 'menu';

/** The parts to take first in EFNA2MH03, from the list Siggi approved (2026-12-31). */
const CORE = ['2. Keðjur í tveimur skrefum', '3. Lengri keðjur með efnajöfnum'];

function App() {
  const [screen, setScreen] = useScreen<Screen>('menu', SCREENS, openingScreen());
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'einingakedjan-progress',
    {
      completed: [],
    }
  );

  // Defaulted through useMemo so the identity is stable across renders and the
  // markCompleted callback below is not rebuilt every time.
  const completed = useMemo(() => progress.completed ?? [], [progress.completed]);

  // Kanna, part 1 and the route map end on Áfram, and each goes on to the section
  // that follows it. A set of chains is recorded as its result opens and stays where
  // it is: its result screen holds the way back.
  const markCompleted = useCallback(
    (phase: Screen, next?: Screen) => {
      if (!completed.includes(phase)) {
        updateProgress({ completed: [...completed, phase] });
      }
      if (next) setScreen(next);
    },
    [completed, setScreen, updateProgress]
  );

  const recordStenst = useCallback(
    (correct: number) =>
      updateProgress({
        completed: completed.includes('stenst') ? completed : [...completed, 'stenst'],
        stenstCorrect: Math.max(progress.stenstCorrect ?? 0, correct),
      }),
    [completed, progress.stenstCorrect, updateProgress]
  );

  const resultOf = (id: Screen) => {
    if (!completed.includes(id)) return null;
    return id === 'stenst'
      ? resultLabel(progress.stenstCorrect, STENST_ITEMS.length)
      : resultLabel();
  };

  // The titration set is no card here, so it alone brings up no way to start over.
  const anyProgress = CARDS.some((card) => completed.includes(card.id));

  const backToMenu = useCallback(() => setScreen('menu'), [setScreen]);
  const backToTitration = useCallback(() => leaveFor(TITRATION_GAME_HREF), []);

  // Each section replaces the whole screen, but the page kept the scroll
  // position of the menu card that opened it. On a phone that is a screen or
  // two down, so a section opened with its bar already scrolled past. Every
  // screen starts at its top, at any width. Focus moves to the new screen's
  // heading, the name in its bar, since the card that caused the swap has gone.
  // Back on the menu the next card not yet done is focused, and on a phone
  // brought into view. The first render is left to the browser.
  const nextCard = CARDS.find((card) => !completed.includes(card.id))?.id;
  useScreenTop(screen, {
    anyWidth: true,
    target: () =>
      screen === 'menu' && nextCard
        ? document.querySelector(`[data-phase-card="${nextCard}"]`)
        : null,
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white">
      {/* The site header is the menu's. A section screen has one bar, its
          `SectionBar`, and so one way back; it also starts at the top of the
          window, which is part of what lets a laptop show an outcome and its
          action row without scrolling. */}
      {screen === 'menu' && (
        <>
          <Header variant="game" backHref="/efnafraedi/1-ar/games/" gameTitle="Einingakeðjan" />

          <a href="#main-content" className="skip-link">
            Fara beint í efnið
          </a>
        </>
      )}

      <main
        id="main-content"
        className={`container mx-auto px-4 py-4 phone:py-3 ${screen === 'menu' ? 'sm:py-8' : ''}`}
      >
        {screen === 'menu' && (
          <div className="mx-auto max-w-2xl">
            <p className="mb-8 text-center text-lg text-warm-600 phone:sr-only">
              Byggðu leiðina frá mælingu að svari og láttu einingarnar segja þér hvort hún gengur
              upp
            </p>

            <CoreParts titles={CORE}>
              <div className="space-y-4 phone:space-y-3">
                {CARDS.map((card) => (
                  <MenuCard
                    key={card.id}
                    tone={card.tone}
                    icon={card.icon}
                    title={card.title}
                    subtitle={card.description}
                    result={resultOf(card.id)}
                    data-phase-card={card.id}
                    onClick={() => setScreen(card.id)}
                  />
                ))}

                <PaperCard onClick={() => setScreen('blad')} />
              </div>
            </CoreParts>

            <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4">
              <h2 className="mb-2 font-semibold text-amber-800">Af hverju einingakeðjur?</h2>
              <p className="text-sm text-amber-700">
                Enginn mælir efni í mólum. Það er vigtað í grömmum, mælt í millilítrum og selt í
                töflum, en efnajafnan telur mól. Öll hagnýt efnafræði, hvort sem það er skammtastærð
                lyfs eða kolefnisspor eldsneytis, byrjar á því að brúa þetta bil. Einingarnar
                sjálfar segja þér hvort brúin heldur.
              </p>
            </div>

            <div className="mt-3 text-center text-xs text-warm-500">
              <strong>Námsleiðin:</strong> Einingagreining → Lotukerfið → Nafnakerfið → Stilla
              efnajöfnur → Mólhugtakið → Reynsluformúlur → Takmarkandi hvarfefni → Útfellingarhvörf
              → Lausnir → <u>Einingakeðjan</u>
            </div>
            <div className="mt-2 text-center text-xs text-warm-500">Kaflar 3–4 — Efnafræði 2e</div>
            <MoreGamesLink href="/efnafraedi/1-ar/games/" />

            {anyProgress && (
              <div className="mt-6 flex justify-center">
                <MenuReset onReset={resetProgress} />
              </div>
            )}
          </div>
        )}

        {screen === 'blad' && <BladScreen onBack={backToMenu} />}

        {screen === 'kanna' && (
          <ExploreScreen onComplete={() => markCompleted('kanna', 'skilja')} onBack={backToMenu} />
        )}

        {screen === 'skilja' && (
          <UnderstandScreen
            onComplete={() => markCompleted('skilja', 'leidakort')}
            onBack={backToMenu}
          />
        )}

        {screen === 'leidakort' && (
          <LeidakortScreen
            onComplete={() => markCompleted('leidakort', 'aefa')}
            onBack={backToMenu}
          />
        )}

        {screen === 'aefa' && (
          <ChainBuilder
            title="2. Keðjur í tveimur skrefum"
            problems={problemsForSet('aefa')}
            predictBeforeSolving
            onComplete={() => markCompleted('aefa')}
            onBack={backToMenu}
          />
        )}

        {screen === 'beita' && (
          <ChainBuilder
            title="3. Lengri keðjur með efnajöfnum"
            problems={problemsForSet('beita')}
            predictBeforeSolving={false}
            onComplete={() => markCompleted('beita')}
            onBack={backToMenu}
          />
        )}

        {screen === 'stenst' && <StenstScreen onComplete={recordStenst} onBack={backToMenu} />}

        {screen === 'lausnir' && (
          <SolutionsSet onComplete={() => markCompleted('lausnir')} onBack={backToMenu} />
        )}

        {screen === 'titrun' && (
          <ChainBuilder
            title={TITRATION_TITLE}
            problems={problemsForSet('titrun')}
            predictBeforeSolving={false}
            onComplete={() => markCompleted('titrun')}
            onBack={backToTitration}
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
