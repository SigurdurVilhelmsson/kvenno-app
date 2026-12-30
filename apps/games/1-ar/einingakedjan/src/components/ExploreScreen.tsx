import { useEffect, useId, useLayoutEffect, useMemo, useRef } from 'react';

import { ActionButton, InfoBox, SectionBar, Unbroken } from '@shared/components';
import { useKept } from '@shared/hooks';
import { useEscapeKey } from '@shared/hooks';
import {
  focusTarget,
  isPhone,
  revealOnDesktop,
  revealSpan,
  useArmedAfter,
  useIsPhone,
  useIsWide,
} from '@shared/utils';

import { ratioById } from '../data/ratios';
import {
  applyRatio,
  flip,
  orient,
  quantity,
  type Orientation,
  type StepResult,
} from '../engine/units';
import { ChainRow } from './ChainRow';
import { PoolCard } from './RatioCard';
import { UnitsDisplay } from './UnitsDisplay';

const START = quantity(5.0, 'g', 'Mg');
/** As written in the prose above the board: the trailing zeros are the precision. */
const START_LABEL = '5,00';

const POOL_IDS = ['mm-Mg', 'avo-Mg', 'mm-MgO', 'jafna-Mg-MgO', 'metric-g-kg'];

type Slot = { id: string; orientation: Orientation };

/**
 * The three things the page asks the student to try, each with the test that
 * says the chain has done it. `flipped` is the card just turned over, if the
 * change was a turn.
 */
const THINGS_TO_TRY: { text: string; done: (chain: Slot[], flipped?: string) => boolean }[] = [
  {
    text: 'Settu mólmassa magnesíums í keðjuna og snúðu honum svo við. Hvor áttin lætur grömmin hverfa?',
    done: (_chain, flipped) => flipped === 'mm-Mg',
  },
  {
    text: 'Prófaðu að setja mólmassa MgO beint á 5,00 g Mg. Hvers vegna styttist ekkert út, þótt báðar einingarnar heiti „g“?',
    done: (chain) => chain[0]?.id === 'mm-MgO',
  },
  {
    text: 'Settu tvö hlutföll í röð. Hvaða einingar styttast út og hvað stendur eftir?',
    done: (chain) => chain.length >= 2,
  },
];

/** What the last card did to the units, and whether turning it over would help. */
function stepLine({ before, ratio, after, cancelCount }: StepResult): string {
  if (cancelCount > 0) {
    return after.num.length === 1 && after.den.length === 0
      ? 'Einingar styttust út í síðasta skrefi og útkoman er eining sem hefur merkingu.'
      : 'Einingar styttust út í síðasta skrefi, en fleiri en ein standa eftir.';
  }
  const turned = applyRatio(before, orient(ratio.equivalence, flip(ratio.orientation)));
  return turned.cancelCount > 0
    ? 'Ekkert styttist út í síðasta skrefi og útkoman er merkingarlaus eining. Prófaðu að snúa spjaldinu við.'
    : 'Ekkert styttist út í síðasta skrefi og útkoman er merkingarlaus eining. Það breytist ekki þótt spjaldinu sé snúið við.';
}

interface ExploreScreenProps {
  /** `Áfram` was pressed: Part 1 follows. */
  onComplete: () => void;
  onBack: () => void;
}

/**
 * Kanna: a sandbox with no target and no right answer.
 *
 * Nothing here is graded and nothing is blocked: a card that cancels nothing is
 * applied anyway and the resulting nonsense unit is displayed. Discovering that
 * `g Mg · g MgO` is not a unit anyone can use is the point of the screen.
 *
 * It is a page whose point is to try things (`docs/game-ux-standard.md`): each
 * of its three suggestions is ticked once the chain has done it, a line where
 * the button will stand says how many are left, and `Áfram` comes when all
 * three have been tried, under the rule they lead to. Its own controls are
 * grey. On a laptop the words stand to the left of the chain and the pool, so
 * a suggestion and what it did are on screen together.
 */
export function ExploreScreen({ onComplete, onBack }: ExploreScreenProps) {
  useEscapeKey(onBack);
  const phone = useIsPhone();
  const wide = useIsWide();
  const chainHeadingId = useId();
  const resultLabelId = useId();

  const [slots, setSlots] = useKept<Slot[]>('ExploreScreen.slots', []);
  const [tried, setTried] = useKept<boolean[]>('ExploreScreen.tried', () =>
    THINGS_TO_TRY.map(() => false)
  );
  const triedCount = tried.filter(Boolean).length;
  const allTried = triedCount === THINGS_TO_TRY.length;

  /** Every change to the chain goes through here, so what has been tried is noted once. */
  const changeChain = (next: Slot[], flipped?: string) => {
    setSlots(next);
    setTried((before) => before.map((was, i) => was || THINGS_TO_TRY[i].done(next, flipped)));
  };

  // `Áfram` comes where the line stood. Nothing is under the finger there, but
  // the card that earned it may be: a second tap must not carry on unread.
  const armed = useArmedAfter(400, allTried);

  // Unlike the graded phases this keeps going through a step that cancels nothing.
  const steps = useMemo(() => {
    const out: StepResult[] = [];
    let current = START;
    for (const slot of slots) {
      const step = applyRatio(current, orient(ratioById(slot.id), slot.orientation));
      out.push(step);
      current = step.after;
    }
    return out;
  }, [slots]);

  // A pool card lands in the chain, which sits above the pool: bring the new
  // card and what it did to the units into view together. On a phone the chain
  // is one row (ChainRow scrolls it sideways to the new card), and the least
  // move that shows the row down to the result is made. A desktop window keeps
  // the game's old reveal exactly. Focus moves to the result at every width,
  // so a screen reader hears what the card did to the units (and a second
  // Enter lands there rather than adding the card twice).
  const chainRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const clearRef = useRef<HTMLButtonElement>(null);
  const shownSlotCount = useRef(slots.length);
  useEffect(() => {
    const added = slots.length > shownSlotCount.current;
    shownSlotCount.current = slots.length;
    if (!added) return;
    // On a phone: the row, the result and "Hreinsa keðjuna" under it, or as
    // much of that as fits, the result at the least.
    if (isPhone()) {
      revealSpan(clearRef.current ?? resultRef.current, [chainRef.current, resultRef.current]);
    } else {
      const placed = chainRef.current?.querySelectorAll('[data-slot]');
      revealOnDesktop(placed?.[placed.length - 1], resultRef.current);
    }
    focusTarget(resultRef.current);
  }, [slots.length]);

  // "Hreinsa keðjuna" and a card's ✕ unmount the button just pressed: keep
  // focus in the chain, on its heading, rather than let it fall to <body>.
  const chainHeadingRef = useRef<HTMLHeadingElement>(null);
  const refocusChain = useRef(false);
  const focusChain = () => {
    refocusChain.current = true;
  };
  useLayoutEffect(() => {
    if (!refocusChain.current) return;
    refocusChain.current = false;
    const active = document.activeElement;
    if (!active || active === document.body) focusTarget(chainHeadingRef.current);
  }, [slots]);

  const current = steps.length ? steps[steps.length - 1].after : START;
  const lastStep = steps.length ? steps[steps.length - 1] : null;

  // A tick is teal, the colour of a teaching page: green is a verdict's.
  const thingsToTry = (
    <div className="rounded-xl border-2 border-sky-200 bg-sky-50 p-5 phone:mb-3 phone:p-3">
      <h3 className="font-semibold text-sky-900">Þrennt til að prófa</h3>
      <ul className="mt-2 space-y-2 text-sm text-sky-900 phone:space-y-1.5">
        {THINGS_TO_TRY.map((item, i) => (
          <li key={item.text} className="flex gap-2" data-tried={tried[i]}>
            <span aria-hidden="true" className={tried[i] ? 'font-bold text-teal-700' : ''}>
              {tried[i] ? '✓' : '•'}
            </span>
            <span>
              {tried[i] && <span className="sr-only">Búið: </span>}
              {item.text}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );

  const intro = (
    <div className="mb-5 rounded-xl bg-white p-5 shadow-sm phone:mb-3 phone:p-3">
      <h2 className="text-xl font-bold text-warm-800 phone:text-base">Prófaðu þig áfram</h2>
      <p className="mt-2 text-warm-700">
        Hér er ekkert rétt eða rangt svar og ekkert mark að stefna á. Þú ert með 5,00 g af
        magnesíum. Ýttu á spjald til að setja það í keðjuna og fylgstu með hvað verður um
        einingarnar, líka þegar ekkert styttist út.
      </p>
    </div>
  );

  const onward = (
    <div className="mt-6 phone:mt-4">
      {allTried ? (
        <>
          <InfoBox kind="remember" className="mb-4 phone:mb-3">
            <Unbroken text="Eining styttist aðeins út á móti sömu einingu af sama efni: {g Mg} á móti {g Mg}, en ekki á móti {g MgO}." />
          </InfoBox>
          <div className="flex">
            <ActionButton onClick={armed(onComplete)}>Áfram</ActionButton>
          </div>
        </>
      ) : (
        <p role="status" className="w-full text-center text-sm text-warm-600">
          Prófaðu þetta þrennt ({triedCount}/{THINGS_TO_TRY.length})
        </p>
      )}
    </div>
  );

  // The chain over the pool. On a phone on its side the two sit side by side,
  // so a card and what it did are on screen together. Plain blocks elsewhere.
  const board = (
    <div className="phone-land:mb-5 phone-land:grid phone-land:grid-cols-2 phone-land:items-start phone-land:gap-3">
      <div
        role="group"
        aria-labelledby={chainHeadingId}
        className="mb-5 rounded-xl bg-white p-5 shadow-sm phone:mb-3 phone:p-3 phone-land:mb-0"
      >
        <h3
          ref={chainHeadingRef}
          id={chainHeadingId}
          className="mb-3 font-semibold text-warm-800 phone:mb-2"
        >
          Keðjan
        </h3>
        <ChainRow
          rowRef={chainRef}
          start={START}
          startLabel={START_LABEL}
          markSlots
          className="flex-wrap"
          ratios={slots.map((slot, position) => ({
            key: `${slot.id}-${position}`,
            ratio: orient(ratioById(slot.id), slot.orientation),
          }))}
          onFlip={(position) =>
            changeChain(
              slots.map((entry, i) =>
                i === position ? { ...entry, orientation: flip(entry.orientation) } : entry
              ),
              slots[position]?.id
            )
          }
          onRemove={(position) => {
            changeChain(slots.filter((_, i) => i !== position));
            focusChain();
          }}
        />

        <div
          ref={resultRef}
          role="group"
          aria-labelledby={resultLabelId}
          className="mt-4 rounded-lg bg-warm-50 p-4 phone:mt-2 phone:p-2.5"
        >
          <span
            id={resultLabelId}
            className="block text-xs font-semibold uppercase tracking-wide text-warm-500"
          >
            Þú ert núna með
          </span>
          <UnitsDisplay
            quantity={current}
            valueLabel={lastStep ? undefined : START_LABEL}
            className="mt-1 text-xl phone:mt-0.5 phone:text-lg"
          />
          {lastStep && (
            <p className="mt-2 text-sm text-warm-600 phone:mt-1">{stepLine(lastStep)}</p>
          )}
        </div>

        {slots.length > 0 && (
          <button
            ref={clearRef}
            type="button"
            onClick={() => {
              changeChain([]);
              focusChain();
            }}
            className="mt-3 rounded-lg bg-warm-200 px-4 py-2 text-sm font-semibold text-warm-800 transition-colors hover:bg-warm-300 pointer-coarse:min-h-11 phone:mt-2"
          >
            Hreinsa keðjuna
          </button>
        )}
      </div>

      {/* On a phone two cards to a row where they fit; a card whose text is
            wider than half the row takes the whole row rather than break a
            unit apart. */}
      <div className="mb-5 rounded-xl bg-white p-5 shadow-sm phone:mb-3 phone:p-3 phone-land:mb-0">
        <h3 className="mb-3 font-semibold text-warm-800 phone:mb-2">Hlutföll í boði</h3>
        <div className="grid gap-3 sm:grid-cols-2 phone:flex phone:flex-wrap phone:gap-2">
          {POOL_IDS.map((id) => (
            <PoolCard
              key={id}
              equivalence={ratioById(id)}
              className="phone:flex-[1_1_9rem]"
              onAdd={() => changeChain([...slots, { id, orientation: 'forward' }])}
            />
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className={`mx-auto ${wide ? 'max-w-6xl' : 'max-w-4xl'}`}>
      <SectionBar title="Kanna" onBack={onBack} />
      {wide ? (
        <div className="grid grid-cols-[2fr_3fr] items-start gap-5">
          <div>
            {intro}
            {thingsToTry}
            {onward}
          </div>
          {board}
        </div>
      ) : (
        <>
          {intro}
          {/* On a phone the three suggestions come straight after the intro,
              where they are read before the first card is placed rather than
              found after the pool (design §4). They move in the DOM, not by CSS
              order; they hold nothing focusable either way. */}
          {phone && thingsToTry}
          {board}
          {!phone && thingsToTry}
          {onward}
        </>
      )}
    </div>
  );
}
