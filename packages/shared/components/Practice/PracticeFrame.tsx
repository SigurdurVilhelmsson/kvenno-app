import { useLayoutEffect, useRef, type ReactNode } from 'react';

import { focusTarget, revealSpan, useIsWide, useRevealAfterCommit } from '../../utils/reveal';

export interface PracticeFrameProps {
  /**
   * Changes with the item, and with the step inside it. The new one is brought
   * under the header where it has scrolled away, and focus moves to its prompt.
   */
  itemKey: string;
  /** A verdict is on screen. */
  answered: boolean;
  /** Presses of `Reyna aftur` so far. Each returns focus to `retryFocus()`. */
  retries?: number;
  /** The field to change after `Reyna aftur`; the control as a whole when left out. */
  retryFocus?: () => HTMLElement | null;
  prompt: ReactNode;
  control: ReactNode;
  /** The `FeedbackPanel`, once there is a verdict. */
  verdict: ReactNode;
  actions: ReactNode;
}

/**
 * One practice item, laid out as `docs/game-ux-standard.md` orders it: prompt,
 * control, verdict, action row. For an item whose control is fields or a list
 * of choices; a control with a view of its own (an equation and its atom
 * table) lays itself out, as the standard says. Written for Reynsluformúlur
 * and moved here when Útfellingarhvörf needed the same frame.
 *
 * On a phone the four follow one another. On a laptop (`useIsWide`) the prompt
 * is on the left with the verdict under it, and the control and the action row
 * are on the right, so the verdict opens without moving the action row: `Næsta`
 * is where `Athuga` was, and all four show at 1366 by 768.
 *
 * On a phone on its side the prompt sits beside the control, with `Athuga`
 * under the control. The verdict then opens across both columns, between them
 * and the action row: half the width made it seven lines of text, and it did
 * not fit a 340 px screen together with the button that follows it.
 *
 * Only the verdict changes place with the width, as it does on a `LabBench`.
 * The prompt, the control and the action row are the same elements at every
 * width, so resizing a window, or turning a phone, takes no field away from
 * under the student. That is why the phone-on-its-side layout is CSS alone:
 * the right-hand cell becomes `display: contents`, and its three children are
 * placed in the grid in the order they have in the document.
 */
export function PracticeFrame({
  itemKey,
  answered,
  retries = 0,
  retryFocus,
  prompt,
  control,
  verdict,
  actions,
}: PracticeFrameProps) {
  const wide = useIsWide();
  const promptRef = useRef<HTMLDivElement>(null);
  const controlRef = useRef<HTMLDivElement>(null);
  const verdictRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);

  // A new item, or a new step of one, starts with its prompt on screen and
  // focused: the button that brought it has gone, or belongs to the last step.
  // Where the whole of it fits, from the prompt down to `Athuga`, the page
  // moves by the least that shows it all, so a step taller than what is left
  // of a small phone needs no scroll to reach the button. Where it does not
  // fit, the prompt comes under the top of the screen. At any width, as the
  // game's own helper did.
  const shownItem = useRef(itemKey);
  useLayoutEffect(() => {
    if (shownItem.current === itemKey) return;
    shownItem.current = itemKey;
    revealSpan(actionsRef.current, [promptRef.current], { anyWidth: true });
    focusTarget(promptRef.current);
  }, [itemKey]);

  // After Athuga: the action row with as much above it as fits (the prompt,
  // else the control, else the verdict), and focus on the verdict, never on
  // the button that follows it, so a second Enter does nothing.
  //
  // On a laptop the verdict is under the prompt and the action row beside it,
  // so either can be the foot of what must show. Under a tall prompt (a
  // picture) the verdict panel ends below the screen while the action row is
  // in view: the page then moves by the least that shows the panel. What
  // follows the panel in the verdict (a worked solution) is read by scrolling.
  useRevealAfterCommit(
    answered,
    () => {
      const actions = actionsRef.current;
      const panel =
        verdictRef.current?.querySelector<HTMLElement>('.feedback-panel') ?? verdictRef.current;
      const panelIsFoot =
        wide &&
        panel !== null &&
        actions !== null &&
        panel.getBoundingClientRect().bottom > actions.getBoundingClientRect().bottom;
      return {
        bottom: panelIsFoot ? panel : actions,
        tops: [promptRef.current, controlRef.current, verdictRef.current],
        focus: verdictRef.current,
      };
    },
    { anyWidth: true }
  );

  // `Reyna aftur` takes the verdict away: focus returns to the field to change,
  // not to <body>, and a phone shows the control with Athuga below it.
  const shownRetries = useRef(retries);
  const latestFocus = useRef(retryFocus);
  latestFocus.current = retryFocus;
  useLayoutEffect(() => {
    if (shownRetries.current === retries) return;
    shownRetries.current = retries;
    revealSpan(actionsRef.current, [promptRef.current, controlRef.current]);
    focusTarget(latestFocus.current?.() ?? controlRef.current);
  }, [retries]);

  // The group focus moves to after Athuga. On a laptop it stands under the prompt, and the
  // space between the two is its own top margin, not a margin the prompt gains when it
  // arrives (`space-y`): under reduced motion a margin that changes on an element already
  // on the page lands a frame late, after the page has been moved to show the verdict
  // panel, while a new element has its margin from the start. A margin, not a flex gap,
  // so it collapses with a margin the prompt's last line carries, as it always did.
  const verdictGroup = verdict ? (
    <div
      ref={verdictRef}
      role="group"
      tabIndex={-1}
      aria-label="Niðurstaða"
      className={`min-w-0 phone-land:col-span-2 phone-land:col-start-1 phone-land:row-start-2 ${
        wide ? 'mt-4' : ''
      }`}
    >
      {verdict}
    </div>
  ) : null;

  return (
    <div
      className={
        wide
          ? 'grid grid-cols-2 items-start gap-6'
          : // On its side: two columns, and the rows spaced by the right-hand
            // cell's own margins. With no verdict the prompt spans the control's
            // row and the action row, and whatever it has in height over the two
            // goes below the buttons, not between the fields and Athuga.
            `grid grid-cols-1 gap-4 phone:gap-3 phone-land:grid-cols-2 phone-land:items-start phone-land:gap-x-4 phone-land:gap-y-0 ${
              verdict ? '' : 'phone-land:grid-rows-[auto_1fr]'
            }`
      }
    >
      <div
        className={`min-w-0 phone-land:col-start-1 phone-land:row-start-1 ${
          verdict ? '' : 'phone-land:row-span-2'
        }`}
      >
        <div ref={promptRef} data-item-start>
          {prompt}
        </div>
        {wide && verdictGroup}
      </div>
      <div className="min-w-0 space-y-4 phone:space-y-3 phone-land:contents">
        <div ref={controlRef} className="min-w-0 phone-land:col-start-2 phone-land:row-start-1">
          {control}
        </div>
        {!wide && verdictGroup}
        <div
          ref={actionsRef}
          className={`min-w-0 phone-land:col-start-2 ${
            verdict ? 'phone-land:row-start-3' : 'phone-land:row-start-2'
          }`}
        >
          {actions}
        </div>
      </div>
    </div>
  );
}
