import { type ReactNode, type RefObject, useRef, useState } from 'react';

import { LabAction, PredictionStep, SectionBar } from '@shared/components';
import { useArmedAfter, useIsWide, useItemTop, useRevealAfterCommit } from '@shared/utils';

import {
  BY_HAND,
  GRID_WORDS,
  LAST_WORDS,
  OPENING_WORDS,
  QUANTITIES,
  SEARCH_WORDS,
  SORT_WORDS,
  TITLE,
  lookOf,
  power,
} from '../data/botnfall';
import {
  GLASSES,
  OPENING,
  SEARCH_STEPS,
  bracketOf,
  columnsBy,
  glassBy,
  mixedColumns,
  searchCloudy,
  searchProduct,
  type Glass,
  type QuantityId,
  type SearchStep,
} from '../engine/botnfall';
import {
  BigGlass,
  GlassColumns,
  GlassGrid,
  GlassKey,
  GlassMark,
  Num,
  ProductRuler,
  stateOf,
  stepLabel,
} from './BotnfallViews';
import { Sci } from './Sci';

/**
 * `Hvenær myndast botnfall?` — the opening of the game, before Nærmynd prints Ksp.
 *
 * The rest of the game starts from the law: Ksp = [Ag⁺][Cl⁻]. Here the student finds that it
 * is a *product*, by mixing sixteen glasses and sorting them by one number after another until
 * one of them parts the cloudy from the clear, and then finds how large it is by closing in on
 * the border. Two predictions stand around the search: whether a salt called `torleyst` always
 * comes down, and what the product says when one ion is plentiful, which is the common-ion
 * effect Kanna goes on with.
 *
 * Nothing is right or wrong and nothing is counted (Explore, `docs/game-ux-standard.md`), so
 * it ends `Lokið` on the menu. It is none of the four phases.
 */

const PAGES = 5;

/**
 * A page to try things on: the picture on the left of a laptop screen and what goes with it on
 * the right, one under the other on anything narrower.
 */
function Page({
  heading,
  body,
  view,
  children,
}: {
  heading: string;
  body: string;
  view: ReactNode;
  children: ReactNode;
}) {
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
          <Num text={body} />
        </p>
      </div>
      <div className={beside.view}>{view}</div>
      <div className={beside.rest}>{children}</div>
    </div>
  );
}

/** What the page came to, and the way on. It appears once everything asked for is done. */
function Onward({
  boxRef,
  buttonRef,
  children,
  onNext,
}: {
  boxRef: RefObject<HTMLDivElement | null>;
  buttonRef: RefObject<HTMLButtonElement | null>;
  children: ReactNode;
  onNext: () => void;
}) {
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
        className="mt-3 w-full rounded-xl bg-kvenno-orange px-3 py-3 font-bold text-white transition-colors hover:bg-kvenno-orange-600 phone:mt-2"
      >
        Áfram
      </button>
    </>
  );
}

/** Brings the way on into view when it appears; `focus` moves to what was found, or stays. */
function useOnward(done: boolean, moveFocus: boolean) {
  const viewRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  useRevealAfterCommit(done, () => ({
    bottom: buttonRef.current,
    tops: [viewRef.current, boxRef.current],
    focus: moveFocus ? boxRef.current : null,
  }));
  return { viewRef, boxRef, buttonRef };
}

const lookLine = (glass: Glass) =>
  `[Ag⁺] ${power(glass.agExponent)} M og [Cl⁻] ${power(glass.clExponent)} M: glasið ${
    glass.cloudy ? 'verður skýjað' : 'helst tært'
  }.`;

function GridPage({ onNext }: { onNext: () => void }) {
  const [mixed, setMixed] = useState<ReadonlySet<string>>(
    () => new Set([OPENING.cloudy.id, OPENING.clear.id])
  );
  const [last, setLast] = useState<string | null>(null);
  // The two glasses of the prediction are already there, so they are not the student's own.
  const own = mixed.size - 2;
  const done = mixed.size === GLASSES.length;
  const { viewRef, boxRef, buttonRef } = useOnward(done, true);

  const mix = (id: string) => {
    setMixed((before) => (before.has(id) ? before : new Set([...before, id])));
    setLast(id);
  };
  const mixRest = () => {
    setMixed(new Set(GLASSES.map((g) => g.id)));
    setLast(null);
  };

  return (
    <Page
      heading={GRID_WORDS.heading}
      body={GRID_WORDS.body}
      view={
        <div ref={viewRef}>
          <GlassGrid mixed={mixed} last={last} onMix={mix} />
        </div>
      }
    >
      <p role="status" className="mt-2 min-h-5 text-sm font-semibold text-warm-800">
        {last ? lookLine(glassBy(last)) : ''}
      </p>
      {!done &&
        (own < BY_HAND ? (
          <p className="mt-2 text-sm text-warm-600" data-left>
            {GRID_WORDS.left(own)}
          </p>
        ) : (
          <LabAction className="mt-2" onClick={mixRest}>
            {GRID_WORDS.rest}
          </LabAction>
        ))}
      {done && (
        <Onward boxRef={boxRef} buttonRef={buttonRef} onNext={onNext}>
          <p>
            {GRID_WORDS.done(
              GLASSES.filter((g) => g.cloudy).length,
              GLASSES.filter((g) => !g.cloudy).length
            )}
          </p>
          <p className="mt-1 text-xs">{GRID_WORDS.drawn}</p>
        </Onward>
      )}
    </Page>
  );
}

function SortPage({ onNext }: { onNext: () => void }) {
  const [quantity, setQuantity] = useState<QuantityId | null>(null);
  // Once the product has been tried the way on stays, whatever is looked at after it.
  const [found, setFound] = useState(false);
  const { viewRef, boxRef, buttonRef } = useOnward(found, false);
  const label = QUANTITIES.find((q) => q.id === quantity)?.label ?? '';
  const isProduct = quantity === 'margfeldi';

  const choose = (id: QuantityId) => {
    setQuantity(id);
    if (id === 'margfeldi') setFound(true);
  };

  const line = quantity ? (
    <Num text={isProduct ? SORT_WORDS.found : SORT_WORDS.mixed(mixedColumns(quantity))} />
  ) : (
    SORT_WORDS.goal
  );

  return (
    <Page
      heading={SORT_WORDS.heading}
      body={SORT_WORDS.body}
      view={
        <div ref={viewRef}>
          <div
            role="group"
            aria-label={SORT_WORDS.label}
            className="mb-2 grid grid-cols-2 gap-2 sm:grid-cols-4 phone:gap-1.5"
          >
            {QUANTITIES.map((q) => (
              <button
                key={q.id}
                type="button"
                aria-pressed={quantity === q.id}
                onClick={() => choose(q.id)}
                className={`min-h-11 whitespace-nowrap rounded-lg border-2 px-2 text-sm font-semibold transition-colors ${
                  quantity === q.id
                    ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                    : 'border-warm-200 bg-white text-warm-700 hover:border-warm-400'
                }`}
              >
                {q.label}
              </button>
            ))}
          </div>
          {quantity ? (
            <GlassColumns columns={columnsBy(quantity)} label={label} />
          ) : (
            <p className="flex h-[11.5rem] items-center justify-center rounded-xl border-2 border-dashed border-warm-200 p-4 text-center text-sm text-warm-600 phone:h-[9.25rem]">
              {SORT_WORDS.empty}
            </p>
          )}
          <div className="mt-1.5">
            <GlassKey />
          </div>
        </div>
      }
    >
      {found ? (
        <Onward boxRef={boxRef} buttonRef={buttonRef} onNext={onNext}>
          <p role="status">{line}</p>
        </Onward>
      ) : (
        <p role="status" className="mt-3 text-sm font-semibold text-warm-800 phone:mt-2">
          {line}
        </p>
      )}
    </Page>
  );
}

function SearchPage({ onNext }: { onNext: () => void }) {
  // The grid has already shown the two ends, so they stand on the scale from the start.
  const [tested, setTested] = useState<SearchStep[]>([
    SEARCH_STEPS[0],
    SEARCH_STEPS[SEARCH_STEPS.length - 1],
  ]);
  const [last, setLast] = useState<SearchStep | null>(null);
  const { clear, cloudy, closed } = bracketOf(tested);
  const { viewRef, boxRef, buttonRef } = useOnward(closed, false);

  const test = (step: SearchStep) => {
    setTested((before) => (before.includes(step) ? before : [...before, step]));
    setLast(step);
  };

  const between = SEARCH_WORDS.between(
    searchProduct(clear ?? SEARCH_STEPS[0]),
    searchProduct(cloudy ?? SEARCH_STEPS[SEARCH_STEPS.length - 1])
  );

  return (
    <Page
      heading={SEARCH_WORDS.heading}
      body={SEARCH_WORDS.body}
      view={
        <div ref={viewRef}>
          <p id="botnfall-cl" className="mb-1 text-sm font-semibold text-warm-700">
            {SEARCH_WORDS.label}
          </p>
          <div
            role="group"
            aria-labelledby="botnfall-cl"
            className="grid grid-cols-6 gap-1.5 phone:gap-1"
            data-search-steps
          >
            {SEARCH_STEPS.map((step) => {
              const seen = tested.includes(step);
              return (
                <button
                  key={step}
                  type="button"
                  onClick={() => test(step)}
                  aria-label={`${stepLabel(step)}${seen ? `: ${lookOf(searchCloudy(step))}` : ''}`}
                  className={`flex min-h-11 flex-col items-center justify-center rounded-lg border-2 text-sm font-semibold leading-tight transition-colors ${
                    last === step
                      ? 'border-sky-500 bg-sky-50 text-warm-900'
                      : seen
                        ? 'border-warm-200 bg-white text-warm-700'
                        : 'border-sky-300 bg-sky-50 text-sky-900 hover:bg-sky-100'
                  }`}
                >
                  {stepLabel(step)}
                  {seen && (
                    <GlassMark
                      state={stateOf(searchCloudy(step))}
                      className="h-[1.1rem] w-[1.1rem]"
                    />
                  )}
                </button>
              );
            })}
          </div>
          <div className="mt-2">
            <ProductRuler
              tested={tested}
              clear={clear ?? SEARCH_STEPS[0]}
              cloudy={cloudy ?? SEARCH_STEPS[SEARCH_STEPS.length - 1]}
              named={closed}
            />
          </div>
        </div>
      }
    >
      <div role="status" className="mt-2 text-sm text-warm-800">
        <p className="min-h-5 font-semibold">
          {last !== null && (
            <Num text={SEARCH_WORDS.tested(searchProduct(last), searchCloudy(last))} />
          )}
        </p>
        {!closed && (
          <p>
            <Num text={between} />
          </p>
        )}
      </div>
      {closed && (
        <Onward boxRef={boxRef} buttonRef={buttonRef} onNext={onNext}>
          <p>
            <Num text={`${between} ${SEARCH_WORDS.named}`} />
          </p>
        </Onward>
      )}
    </Page>
  );
}

const optionsOf = (options: { id: string; label: string }[]) =>
  options.map((option) => ({ id: option.id, label: <Num text={option.label} /> }));

function OpeningGlasses({ revealed }: { revealed: boolean }) {
  if (!revealed) {
    return (
      <div className="grid grid-cols-3 gap-2">
        <BigGlass state="clear">Ag⁺</BigGlass>
        <BigGlass state="clear">Cl⁻</BigGlass>
        <BigGlass state="empty">?</BigGlass>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-2" data-opening-glasses>
      {[OPENING.cloudy, OPENING.clear].map((glass) => (
        <BigGlass key={glass.id} state={stateOf(glass.cloudy)}>
          <strong>{glass.cloudy ? 'Skýjað' : 'Tært'}</strong>
          <br />
          {power(glass.agExponent)} M af hvorri jón
        </BigGlass>
      ))}
    </div>
  );
}

export function BotnfallScreen({
  onComplete,
  onBack,
}: {
  onComplete: () => void;
  onBack: () => void;
}) {
  const [index, setIndex] = useState(0);
  const cardRef = useItemTop<HTMLDivElement>(index, { gap: 0 });
  const next = () => setIndex((n) => n + 1);

  return (
    <div className="mx-auto max-w-4xl">
      <SectionBar title={TITLE} onBack={onBack} position={{ current: index + 1, total: PAGES }} />
      <div ref={cardRef}>
        {index === 0 && (
          <PredictionStep
            key="opening"
            setup={(revealed) => (
              <>
                <p className="mb-2 text-sm text-warm-700">{OPENING_WORDS.setup}</p>
                <OpeningGlasses revealed={revealed} />
              </>
            )}
            question={OPENING_WORDS.question}
            options={OPENING_WORDS.options}
            outcome={OPENING_WORDS.outcome}
            explanation={OPENING_WORDS.explanation}
            onDone={next}
          >
            {null}
          </PredictionStep>
        )}
        {index === 1 && <GridPage onNext={next} />}
        {index === 2 && <SortPage onNext={next} />}
        {index === 3 && <SearchPage onNext={next} />}
        {index === 4 && (
          <PredictionStep
            key="last"
            setup={
              <p className="text-sm text-warm-700">
                <Num text={LAST_WORDS.setup} />
              </p>
            }
            question={LAST_WORDS.question}
            options={optionsOf(LAST_WORDS.options)}
            outcome={LAST_WORDS.outcome}
            explanation={LAST_WORDS.explanation}
            onDone={onComplete}
          >
            <table className="w-full text-center text-sm text-warm-800" data-last-table>
              <thead>
                <tr className="text-warm-600">
                  {LAST_WORDS.tableHead.map((head) => (
                    <th key={head} scope="col" className="whitespace-nowrap pb-1 font-semibold">
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {LAST_WORDS.rows.map((row) => (
                  <tr key={row[0]} className="border-t border-warm-200">
                    {row.map((value, column) => (
                      <td key={column} className="py-1.5">
                        <Sci value={value} unit={column < 2 ? 'M' : undefined} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </PredictionStep>
        )}
      </div>
    </div>
  );
}
