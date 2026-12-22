import { useLayoutEffect, useRef, type ReactNode } from 'react';

import { ActionButton } from '@shared/components';
import { focusTarget } from '@shared/utils';

/**
 * The teaching page a calculation level opens with (`docs/game-ux-standard.md`):
 * the section's bar, what the level adds to the one before it, and one orange
 * "Byrja". A level can be opened from the menu in any order, so each says what
 * its steps are before it asks for them.
 */
export function LevelIntro({
  bar,
  heading,
  onStart,
  children,
}: {
  /** The section's `SectionBar`, which the level renders with its own name and way out. */
  bar: ReactNode;
  heading: string;
  onStart: () => void;
  children: ReactNode;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  // The menu card that opened the level has gone: its heading takes focus.
  useLayoutEffect(() => {
    focusTarget(headingRef.current);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100 p-4 md:p-8 phone:p-3">
      <div className="mx-auto max-w-2xl">
        {bar}
        <div className="space-y-4 rounded-xl bg-white p-6 shadow-lg phone:space-y-3 phone:p-4">
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="text-xl font-bold text-warm-800 outline-none phone:text-lg"
          >
            {heading}
          </h2>
          {children}
          <div className="flex">
            <ActionButton onClick={onStart}>Byrja</ActionButton>
          </div>
        </div>
      </div>
    </div>
  );
}

/** A boxed block of a teaching page: a formula with what it says, or the steps. */
export function IntroBox({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-warm-200 bg-warm-50 p-4 phone:p-3">
      <div className="mb-1 font-bold text-warm-800">{heading}</div>
      {children}
    </div>
  );
}
