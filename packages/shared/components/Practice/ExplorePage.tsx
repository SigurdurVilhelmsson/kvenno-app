import { type ReactNode, type RefObject, useRef } from 'react';

import { useArmedAfter } from '../../utils/armed';
import { useIsWide, useRevealAfterCommit } from '../../utils/reveal';
import { NuclideText } from './NuclideText';

/**
 * A sentence with each part in braces kept on one line: `5,0 mL`, `[Ag⁺]·[Cl⁻]`. A nuclide in it,
 * `²³⁸₉₂U`, is printed with one number over the other.
 */
export function Unbroken({ text }: { text: string }) {
  return (
    <>
      {text.split(/\{([^}]*)\}/).map((part, index) =>
        index % 2 === 0 ? (
          <NuclideText key={index} text={part} />
        ) : (
          <span key={index} className="whitespace-nowrap">
            <NuclideText text={part} />
          </span>
        )
      )}
    </>
  );
}

export interface ExplorePageProps {
  heading: string;
  /** What to do here, in a sentence or two. Braces keep a number and its unit together. */
  body: string;
  /** The picture and its controls. */
  view: ReactNode;
  /** What the picture has shown so far, and the way on. */
  children: ReactNode;
}

/**
 * A page to try things on (`docs/game-ux-standard.md`), one of the pages of a `Kanna` beside its
 * predictions. The picture stands on the left of a laptop screen with the words and what was
 * found on the right, one under the other on anything narrower. Nothing on it is graded.
 */
export function ExplorePage({ heading, body, view, children }: ExplorePageProps) {
  const wide = useIsWide();
  // One order in the page and for the keyboard, words, picture, what follows; where there is
  // room beside the picture the first and the last stand there.
  const beside = wide
    ? {
        page: 'grid grid-cols-[3fr_2fr] grid-rows-[auto_1fr] gap-x-6 p-6',
        words: 'col-start-2 row-start-1',
        view: 'col-start-1 row-span-2 row-start-1',
        rest: 'col-start-2 row-start-2',
      }
    : {
        page: 'mx-auto max-w-lg p-4 sm:p-6 phone:p-3 phone-land:grid phone-land:max-w-none phone-land:grid-cols-[3fr_2fr] phone-land:grid-rows-[auto_1fr] phone-land:gap-x-4',
        words: 'phone-land:col-start-2 phone-land:row-start-1',
        view: 'mt-3 phone:mt-2 phone-land:col-start-1 phone-land:row-span-2 phone-land:row-start-1 phone-land:mt-0',
        rest: 'phone-land:col-start-2 phone-land:row-start-2',
      };
  return (
    <div className={`rounded-xl bg-white shadow-lg ${beside.page}`}>
      <div className={beside.words}>
        <h2
          data-item-start
          className="text-lg font-bold text-warm-800 outline-none phone:text-base phone:leading-tight"
        >
          {heading}
        </h2>
        <p className="mt-1 text-sm text-warm-700">
          <Unbroken text={body} />
        </p>
      </div>
      <div className={beside.view}>{view}</div>
      <div className={beside.rest}>{children}</div>
    </div>
  );
}

export interface ExploreOnwardProps {
  boxRef: RefObject<HTMLDivElement | null>;
  buttonRef: RefObject<HTMLButtonElement | null>;
  /** What the page came to. */
  children: ReactNode;
  onNext: () => void;
}

/** What the page came to, and `Áfram`. It appears once everything asked for is done. */
export function ExploreOnward({ boxRef, buttonRef, children, onNext }: ExploreOnwardProps) {
  const armed = useArmedAfter(400, true);
  return (
    <>
      <div
        ref={boxRef}
        role="group"
        tabIndex={-1}
        aria-label="Niðurstaða"
        className="mt-3 rounded-xl border-2 border-blue-200 bg-blue-50 p-3 text-sm text-blue-900 outline-none phone:mt-2 phone:p-2"
        data-found
      >
        {children}
      </div>
      <button
        ref={buttonRef}
        type="button"
        onClick={armed(onNext)}
        className="mt-3 w-full rounded-xl bg-kvenno-orange-600 px-3 py-3 font-bold text-white transition-colors hover:bg-kvenno-orange-700 phone:mt-2"
      >
        Áfram
      </button>
    </>
  );
}

/**
 * Brings the way on into view when it appears. `moveFocus` sends focus to what was found; without
 * it focus stays on the control that was pressed, for a control the student may go on pressing.
 */
export function useExploreOnward(done: boolean, moveFocus: boolean) {
  const viewRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  useRevealAfterCommit(
    done,
    () => ({
      bottom: buttonRef.current,
      tops: [viewRef.current, boxRef.current],
      focus: moveFocus ? boxRef.current : null,
    }),
    { whole: true }
  );
  return { viewRef, boxRef, buttonRef };
}
