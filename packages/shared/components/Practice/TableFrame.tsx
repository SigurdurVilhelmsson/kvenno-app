import { useLayoutEffect, useRef, type ReactNode } from 'react';

import { focusTarget, revealSpan, useIsWide, useRevealAfterCommit } from '../../utils/reveal';
import { usePhoneOnSide } from './tableLayout';

export interface TableFrameProps {
  /** Changes with the item. The new one is brought on screen and its prompt focused. */
  itemKey: string;
  /** A verdict is on screen. */
  answered: boolean;
  /** Presses of `Reyna aftur` so far. Each returns focus to `retryFocus()`. */
  retries?: number;
  /** What to change after `Reyna aftur`; the control, or the table, when left out. */
  retryFocus?: () => HTMLElement | null;
  /** What a new item focuses in place of its prompt: a typed item's answer field. */
  itemFocus?: () => HTMLElement | null;
  /**
   * The cell or option picked, where the answer is a pick. On a phone a pick
   * brings `Athuga` on screen with what was picked on, if it was below the fold.
   */
  picked?: string | null;
  /** The question. */
  prompt: ReactNode;
  /** The hint's text, from when it is asked for until the item is left. */
  hint?: ReactNode;
  /** Options or an answer field. Left out where the answer is a cell of the table. */
  control?: ReactNode;
  /** The periodic table: the control itself, or what the question is read from. */
  table: ReactNode;
  /**
   * In one column the table stands between the question and the control, where
   * it is read. A typed item sets this, so the table follows the action row and
   * the field stays beside its question with a keyboard up.
   */
  tableLast?: boolean;
  /** The table is shown only where it has a column of its own. */
  tableBesideOnly?: boolean;
  /**
   * The table fits whatever width it is given (`ElementTable`), so every phone on its side has
   * two columns. Left out for a table that scrolls sideways, which has them below `md` alone.
   */
  tableShrinks?: boolean;
  /** The `FeedbackPanel` and what goes with it, once there is a verdict. */
  verdict: ReactNode;
  actions: ReactNode;
}

/**
 * One practice item with a periodic table, in the order `docs/game-ux-standard.md`
 * gives: prompt, control, verdict, action row. `PracticeFrame` is
 * for an item whose control is fields or a list of choices; here every item is
 * read from, or answered on, the periodic table, which needs most of a screen's
 * width. Written for Lotukerfið, and moved here when Rafeindabygging needed it.
 *
 * **One column** (a phone held upright, a tablet): the question, the table, the
 * options, the verdict, the action row.
 *
 * **Two columns** (a laptop, and a phone on its side): the table has the right
 * column to itself and everything else is on the left. On a laptop the left
 * column is one card as tall as the table, with the action row at its foot, so
 * the verdict opens in the space above the row and `Næsta` is where `Athuga`
 * was. Where a long verdict makes the card taller than the window, the page
 * moves to the action row and the table stays on screen beside it.
 *
 * The question, the control and the action row are the same elements in both,
 * so turning a phone takes no field away from under the student.
 */
export function TableFrame({
  itemKey,
  answered,
  retries = 0,
  retryFocus,
  itemFocus,
  picked = null,
  prompt,
  hint,
  control,
  table,
  tableLast = false,
  tableBesideOnly = false,
  tableShrinks = false,
  verdict,
  actions,
}: TableFrameProps) {
  const laptop = useIsWide();
  const onSide = usePhoneOnSide(tableShrinks ? 'shrinks' : 'scrolls');
  const beside = laptop || onSide;

  const promptRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const controlRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const verdictRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);

  // The first item arrives with its screen, which opens at the top of the
  // page. Where the bar and a question on two lines leave `Athuga` under the
  // fold, the page moves by the least that shows the item down to it. Focus
  // stays where the screen put it. In the next frame, since the screen goes
  // to the top of the page in the same commit, after this effect.
  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() =>
      revealSpan(actionsRef.current, [promptRef.current], { anyWidth: true })
    );
    return () => cancelAnimationFrame(frame);
  }, []);

  // A new item starts with its question on screen and focused: the button that
  // brought it has gone. Where the whole item fits, from the question down to
  // `Athuga`, the page moves by the least that shows it all; where it does not,
  // the question comes under the top of the screen. At every width.
  const shownItem = useRef(itemKey);
  const latestItemFocus = useRef(itemFocus);
  latestItemFocus.current = itemFocus;
  useLayoutEffect(() => {
    if (shownItem.current === itemKey) return;
    shownItem.current = itemKey;
    revealSpan(actionsRef.current, [promptRef.current], { anyWidth: true });
    focusTarget(latestItemFocus.current?.() ?? promptRef.current);
  }, [itemKey]);

  // After Athuga: the action row with as much above it as fits (the question,
  // else what was answered on, else the verdict), and focus on the verdict,
  // never on the button that follows it, so a second Enter does nothing.
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: actionsRef.current,
      tops: [promptRef.current, controlRef.current ?? tableRef.current, verdictRef.current],
      focus: verdictRef.current,
    }),
    { anyWidth: true }
  );

  // `Reyna aftur` takes the verdict away: focus returns to what must change,
  // not to <body>, and a phone shows it with Athuga below it.
  const shownRetries = useRef(retries);
  const latestRetryFocus = useRef(retryFocus);
  latestRetryFocus.current = retryFocus;
  useLayoutEffect(() => {
    if (shownRetries.current === retries) return;
    shownRetries.current = retries;
    const answeredOn = controlRef.current ?? tableRef.current;
    revealSpan(actionsRef.current, [promptRef.current, answeredOn]);
    focusTarget(latestRetryFocus.current?.() ?? answeredOn);
  }, [retries]);

  // A pick is not checked until `Athuga` is pressed, so on a phone the button
  // comes on screen with the pick: under a table that fills a short screen, or
  // under options the student scrolled down to. Nothing moves where it shows.
  useLayoutEffect(() => {
    if (picked === null) return;
    revealSpan(actionsRef.current, [controlRef.current ?? tableRef.current]);
  }, [picked]);

  // The hint opens under the question and pushes the rest down: focus moves to
  // it (its button has gone), and a phone keeps it on screen with the action
  // row where both fit. It stays through the verdict and a second try, so
  // nothing moves at Athuga and `Reyna aftur` does not open it anew.
  const hintShown = hint !== undefined && hint !== null && hint !== false;
  useRevealAfterCommit(hintShown, () => ({
    bottom: actionsRef.current,
    tops: [hintRef.current],
    focus: hintRef.current,
  }));

  const showTable = beside || !tableBesideOnly;
  const tableCard = showTable ? (
    <div
      ref={tableRef}
      data-table-card
      tabIndex={-1}
      className={`min-w-0 rounded-xl bg-white p-2 shadow-lg outline-none sm:p-4 phone:p-2 ${
        // A long verdict can make the left column taller than a laptop window.
        // The page then scrolls to the action row, and the table stays put.
        laptop ? 'sticky top-2 self-start' : ''
      }`}
    >
      {table}
    </div>
  ) : null;

  // On a laptop the left column is one card and the question is its first
  // part; everywhere else the question is a card of its own.
  const inCard = laptop;
  const narrow = beside ? 'min-w-0' : 'mx-auto w-full min-w-0 max-w-2xl';

  return (
    <div
      className={
        beside
          ? `grid items-stretch ${
              laptop
                ? 'grid-cols-[minmax(0,20rem)_minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,25rem)_minmax(0,1fr)]'
                : 'grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-3'
            }`
          : 'flex flex-col gap-3 phone:gap-2'
      }
    >
      <div
        className={
          beside
            ? `flex min-w-0 flex-col gap-3 phone:gap-2 ${
                inCard ? 'rounded-xl bg-white p-4 shadow-lg' : ''
              }`
            : 'contents'
        }
      >
        <div
          ref={promptRef}
          data-item-start
          className={
            inCard
              ? 'min-w-0 outline-none'
              : 'min-w-0 rounded-xl bg-white p-4 text-center shadow-lg outline-none sm:p-6 phone:p-3'
          }
        >
          {prompt}
          {hintShown && (
            <div
              ref={hintRef}
              tabIndex={-1}
              className="mt-3 rounded-xl border-2 border-yellow-200 bg-yellow-50 p-3 text-left text-sm text-yellow-900 outline-none phone:mt-2"
            >
              <span className="font-bold">Vísbending:</span> {hint}
            </div>
          )}
        </div>
        {!beside && !tableLast && tableCard}
        {control && (
          <div ref={controlRef} tabIndex={-1} className={`${narrow} outline-none`}>
            {control}
          </div>
        )}
        {verdict && (
          <div
            ref={verdictRef}
            role="group"
            tabIndex={-1}
            aria-label="Niðurstaða"
            className={`${narrow} space-y-3 outline-none`}
          >
            {verdict}
          </div>
        )}
        <div ref={actionsRef} className={inCard ? 'mt-auto min-w-0' : narrow}>
          {actions}
        </div>
        {!beside && tableLast && tableCard}
      </div>
      {beside && tableCard}
    </div>
  );
}
