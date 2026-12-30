import { useEffect, useId, useRef } from 'react';

import { useKept } from '@shared/hooks';
import { revealSpan } from '@shared/utils';

import { flip, orient, type Equivalence, type Orientation } from '../engine/units';
import { RatioFraction } from './RatioCard';

export interface LessonProps {
  heading: string;
  /** The relationship as a student meets it in the textbook. */
  statement: string;
  equivalence: Equivalence;
  /** When the as-written orientation is the useful one. */
  forwardUse: string;
  /** When the flipped orientation is the useful one. */
  flippedUse: string;
}

/**
 * One relationship, shown as the two fractions it can become.
 *
 * Molarity and density are used as multipliers elsewhere in Year 1 but taught as
 * concepts nowhere (CURRICULUM_REVIEW.md:53). A lesson is where a student is
 * told what one of them is before being asked to orient it: molar mass and
 * density in part 1, molarity on the page that opens the set with solutions.
 */
export function Lesson({ heading, statement, equivalence, forwardUse, flippedUse }: LessonProps) {
  const [orientation, setOrientation] = useKept<Orientation>(
    `Lesson.orientation.${equivalence.id}`,
    'forward'
  );
  const oriented = orient(equivalence, orientation);
  const headingId = useId();

  // On a phone the sentence the turn changes sits under the button, often
  // below the fold when the button is tapped: bring the ratio and the sentence
  // in together (design §3, explore). Nothing moves on a desktop window.
  const turnRef = useRef<HTMLDivElement>(null);
  const sentenceRef = useRef<HTMLParagraphElement>(null);
  const shownOrientation = useRef(orientation);
  useEffect(() => {
    if (shownOrientation.current === orientation) return;
    shownOrientation.current = orientation;
    revealSpan(sentenceRef.current, [turnRef.current]);
  }, [orientation]);

  // A group named by its heading, so turning the ratio over keeps focus inside
  // the lesson whose sentence below it changes.
  return (
    <div
      role="group"
      aria-labelledby={headingId}
      className="rounded-xl bg-white p-5 shadow-sm phone:p-3"
    >
      <h3 id={headingId} className="text-lg font-semibold text-warm-800">
        {heading}
      </h3>
      <p className="mt-2 text-warm-700">{statement}</p>

      <div
        ref={turnRef}
        className="mt-4 flex flex-col items-center gap-3 rounded-lg bg-warm-50 p-4 sm:flex-row sm:justify-center sm:gap-6 phone:mt-3 phone:gap-2 phone:p-3"
      >
        <RatioFraction ratio={oriented} className="text-lg" />
        {/* A page's own control: grey, as on every teaching page. */}
        <button
          type="button"
          onClick={() => setOrientation(flip(orientation))}
          className="rounded-lg bg-warm-200 px-4 py-2 text-sm font-semibold text-warm-800 transition-colors hover:bg-warm-300 pointer-coarse:min-h-11"
        >
          ⇅ Snúa hlutfallinu við
        </button>
      </div>

      <p ref={sentenceRef} className="mt-3 rounded-lg bg-sky-50 p-3 text-sm text-sky-900">
        Þegar hlutfallið snýr svona stendur{' '}
        <strong>
          {oriented.den.unit}
          {oriented.den.species ? ` ${oriented.den.species}` : ''}
        </strong>{' '}
        í nefnaranum, svo sú eining styttist út:{' '}
        {orientation === 'forward' ? forwardUse : flippedUse}
      </p>
    </div>
  );
}
