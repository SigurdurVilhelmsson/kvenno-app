import { useEffect, useRef, type ReactNode } from 'react';

import { useKept } from '../../hooks/useKept';
import { useArmedAfter, useScreenTop } from '../../utils';
import {
  ActionButton,
  ResultScreen,
  SectionBar,
  usePracticeRun,
  type PracticeRun,
} from '../Practice';
import type { RunStart } from '../Practice/usePracticeRun';
import type { RunRecordOptions } from '../Practice/useRunRecord';
import { useVersions } from '../Practice/useVersions';

export interface SectionProps {
  /** Called once per run, as the result opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

interface CountedProps extends SectionProps {
  title: string;
  total: number;
  /** What comes before the practice, once: a page that teaches, or predictions. */
  opening?: (onDone: () => void) => ReactNode;
  /** The item the run is at. `round` picks its version (`versionAt`) and is 0 without `versions`. */
  children: (run: PracticeRun, round: number) => ReactNode;
  /** How the run is recorded, where several items make one problem (`useRunRecord`). */
  record?: RunRecordOptions;
  /** What stands under the result, above the missed questions. */
  after?: (run: PracticeRun) => ReactNode;
  /** Told what starts as the section is run again: a section that draws its items draws then. */
  onAgain?: (start: RunStart) => void;
  /** The section's own name where its tasks have versions: the next run is then the next round. */
  versions?: string;
}

/** A counted section: its opening, its items one after another, and `N af M rétt`. */
export function CountedSection({
  title,
  total,
  opening,
  children,
  onComplete,
  onBack,
  record,
  after,
  onAgain,
  versions,
}: CountedProps) {
  const [opened, setOpened] = useKept('CountedSection.opened', opening !== undefined);
  const run = usePracticeRun(total, record);
  const { round, renew } = useVersions(versions ?? title, versions !== undefined && run.answered);

  // The result is recorded as its screen opens, once.
  const report = useRef(onComplete);
  report.current = onComplete;
  const { done, correctCount } = run;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  useScreenTop(done ? 'result' : opened ? 'opening' : 'practice', { anyWidth: true });

  if (done) {
    return (
      <ResultScreen
        title={title}
        correct={correctCount}
        total={total}
        onMenu={onBack}
        onAgain={() => {
          const start = run.restart();
          if (versions !== undefined && start.fresh) renew();
          onAgain?.(start);
        }}
      >
        {after?.(run)}
      </ResultScreen>
    );
  }
  return (
    <div className="mx-auto max-w-5xl">
      <SectionBar
        title={title}
        onBack={onBack}
        position={opened ? undefined : { current: run.index + 1, total }}
      />
      {opened && opening ? (
        opening(() => setOpened(false))
      ) : (
        <div className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
          {children(run, versions === undefined ? 0 : round)}
        </div>
      )}
    </div>
  );
}

interface TeachingPageProps {
  heading: string;
  words: ReactNode;
  /** The picture or the example that goes with the words. */
  beside: ReactNode;
  onStart: () => void;
}

/** The page before a practice: words on the left of a laptop, what they are about on the right. */
export function TeachingPage({ heading, words, beside, onStart }: TeachingPageProps) {
  const armed = useArmedAfter(400, true);
  return (
    <>
      <div className="mb-4 rounded-xl bg-white p-4 shadow-md sm:p-6 lg:grid lg:grid-cols-2 lg:gap-x-6 phone:mb-3 phone:p-3">
        <div className="space-y-3 text-warm-700 phone:text-sm" data-item-start>
          <h2 className="text-xl font-bold text-warm-800 phone:text-lg">{heading}</h2>
          {words}
        </div>
        <div className="mt-4 space-y-3 lg:mt-0 phone:mt-3">{beside}</div>
      </div>
      <div className="mx-auto flex max-w-2xl">
        <ActionButton onClick={armed(onStart)}>Byrja</ActionButton>
      </div>
    </>
  );
}

/**
 * What the student has entered for the item on screen. A new item starts empty in the same
 * render, so none is drawn with the last one's entries, and the practice frame stays in place to
 * bring the new prompt into view. `name` is for a second one in the same component (`useKept`).
 */
export function usePerItem<T extends object>(
  index: number,
  empty: T,
  name = 'entry'
): [T, (part: Partial<T>) => void] {
  const [kept, setKept] = useKept(`usePerItem.${name}`, { index, entry: empty });
  const entry = kept.index === index ? kept.entry : empty;
  if (kept.index !== index) setKept({ index, entry: empty });
  const change = (part: Partial<T>) =>
    setKept((now) => ({ index, entry: { ...(now.index === index ? now.entry : empty), ...part } }));
  return [entry, change];
}

/** A verdict's text: the right answer first where it has to be shown, then the reason. */
export const verdictLines = (...parts: (string | false | undefined)[]): string =>
  parts.filter(Boolean).join('\n');
