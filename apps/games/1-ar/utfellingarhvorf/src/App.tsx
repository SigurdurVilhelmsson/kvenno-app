import { useCallback, useMemo, useState } from 'react';

import { ErrorBoundary, Header, MenuCard, MoreGamesLink, resultLabel } from '@shared/components';
import type { MenuCardTone } from '@shared/components';
import { useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { AefaScreen } from './components/AefaScreen';
import { BeitaScreen } from './components/BeitaScreen';
import { GLOSIN_TITLE, GlosinScreen } from './components/GlosinScreen';
import { KannaScreen } from './components/KannaScreen';
import { NaermyndScreen } from './components/NaermyndScreen';
import { ReactionTypesScreen } from './components/ReactionTypesScreen';
import { SkiljaScreen } from './components/SkiljaScreen';
import './styles.css';

type Screen = 'menu' | 'naermynd' | 'kanna' | 'skilja' | 'aefa' | 'beita' | 'glosin' | 'flokkar';

type Counted = 'aefa' | 'beita' | 'glosin' | 'flokkar';

interface Progress {
  completed: Screen[];
  /**
   * The best run of each counted section, shown on its card as "N af M rétt".
   * Absent for a run finished before counts were kept, which shows as "Lokið".
   */
  aefaCorrect?: number;
  aefaTotal?: number;
  beitaCorrect?: number;
  beitaTotal?: number;
  /** "Hvers konar hvarf?", the practice beside the phases. */
  flokkarCorrect?: number;
  flokkarTotal?: number;
  /** "Hvað er í glösunum?", the unlabelled glasses. */
  glosinCorrect?: number;
  glosinTotal?: number;
  /** Runs of it finished here: each run puts the solutions in other glasses. */
  glosinRounds?: number;
}

const PHASES: { id: Screen; number: string; name: string; description: string; icon: string }[] = [
  {
    id: 'kanna',
    number: '1',
    name: 'Kanna',
    description: 'Helltu saman tærum lausnum og sjáðu hvenær eitthvað gerist.',
    icon: '🔍',
  },
  {
    id: 'skilja',
    number: '2',
    name: 'Skilja',
    description:
      'Skrifaðu leysnireglurnar eftir glösunum og sjáðu þrjár jöfnur um sama efnahvarfið.',
    icon: '💡',
  },
  {
    id: 'aefa',
    number: '3',
    name: 'Æfa',
    description: 'Leysanlegt eða ekki — og hvaða regla ræður því.',
    icon: '✏️',
  },
  {
    id: 'beita',
    number: '4',
    name: 'Beita',
    description: 'Spáðu fyrir um botnfallið og byggðu nettójónajöfnuna sjálf/ur.',
    icon: '🎯',
  },
];

function App() {
  const [screen, setScreen] = useState<Screen>('menu');
  const { progress, updateProgress } = useGameProgress<Progress>('utfellingarhvorf-progress', {
    completed: [],
  });

  const completed = useMemo(() => progress.completed ?? [], [progress.completed]);

  // Kanna ends on Áfram and Skilja on Byrja, and each goes on to the phase
  // that follows it.
  const markCompleted = useCallback(
    (phase: Screen, next: Screen = 'menu') => {
      if (!completed.includes(phase)) updateProgress({ completed: [...completed, phase] });
      setScreen(next);
    },
    [completed, updateProgress]
  );

  /** A counted section is recorded as its result screen opens; the best run is kept. */
  const recordRun = useCallback(
    (section: Counted, correct: number, total: number) => {
      const best = progress[`${section}Correct`];
      updateProgress({
        completed: completed.includes(section) ? completed : [...completed, section],
        [`${section}Correct`]: Math.max(best ?? 0, correct),
        [`${section}Total`]: total,
        ...(section === 'glosin' ? { glosinRounds: (progress.glosinRounds ?? 0) + 1 } : {}),
      } as Partial<Progress>);
    },
    [completed, progress, updateProgress]
  );

  const backToMenu = useCallback(() => setScreen('menu'), []);

  /**
   * "N af M rétt" for the counted sections, "Lokið" for Kanna and Skilja, which
   * cannot end wrong, and for a section finished before counts were kept.
   */
  const sectionResult = (section: Screen): string | null => {
    if (section === 'flokkar') {
      return progress.flokkarTotal === undefined
        ? null
        : resultLabel(progress.flokkarCorrect, progress.flokkarTotal);
    }
    if (section === 'glosin') {
      return progress.glosinTotal === undefined
        ? null
        : resultLabel(progress.glosinCorrect, progress.glosinTotal);
    }
    if (!completed.includes(section)) return null;
    if (section === 'aefa') return resultLabel(progress.aefaCorrect, progress.aefaTotal);
    if (section === 'beita') return resultLabel(progress.beitaCorrect, progress.beitaTotal);
    return resultLabel();
  };

  // Every screen change replaces the whole page. On a phone the button that
  // caused it sits a screen or more down, so the new screen would otherwise
  // open part-way through; it starts at the top instead, at any width, as the
  // game's own helper did. Focus moves to the new screen's heading, since the
  // button that caused the swap has gone. Back on the menu, the next phase not
  // yet done is focused, and on a phone brought into view.
  const nextPhase = PHASES.find((phase) => !completed.includes(phase.id))?.id;
  useScreenTop(screen, {
    anyWidth: true,
    target: () =>
      screen === 'menu' && nextPhase
        ? document.querySelector(`[data-phase-card="${nextPhase}"]`)
        : null,
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white">
      {/* The site header is the menu's. A section screen has one bar, its
          `SectionBar`, and so one way back; it also starts at the top of the
          window, which is part of what lets a laptop show a verdict and its
          action row without scrolling. */}
      {screen === 'menu' && (
        <>
          <Header variant="game" backHref="/efnafraedi/1-ar/games/" gameTitle="Útfellingarhvörf" />

          <a href="#main-content" className="skip-link">
            Fara beint í efni
          </a>
        </>
      )}

      <main
        id="main-content"
        className={`container mx-auto px-4 py-4 phone:py-3 ${screen === 'menu' ? 'sm:py-8' : ''}`}
      >
        {/* The menu, in the order every game's menu has (docs/game-ux-standard.md):
            one sentence, Nærmynd, the four phases, the practice beside them, why
            it matters, where it sits. */}
        {screen === 'menu' && (
          <div className="mx-auto max-w-2xl">
            <p className="mb-8 text-center text-lg text-warm-600 phone:sr-only">
              Tvær tærar lausnir, eitt skýjað glas — og jafnan sem segir hvað raunverulega gerðist
            </p>

            <div className="space-y-4 phone:space-y-3">
              {/* Nærmynd: the particles behind the reaction. Not a phase and
                  never marked done; nothing in it is graded. */}
              <MenuCard
                tone="naermynd"
                icon="🔬"
                title="Nærmynd"
                subtitle="Sjáðu blýnítrat og kalíumjoðíð jón fyrir jón: gult botnfall myndast og meðjónirnar standa í stað."
                data-phase-card="naermynd"
                onClick={() => setScreen('naermynd')}
              />

              {PHASES.map((phase, index) => (
                <MenuCard
                  key={phase.id}
                  tone={(index + 1) as MenuCardTone}
                  icon={phase.icon}
                  title={`${phase.number}. ${phase.name}`}
                  subtitle={phase.description}
                  result={sectionResult(phase.id)}
                  data-phase-card={phase.id}
                  onClick={() => setScreen(phase.id)}
                />
              ))}

              {/* The rules put to use once the four phases are done: glasses
                  with no label, told apart by what precipitates. */}
              <MenuCard
                tone="aefing"
                eyebrow="Æfing"
                icon="🧪"
                title={GLOSIN_TITLE}
                subtitle="Ómerkt glös og merktar lausnir: finndu hvað er í hverju glasi."
                result={sectionResult('glosin')}
                data-phase-card="glosin"
                onClick={() => setScreen('glosin')}
              />

              {/* Practice beside the phases (Siggi's Phase 4 ruling, 2026-11-15):
                  the four kinds of reaction in book ch04/m68710, recognition only. */}
              <MenuCard
                tone="aefing"
                eyebrow="Æfing"
                icon="🧩"
                title="Hvers konar hvarf?"
                subtitle="Útfellingarhvarf, sýru-basa hvarf, redox-hvarf eða brunaefnahvarf"
                result={sectionResult('flokkar')}
                data-phase-card="flokkar"
                onClick={() => setScreen('flokkar')}
              />
            </div>

            <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4">
              <h2 className="mb-2 font-semibold text-amber-800">Af hverju útfellingarhvörf?</h2>
              <p className="text-sm text-amber-700">
                Svona eru þungmálmar teknir úr skólpi, svona myndast kalkið í hraðsuðukatlinum, og
                svona er klóríð mælt í drykkjarvatni. Þetta er líka fyrsta efnahvarfið sem þú
                skrifar á þrjá mismunandi vegu — og sá þriðji, nettójónajafnan, er sá sem
                efnafræðingar nota, því hann sleppir öllu sem skiptir ekki máli.
              </p>
            </div>

            <div className="mt-3 text-center text-xs text-warm-500">
              <strong>Námsleiðin:</strong> Einingagreining → Lotukerfið → Nafnakerfið → Stilla
              efnajöfnur → Mólhugtakið → Reynsluformúlur → Takmarkandi hvarfefni →{' '}
              <u>Útfellingarhvörf</u> → Lausnir → Einingakeðjan
            </div>
            <div className="mt-2 text-center text-xs text-warm-400">Kafli 4 — Efnafræði 2e</div>
            <MoreGamesLink href="/efnafraedi/1-ar/games/" />
          </div>
        )}

        {screen === 'naermynd' && <NaermyndScreen onBack={backToMenu} />}

        {screen === 'flokkar' && (
          <ReactionTypesScreen
            onComplete={(correct, total) => recordRun('flokkar', correct, total)}
            onBack={backToMenu}
          />
        )}

        {screen === 'glosin' && (
          <GlosinScreen
            round={progress.glosinRounds ?? 0}
            onComplete={(correct, total) => recordRun('glosin', correct, total)}
            onBack={backToMenu}
          />
        )}

        {screen === 'kanna' && (
          <KannaScreen onComplete={() => markCompleted('kanna', 'skilja')} onBack={backToMenu} />
        )}

        {screen === 'skilja' && (
          <SkiljaScreen onComplete={() => markCompleted('skilja', 'aefa')} onBack={backToMenu} />
        )}

        {screen === 'aefa' && (
          <AefaScreen
            onComplete={(correct, total) => recordRun('aefa', correct, total)}
            onBack={backToMenu}
          />
        )}

        {screen === 'beita' && (
          <BeitaScreen
            onComplete={(correct, total) => recordRun('beita', correct, total)}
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
