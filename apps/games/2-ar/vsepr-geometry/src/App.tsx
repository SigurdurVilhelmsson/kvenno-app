import { useState } from 'react';

import {
  ErrorBoundary,
  Header,
  MenuCard,
  MenuProgress,
  MoreGamesLink,
  resultLabel,
} from '@shared/components';
import { useGameProgress } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { KannaScreen } from './components/KannaScreen';
import { Level1, LEVEL1_TITLE } from './components/Level1';
import { Level2, LEVEL2_TITLE } from './components/Level2';
import { Level3, LEVEL3_TITLE } from './components/Level3';
import { SkautunScreen } from './components/SkautunScreen';
import { KANNA_TITLE } from './data/kanna';
import { SKAUTUN_TITLE } from './data/skautun';

type LevelNumber = 1 | 2 | 3;
type ActiveLevel = 'menu' | 'level1' | 'level2' | 'level3' | 'kanna' | 'skautun';

/** The page a section without a level's own frame stands on. */
const SECTION_PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

/**
 * What the game remembers: which levels are done, and the best count of right
 * answers in each. There is no score — points were dropped from every level
 * (mobile-pass decision 1 (b)), and a hint never changes a count (decision 2 (b)).
 *
 * Progress saved before that change carries `levelNScore` in points and no
 * `levelNCorrect`; those levels show as done with no count, rather than
 * reading old points as a number of right answers.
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
  /** Kanna is predictions, never counted: it is done or not. */
  kannaCompleted?: boolean;
  /** Skautuð eða óskautuð?: the best run. */
  skautunCorrect?: number;
  skautunTotal?: number;
}

const DEFAULT_PROGRESS: Progress = {
  level1Completed: false,
  level2Completed: false,
  level3Completed: false,
};

const LEVELS: {
  level: LevelNumber;
  mode: ActiveLevel;
  icon: string;
  title: string;
  subtitle: string;
  description: string;
}[] = [
  {
    level: 1,
    mode: 'level1',
    icon: '🔮',
    title: LEVEL1_TITLE,
    subtitle: 'Kynntu þér mismunandi sameindarlögun',
    description:
      'Sjáðu hvernig svæði rafeindaþéttleika hrinda hvert öðru og mynda mismunandi rúmfræði.',
  },
  {
    level: 2,
    mode: 'level2',
    icon: '🧩',
    title: LEVEL2_TITLE,
    subtitle: 'Ákvarðaðu lögun út frá Lewis-formúlu',
    description: 'Teldu svæði rafeindaþéttleika og spáðu fyrir um sameindarlögun og tengihorn.',
  },
  {
    level: 3,
    mode: 'level3',
    icon: '⚗️',
    title: LEVEL3_TITLE,
    subtitle: 'Ákvarðaðu svigrúmablöndun og hvort sameind sé skautuð',
    description: 'Flóknari sameindir með mörgum miðatómum og tvískautsvægi.',
  },
];

/** The best of the stored count and the new one. A count out of another total is replaced. */
function best(
  stored: number | undefined,
  storedTotal: number | undefined,
  correct: number,
  total: number
) {
  return storedTotal === total ? Math.max(stored ?? 0, correct) : correct;
}

function App() {
  const [activeLevel, setActiveLevel] = useState<ActiveLevel>('menu');
  const { progress, updateProgress, resetProgress } = useGameProgress<Progress>(
    'vsepr-geometry-progress',
    DEFAULT_PROGRESS
  );

  // Each screen replaces the one before it in place, so a level tapped from a scrolled-down
  // menu opened at that same offset. Every screen switch starts at the top, at any width,
  // with its heading focused, since the button that caused the switch has unmounted and
  // focus would otherwise fall to <body>. Back on the menu, a phone reveals the first level
  // not yet done, and focus moves to it at every width.
  const nextLevel = ([1, 2, 3] as const).find((n) => !progress[`level${n}Completed`]);
  useScreenTop(activeLevel, {
    anyWidth: true,
    target: () =>
      activeLevel === 'menu' && nextLevel !== undefined
        ? document.querySelector(`[data-level-card="${nextLevel}"]`)
        : null,
  });

  const toMenu = () => setActiveLevel('menu');

  /**
   * A level's result is recorded when its result screen opens; the best run is kept. Levels
   * are not gated (ruling 2026-08-29), so they can be finished in any order, and a finished
   * level leads back to the menu from its own result screen. There is no screen for having
   * finished all three: a game has a menu, section screens and a result, nothing else
   * (docs/game-ux-standard.md).
   */
  const recordLevel = (level: LevelNumber, correct: number, total: number) => {
    const key = `level${level}` as const;
    updateProgress({
      [`${key}Completed`]: true,
      [`${key}Correct`]: best(progress[`${key}Correct`], progress[`${key}Total`], correct, total),
      [`${key}Total`]: total,
    } as Partial<Progress>);
  };

  /** "6 af 8 rétt", or "Lokið" for a level finished before counts were kept. */
  const levelResult = (level: LevelNumber): string | null => {
    if (!progress[`level${level}Completed`]) return null;
    return resultLabel(progress[`level${level}Correct`], progress[`level${level}Total`]);
  };

  if (activeLevel === 'level1') {
    return <Level1 onBack={toMenu} onComplete={(c, n) => recordLevel(1, c, n)} />;
  }
  if (activeLevel === 'level2') {
    return <Level2 onBack={toMenu} onComplete={(c, n) => recordLevel(2, c, n)} />;
  }
  if (activeLevel === 'level3') {
    return <Level3 onBack={toMenu} onComplete={(c, n) => recordLevel(3, c, n)} />;
  }
  if (activeLevel === 'kanna') {
    return (
      <main className={SECTION_PAGE}>
        <KannaScreen onBack={toMenu} onComplete={() => updateProgress({ kannaCompleted: true })} />
      </main>
    );
  }
  if (activeLevel === 'skautun') {
    return (
      <main className={SECTION_PAGE}>
        <SkautunScreen
          onBack={toMenu}
          onComplete={(correct, total) =>
            updateProgress({
              skautunCorrect: best(progress.skautunCorrect, progress.skautunTotal, correct, total),
              skautunTotal: total,
            })
          }
        />
      </main>
    );
  }

  // Main menu
  const levelsCompleted = [
    progress.level1Completed,
    progress.level2Completed,
    progress.level3Completed,
  ].filter(Boolean).length;
  const anyProgress =
    levelsCompleted > 0 || progress.kannaCompleted === true || progress.skautunTotal !== undefined;

  // The menu, in the order every game's menu has (docs/game-ux-standard.md): one sentence,
  // the cards, the reference, why it matters and the course line, then the way to start
  // over. What VSEPR is, which used to stand above the cards, opens Stig 1 instead.
  // Year 2: Teal/Cyan theme.
  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100">
      <Header variant="game" backHref="/efnafraedi/2-ar/games/" gameTitle="VSEPR-rúmfræði" />
      <div className="min-h-screen p-3 sm:p-4 md:p-8 phone:p-3">
        <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-2xl p-4 sm:p-6 md:p-8 phone:p-3">
          <p className="text-center text-warm-600 mb-8 phone:mb-3 phone:text-sm">
            Lærðu um lögun sameinda og VSEPR-kenninguna
          </p>

          <div className="space-y-4 phone:space-y-3">
            {/* Kanna stands first: its three predictions are the questions the levels answer. */}
            <MenuCard
              tone="naermynd"
              icon="🔎"
              data-level-card="kanna"
              onClick={() => setActiveLevel('kanna')}
              title={KANNA_TITLE}
              subtitle="Er sameind eins og formúlan á blaðinu?"
              description="Þrjár spár um horn milli tengja og um hvaða sameind snýr sér í rafsviði, áður en reglurnar koma til sögunnar."
              result={progress.kannaCompleted ? resultLabel() : null}
            />
            {LEVELS.map(({ level, mode, icon, title, subtitle, description }) => (
              <MenuCard
                key={level}
                tone={level}
                icon={icon}
                data-level-card={level}
                onClick={() => setActiveLevel(mode)}
                title={title}
                subtitle={subtitle}
                description={description}
                result={levelResult(level)}
              />
            ))}
            {/* The practice of Stig 3's polarity: the arrows are added in the shape. */}
            <MenuCard
              tone="aefing"
              eyebrow="Æfing"
              icon="🧲"
              data-level-card="skautun"
              onClick={() => setActiveLevel('skautun')}
              title={SKAUTUN_TITLE}
              description="Átta sameindir. Leggðu tengisvægin saman í lögun sameindarinnar og segðu hvar neikvæði endinn er."
              result={
                progress.skautunTotal !== undefined
                  ? resultLabel(progress.skautunCorrect, progress.skautunTotal)
                  : null
              }
            />
          </div>

          {/* Geometry reference */}
          <div className="mt-6 bg-warm-50 p-4 rounded-xl phone:mt-4">
            <h2 className="font-semibold text-warm-700 mb-3">📐 Algeng sameindarlögun</h2>
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-4 gap-2 text-sm">
              {[
                ['—', 'Línuleg', '180°'],
                ['△', 'Þríhyrningslaga flatt', '120°'],
                ['◇', 'Ferflötungur', '109,5°'],
                ['∠', 'Beygð', '<109,5°'],
              ].map(([mark, name, angle]) => (
                // Less side padding on a phone: „Þríhyrningslaga“ needs the tile's whole width.
                <div key={name} className="bg-white p-2 rounded border text-center phone:px-1">
                  <div className="text-lg mb-1" aria-hidden="true">
                    {mark}
                  </div>
                  <div className="font-bold text-warm-800">{name}</div>
                  <div className="text-xs text-warm-500">{angle}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Why this matters + curriculum */}
          <div className="mt-6 bg-amber-50 p-4 rounded-lg border border-amber-200">
            <h2 className="font-semibold text-amber-800 mb-2">Af hverju VSEPR?</h2>
            <p className="text-sm text-amber-700">
              Lögun sameinda ákvarðar virkni þeirra — af hverju vatn er beygt (og leysir), af hverju
              DNA er tvíþráður, af hverju lyf passa í ensím. Lögunin skýrir eiginleikana.
            </p>
          </div>
          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> Lögmál Hess → Lífræn nafnagift → Hvarfhraði →
            Rafeindabygging → Oxun og afoxun → Lewis-formúlur → <u>VSEPR</u> → Millisameindakraftar
          </div>
          <div className="mt-2 text-center text-xs text-warm-400">Kaflar 7–8 — Efnafræði 2e</div>
          <MoreGamesLink href="/efnafraedi/2-ar/games/" />

          {/* Progress: which levels are done, and the way to start over, asked for twice. */}
          {anyProgress && (
            <MenuProgress onReset={resetProgress} className="mt-6 phone:mt-4">
              {levelsCompleted} af 3 stigum lokið
            </MenuProgress>
          )}
        </div>
      </div>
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
