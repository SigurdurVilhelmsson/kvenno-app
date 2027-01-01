import { type ReactNode } from 'react';

import { useGameProgress, useScreen } from '../../hooks';
import { useScreenTop } from '../../utils';
import { MenuCard, MenuProgress, type MenuCardTone } from '../GameMenu';
import { bestCorrect, resultLabel } from '../Practice';
import type { SectionProps } from './Section';

/** A counted section as the menu shows it. */
export interface SectionCard {
  id: string;
  /** The heading it stands under, where the menu has more than one. */
  part?: string;
  tone: MenuCardTone;
  icon: string;
  title: string;
  description: string;
  Section: (props: SectionProps) => ReactNode;
}

/** What the game remembers: whether Kanna is done, and the best run of each counted section. */
export interface SectionsProgress {
  kanna: boolean;
  results: Partial<Record<string, { correct: number; total: number }>>;
}
const NOTHING_DONE: SectionsProgress = { kanna: false, results: {} };

/**
 * A game's screens: the menu, its Kanna and its counted sections, with what is kept between
 * visits. `open` is the section on screen, or null while the menu is. A review has no Kanna.
 * `Blad` is Leystu á blaði, which has a page of its own and remembers nothing for the menu.
 */
export function useSections(
  progressKey: string,
  sections: readonly SectionCard[],
  Kanna?: (props: { onBack: () => void; onComplete: () => void }) => ReactNode,
  Blad?: (props: { onBack: () => void }) => ReactNode
) {
  const [screen, setScreen] = useScreen<string>('menu', [
    'menu',
    ...(Kanna ? ['kanna'] : []),
    ...(Blad ? ['blad'] : []),
    ...sections.map(({ id }) => id),
  ]);
  const { progress, updateProgress, resetProgress } = useGameProgress<SectionsProgress>(
    progressKey,
    NOTHING_DONE
  );
  const { kanna, results } = progress;
  const started = kanna || Object.keys(results).length > 0;

  // Back on the menu a phone reveals the first card not yet done, and focus goes to it.
  const nextCard =
    kanna || !Kanna ? (sections.find(({ id }) => !results[id])?.id ?? null) : 'kanna';
  useScreenTop(screen, {
    anyWidth: true,
    target: () =>
      screen === 'menu' && nextCard && started
        ? document.querySelector(`[data-level-card="${nextCard}"]`)
        : null,
  });

  const toMenu = () => setScreen('menu');
  const section = sections.find(({ id }) => id === screen);
  const sheet = screen === 'blad' && Blad && <Blad onBack={toMenu} />;
  const open = screen !== 'menu' && (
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
        Kanna && <Kanna onBack={toMenu} onComplete={() => updateProgress({ kanna: true })} />
      )}
    </main>
  );
  return {
    open: sheet || open || null,
    sections,
    setScreen,
    kanna,
    results,
    started,
    resetProgress,
  };
}

export type Sections = ReturnType<typeof useSections>;

/** Cards of the menu that belong together, under their heading. */
export function MenuPart({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="mt-8 space-y-4 first-of-type:mt-0 phone:mt-4 phone:space-y-3"
    >
      <h2 id={id} className="text-xl font-bold text-warm-800 phone:text-lg">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function KannaCard({
  of,
  title,
  description,
}: {
  of: Sections;
  title: string;
  description: string;
}) {
  return (
    <MenuCard
      tone="kanna"
      data-level-card="kanna"
      onClick={() => of.setScreen('kanna')}
      title={title}
      description={description}
      result={of.kanna ? resultLabel() : null}
    />
  );
}

/** The cards of the counted sections: all of them, or those under one heading. */
export function SectionCards({ of, part }: { of: Sections; part?: string }) {
  return of.sections
    .filter((section) => part === undefined || section.part === part)
    .map(({ id, tone, icon, title, description }) => {
      const result = of.results[id];
      return (
        <MenuCard
          key={id}
          tone={tone}
          icon={icon}
          data-level-card={id}
          onClick={() => of.setScreen(id)}
          title={title}
          description={description}
          result={result ? resultLabel(result.correct, result.total) : null}
        />
      );
    });
}

/**
 * How far the student is. The numbered parts count, since a mixed practice shows its own result.
 * A review has no numbered part, so there every section counts.
 */
export function SectionsDone({ of }: { of: Sections }) {
  if (!of.started) return null;
  const numbered = of.sections.filter(({ tone }) => tone !== 'aefing');
  const parts = numbered.length > 0 ? numbered : of.sections;
  const done = parts.filter(({ id }) => of.results[id]).length;
  return (
    <MenuProgress onReset={of.resetProgress} className="mt-6 phone:mt-4">
      {done} af {parts.length} hlutum lokið
    </MenuProgress>
  );
}
