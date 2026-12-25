import { useCallback, useEffect, useRef, useState } from 'react';

import {
  Header,
  ErrorBoundary,
  FadePresence,
  MenuCard,
  MenuProgress,
  MoreGamesLink,
} from '@shared/components';
import { useGameProgress } from '@shared/hooks';
import { focusTarget, revealSpan, revealTop } from '@shared/utils';

import { Ediksyrubekkur } from './components/Ediksyrubekkur';
import { FerillScreen } from './components/FerillScreen';
import { Level1 } from './components/Level1';
import { Level2 } from './components/Level2';
import { Level3 } from './components/Level3';
import { Naermynd } from './components/Naermynd';
import { EDIKSYRUBEKKUR_TITLE } from './data/ediksyrubekkur';
import { FERILL_CARD, FERILL_TITLE } from './data/ferill';

/** Exit duration of each screen's FadePresence. */
const SCREEN_FADE_MS = 200;

type ActiveLevel = 'menu' | 'ferill' | 'naermynd' | 'level1' | 'level2' | 'level3' | 'tilraun';

/**
 * Einingakeðjan's set of titration chains. It is third-year material inside a
 * first-year game, opened by this address alone.
 */
const TITRATION_CHAINS_HREF = '/efnafraedi/1-ar/games/einingakedjan.html?sett=titrun';

/**
 * What the game remembers: which levels are done, and the best count of right
 * answers in each. There is no score — points were dropped from every level
 * (mobile-pass decision 1 (b)), and a hint never changes a count (decision 2 (b)).
 *
 * Progress saved before that change carries `levelNScore` in points and no
 * `levelNCorrect`; those levels show as done with no count, rather than
 * reading old points as a number of right answers.
 *
 * A level ends on its own result screen (`docs/game-ux-standard.md`), and its
 * result is recorded as that screen opens. The game has no closing screen of
 * its own since 2026-12-22: the menu's cards carry each level's best count.
 *
 * Teiknaðu ferilinn, the practice before the levels, and Ediksýrutilraunin, the
 * class's lab, keep their best runs beside them. They are not levels, so they
 * are not among the three the menu counts as done.
 */
interface Progress {
  level1Completed: boolean;
  level1Correct?: number;
  level1Total?: number;
  level2Completed: boolean;
  level2Correct?: number;
  level2Total?: number;
  level3Completed: boolean;
  level3Correct?: number;
  level3Total?: number;
  ferillCorrect?: number;
  ferillTotal?: number;
  tilraunCorrect?: number;
  tilraunTotal?: number;
}

const DEFAULT_PROGRESS: Progress = {
  level1Completed: false,
  level2Completed: false,
  level3Completed: false,
};

function App() {
  const [activeLevel, setActiveLevel] = useState<ActiveLevel>('menu');
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'ph-titration-progress',
    DEFAULT_PROGRESS
  );

  // Each screen replaces the last in place, so without this a student who
  // scrolled down the menu to a level card starts that level a screen or more
  // below its top (on a phone, past the whole intro). The page jumps to its top
  // at every width, as it always has.
  const pageTopRef = useRef<HTMLDivElement>(null);
  const firstScreen = useRef(true);
  const returningToMenu = useRef(false);
  const leftRef = useRef<ActiveLevel>('menu');
  useEffect(() => {
    if (firstScreen.current) {
      firstScreen.current = false;
      return;
    }
    revealTop(pageTopRef.current, { anyWidth: true, always: true, gap: 0, instant: true });
    returningToMenu.current = activeLevel === 'menu';
    if (activeLevel !== 'menu') leftRef.current = activeLevel;
  }, [activeLevel]);

  // Back on the menu, focus the next level not yet done (the button that was
  // pressed has unmounted), and on a phone bring that card on screen. Run as
  // the menu's root attaches: FadePresence mounts the entering screen a render
  // after `activeLevel` changes, so an effect here would find no card yet. The
  // level that was left still fades out above the menu for SCREEN_FADE_MS, so
  // the card is measured once it has gone. The levels focus their own heading
  // as they mount. The practice and the lab are no levels: a student who leaves
  // one comes back to its own card, where its result is.
  const nextLevelRef = useRef<string>('level1');
  nextLevelRef.current = !progress.level1Completed
    ? 'level1'
    : !progress.level2Completed
      ? 'level2'
      : !progress.level3Completed
        ? 'level3'
        : 'level1';
  const menuRoot = useCallback((el: HTMLDivElement | null) => {
    // The first load is not a return: focus stays where the browser put it.
    if (!el || !returningToMenu.current) return;
    returningToMenu.current = false;
    const left = leftRef.current;
    const target = left === 'tilraun' || left === 'ferill' ? left : nextLevelRef.current;
    const card = el.querySelector<HTMLElement>(`[data-level-card="${target}"]`);
    revealSpan(card, [], { afterExit: SCREEN_FADE_MS + 20 });
    focusTarget(card);
  }, []);

  // A level's result is recorded as its result screen opens, and the level
  // stays on that screen. The menu keeps the best count of each level.
  const recordResult = (level: 1 | 2 | 3, correct: number, total: number) => {
    const key = `level${level}` as const;
    const best = progress[`${key}Correct`];
    updateProgress({
      [`${key}Completed`]: true,
      [`${key}Correct`]: progress[`${key}Total`] === total ? Math.max(best ?? 0, correct) : correct,
      [`${key}Total`]: total,
    } as Partial<Progress>);
  };

  /** "6 af 8 rétt", or "Lokið" for a level finished before counts were kept. */
  const resultLabel = (level: 1 | 2 | 3): string => {
    const correct = progress[`level${level}Correct`];
    const total = progress[`level${level}Total`];
    return correct === undefined || total === undefined ? 'Lokið' : `${correct} af ${total} rétt`;
  };

  /** The best run of the practice or of the lab, kept as a level's is. */
  const recordSection = (section: 'ferill' | 'tilraun', correct: number, total: number) => {
    const best = progress[`${section}Correct`];
    updateProgress({
      [`${section}Correct`]:
        progress[`${section}Total`] === total ? Math.max(best ?? 0, correct) : correct,
      [`${section}Total`]: total,
    } as Partial<Progress>);
  };
  const sectionResult = (section: 'ferill' | 'tilraun'): string | null => {
    const correct = progress[`${section}Correct`];
    const total = progress[`${section}Total`];
    return correct === undefined || total === undefined ? null : `${correct} af ${total} rétt`;
  };

  const toMenu = () => setActiveLevel('menu');

  const levelsCompleted = [
    progress.level1Completed,
    progress.level2Completed,
    progress.level3Completed,
  ].filter(Boolean).length;

  return (
    <div ref={pageTopRef}>
      {/* The game's header is the menu's. A section opens with its own bar. */}
      <FadePresence show={activeLevel === 'ferill'} exitDuration={SCREEN_FADE_MS}>
        <FerillScreen
          onComplete={(correct, total) => recordSection('ferill', correct, total)}
          onBack={toMenu}
        />
      </FadePresence>

      <FadePresence show={activeLevel === 'naermynd'} exitDuration={SCREEN_FADE_MS}>
        <Naermynd onBack={toMenu} />
      </FadePresence>

      <FadePresence show={activeLevel === 'level1'} exitDuration={SCREEN_FADE_MS}>
        <Level1 onComplete={(correct, total) => recordResult(1, correct, total)} onBack={toMenu} />
      </FadePresence>

      <FadePresence show={activeLevel === 'level2'} exitDuration={SCREEN_FADE_MS}>
        <Level2 onComplete={(correct, total) => recordResult(2, correct, total)} onBack={toMenu} />
      </FadePresence>

      <FadePresence show={activeLevel === 'level3'} exitDuration={SCREEN_FADE_MS}>
        <Level3 onComplete={(correct, total) => recordResult(3, correct, total)} onBack={toMenu} />
      </FadePresence>

      <FadePresence show={activeLevel === 'tilraun'} exitDuration={SCREEN_FADE_MS}>
        <Ediksyrubekkur
          onComplete={(correct, total) => recordSection('tilraun', correct, total)}
          onBack={toMenu}
        />
      </FadePresence>

      <FadePresence show={activeLevel === 'menu'} exitDuration={SCREEN_FADE_MS}>
        <div ref={menuRoot} className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100">
          <Header variant="game" backHref="/efnafraedi/3-ar/games/" gameTitle="pH Títrun" />
          <div className="min-h-screen p-4 md:p-8">
            <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-2xl p-4 sm:p-6 md:p-8">
              <p className="text-warm-600 mb-4 phone:mb-3">
                Lærðu um sýru-basa títranir, títrunarferla og litvísa
              </p>

              {/* Pedagogical explanation */}
              <div className="bg-purple-50 p-4 sm:p-6 rounded-xl mb-8 phone:mb-4">
                <h2 className="font-bold text-purple-800 mb-3">Hvað er títrun?</h2>
                <p className="text-purple-900 text-sm mb-4">
                  <strong>Títrun</strong> er aðferð til að ákvarða styrk óþekkts efnis með því að
                  bæta við þekktu efni (títrantur) þar til efnahvarfinu er lokið. Við mælum pH allan
                  tímann og finnum <em>jafngildispunktinn</em> þar sem öll sýra/basi hefur hvarfast.
                </p>
                <div className="bg-white p-3 rounded-lg border border-purple-200">
                  <p className="text-base md:text-sm text-purple-800 font-mono text-center">
                    {/* Each side kept whole, so a narrow phone breaks at the = */}
                    <span className="whitespace-nowrap">
                      V<sub>sýra</sub> × M<sub>sýra</sub>
                    </span>{' '}
                    <span className="whitespace-nowrap">
                      = V<sub>basa</sub> × M<sub>basa</sub>
                    </span>
                  </p>
                </div>
              </div>

              {/* Level selection */}
              <div className="space-y-4 phone:space-y-3">
                {/* The sketch comes first: Nærmynd and the levels all show the curve. */}
                <MenuCard
                  tone="aefing"
                  eyebrow="Æfing"
                  icon="✏️"
                  title={FERILL_TITLE}
                  subtitle="Skissa fyrst, svo átta spurningar"
                  description={FERILL_CARD}
                  result={sectionResult('ferill')}
                  data-level-card="ferill"
                  onClick={() => setActiveLevel('ferill')}
                />
                {/* Nærmynd: the Explore phase, before any level. Nothing is graded or stored. */}
                <MenuCard
                  tone="naermynd"
                  icon="🔬"
                  title="Nærmynd"
                  subtitle="Ediksýra títruð með NaOH, skref fyrir skref"
                  description="Sjáðu agnirnar í lausninni, jöfnurnar og títrunarferilinn breytast saman: jafnvægi veikrar sýru, hálfjafngildispunkt og jafngildispunkt."
                  onClick={() => setActiveLevel('naermynd')}
                />
                <MenuCard
                  tone={1}
                  icon="📈"
                  title="Stig 1: Skilningur"
                  subtitle="Títrunarferlar og litvísar"
                  description="Skildu hvernig títrunarferlar líta út fyrir mismunandi sýru-basa samsetningar. Lærðu um litvísa og litabreytingar."
                  result={progress.level1Completed ? resultLabel(1) : null}
                  data-level-card="level1"
                  onClick={() => setActiveLevel('level1')}
                />
                <MenuCard
                  tone={2}
                  icon="🧪"
                  title="Stig 2: Framkvæmd"
                  subtitle="Gagnvirk títrun í rannsóknarstofu"
                  description="Framkvæmdu títrun, veldu réttan litvísi og finndu jafngildispunkt. Byggðu upp færni í rannsóknarstofuvinnu."
                  result={progress.level2Completed ? resultLabel(2) : null}
                  data-level-card="level2"
                  onClick={() => setActiveLevel('level2')}
                />
                <MenuCard
                  tone={3}
                  icon="📐"
                  title="Stig 3: Útreikningar"
                  subtitle="Styrkreikningar og títrunarferill"
                  description="Reiknaðu styrk, pH og rúmmál og notaðu Henderson-Hasselbalch jöfnuna. Tvö verkefni um fjölvirkar sýrur fylgja sem ítarefni."
                  result={progress.level3Completed ? resultLabel(3) : null}
                  data-level-card="level3"
                  onClick={() => setActiveLevel('level3')}
                />
                {/* Stig 3's arithmetic as chains of ratios: the titration set of the first-year
                    game Einingakeðjan, which no menu there offers and this line opens by its
                    address. The link's text is that set's own title. */}
                <p className="-mt-2 px-1 text-sm text-warm-600 phone:-mt-1" data-chain-practice>
                  Æfðu útreikninginn skref fyrir skref:{' '}
                  <a
                    href={TITRATION_CHAINS_HREF}
                    className="inline-block font-medium text-kvenno-orange-700 underline underline-offset-4 hover:text-kvenno-orange-800 pointer-coarse:-my-3 pointer-coarse:py-3"
                  >
                    Keðjur í títrun
                  </a>
                </p>
                {/* The class's lab, Tilraun 4: last, since it uses what the levels teach. */}
                <MenuCard
                  tone="tilraun"
                  eyebrow="Tilraun"
                  icon="⚗️"
                  title={EDIKSYRUBEKKUR_TITLE}
                  subtitle="Verkleg æfing: Títrun ediksýru með NaOH"
                  description="Æfðu þig fyrir tilraunina: búðu til NaOH-lausnina, títraðu ediksýru með litvísi og með pH-mæli og lestu jafngildispunktinn og pKₐ af ferlinum."
                  result={sectionResult('tilraun')}
                  data-level-card="tilraun"
                  onClick={() => setActiveLevel('tilraun')}
                />
              </div>

              {/* Progress: which levels are done, and the way to start over. */}
              {(levelsCompleted > 0 ||
                sectionResult('ferill') !== null ||
                sectionResult('tilraun') !== null) && (
                <MenuProgress onReset={resetProgress}>
                  {levelsCompleted} af 3 stigum lokið
                </MenuProgress>
              )}

              {/* Formula reference */}
              <div className="mt-6 bg-warm-50 p-4 rounded-xl">
                <h3 className="font-semibold text-warm-700 mb-2">📐 Lykilformúlur</h3>
                <div className="font-mono text-base md:text-sm space-y-2 text-warm-600">
                  <p>
                    <strong>Títrunarjafna:</strong>{' '}
                    <span className="whitespace-nowrap">
                      V<sub>sýra</sub> × M<sub>sýra</sub>
                    </span>{' '}
                    <span className="whitespace-nowrap">
                      = V<sub>basa</sub> × M<sub>basa</sub>
                    </span>
                  </p>
                  <p>
                    <strong>Henderson-Hasselbalch:</strong> pH = pKₐ + log([A⁻]/[HA])
                  </p>
                  <p>
                    <strong>Stuðpúðasvæði:</strong>{' '}
                    <span className="whitespace-nowrap">pH = pKₐ ± 1</span>
                  </p>
                </div>
              </div>

              {/* Why this matters + curriculum */}
              <div className="mt-6 bg-amber-50 p-4 rounded-lg border border-amber-200">
                <h3 className="font-semibold text-amber-800 mb-2">Af hverju títrun?</h3>
                <p className="text-sm text-amber-700">
                  Títrun er ein mikilvægasta greiningaraðferð efnafræðinnar. Hún er notuð til að
                  ákvarða styrk sýru í regni, magasýru í meltingarfærum, og vítamín C í ávöxtum.
                </p>
              </div>
              <div className="mt-3 text-center text-xs text-warm-500">
                <strong>Námsleiðin:</strong> Gaslögmál → Jafnvægisfastinn → Hliðrun jafnvægis →
                Sýrufastinn → Stuðpúðar → <u>pH Títrun</u> → Leysnijafnvægi → Varmafræði
              </div>
              <div className="mt-2 text-center text-xs text-warm-400">Kafli 14 — Efnafræði 2e</div>
              <MoreGamesLink href="/efnafraedi/3-ar/games/" />
            </div>
          </div>
        </div>
      </FadePresence>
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
