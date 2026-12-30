import {
  ExploreOnward,
  ExplorePage,
  GlassMark,
  LabAction,
  PredictionStep,
  SectionBar,
  Unbroken,
  useExploreOnward,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { useItemTop } from '@shared/utils';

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
  ProductRuler,
  RulerKey,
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

const lookLine = (glass: Glass) =>
  `[Ag⁺] ${power(glass.agExponent)} M og [Cl⁻] ${power(glass.clExponent)} M: glasið ${
    glass.cloudy ? 'verður skýjað' : 'helst tært'
  }.`;

function GridPage({ onNext }: { onNext: () => void }) {
  const [mixed, setMixed] = useKept<ReadonlySet<string>>(
    'GridPage.mixed',
    () => new Set([OPENING.cloudy.id, OPENING.clear.id])
  );
  const [last, setLast] = useKept<string | null>('GridPage.last', null);
  // The two glasses of the prediction are already there, so they are not the student's own.
  const own = mixed.size - 2;
  const done = mixed.size === GLASSES.length;
  const { viewRef, boxRef, buttonRef } = useExploreOnward(done, true);

  const mix = (id: string) => {
    setMixed((before) => (before.has(id) ? before : new Set([...before, id])));
    setLast(id);
  };
  const mixRest = () => {
    setMixed(new Set(GLASSES.map((g) => g.id)));
    setLast(null);
  };

  return (
    <ExplorePage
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
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onNext}>
          <p>
            {GRID_WORDS.done(
              GLASSES.filter((g) => g.cloudy).length,
              GLASSES.filter((g) => !g.cloudy).length
            )}
          </p>
          <p className="mt-1 text-xs">{GRID_WORDS.drawn}</p>
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

function SortPage({ onNext }: { onNext: () => void }) {
  const [quantity, setQuantity] = useKept<QuantityId | null>('SortPage.quantity', null);
  // Once the product has been tried the way on stays, whatever is looked at after it.
  const [found, setFound] = useKept('SortPage.found', false);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  const label = QUANTITIES.find((q) => q.id === quantity)?.label ?? '';
  const isProduct = quantity === 'margfeldi';

  const choose = (id: QuantityId) => {
    setQuantity(id);
    if (id === 'margfeldi') setFound(true);
  };

  const line = quantity ? (
    <Unbroken text={isProduct ? SORT_WORDS.found : SORT_WORDS.mixed(mixedColumns(quantity))} />
  ) : (
    SORT_WORDS.goal
  );

  return (
    <ExplorePage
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
            {quantity && (
              <p className="mt-1 text-center text-xs text-warm-600">{SORT_WORDS.rounded}</p>
            )}
          </div>
        </div>
      }
    >
      {found ? (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onNext}>
          <p role="status">{line}</p>
        </ExploreOnward>
      ) : (
        <p role="status" className="mt-3 text-sm font-semibold text-warm-800 phone:mt-2">
          {line}
        </p>
      )}
    </ExplorePage>
  );
}

function SearchPage({ onNext }: { onNext: () => void }) {
  // The grid has already shown the two ends, so they stand on the scale from the start.
  const [tested, setTested] = useKept<SearchStep[]>('SearchPage.tested', [
    SEARCH_STEPS[0],
    SEARCH_STEPS[SEARCH_STEPS.length - 1],
  ]);
  const [last, setLast] = useKept<SearchStep | null>('SearchPage.last', null);
  const { clear, cloudy, closed } = bracketOf(tested);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(closed, false);

  const test = (step: SearchStep) => {
    setTested((before) => (before.includes(step) ? before : [...before, step]));
    setLast(step);
  };

  const between = SEARCH_WORDS.between(
    searchProduct(clear ?? SEARCH_STEPS[0]),
    searchProduct(cloudy ?? SEARCH_STEPS[SEARCH_STEPS.length - 1])
  );

  return (
    <ExplorePage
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
            <RulerKey />
          </div>
        </div>
      }
    >
      <div role="status" className="mt-2 text-sm text-warm-800">
        <p className="min-h-5 font-semibold">
          {last !== null && (
            <Unbroken text={SEARCH_WORDS.tested(searchProduct(last), searchCloudy(last))} />
          )}
        </p>
        {!closed && (
          <p>
            <Unbroken text={between} />
          </p>
        )}
      </div>
      {closed && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onNext}>
          <p>
            <Unbroken text={`${between} ${SEARCH_WORDS.named}`} />
          </p>
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

const optionsOf = (options: { id: string; label: string }[]) =>
  options.map((option) => ({ id: option.id, label: <Unbroken text={option.label} /> }));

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

/** The border as it was found, and the new glass: what is asked about stands as a question mark. */
function LastTable({ revealed }: { revealed: boolean }) {
  return (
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
        {LAST_WORDS.rows.map((row, line) => (
          <tr key={row[0]} className="border-t border-warm-200">
            {row.map((value, column) => (
              <td key={column} className="py-1.5 phone:py-1">
                {line === 1 && column > 0 && !revealed ? (
                  <strong>?</strong>
                ) : (
                  <Sci value={value} unit={column < 2 ? 'M' : undefined} />
                )}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function BotnfallScreen({
  onComplete,
  onBack,
}: {
  onComplete: () => void;
  onBack: () => void;
}) {
  const [index, setIndex] = useKept('BotnfallScreen.index', 0);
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
            setup={(revealed) => (
              <>
                <p className="mb-2 text-sm text-warm-700">{LAST_WORDS.setup}</p>
                <LastTable revealed={revealed} />
              </>
            )}
            question={LAST_WORDS.question}
            options={optionsOf(LAST_WORDS.options)}
            outcome={LAST_WORDS.outcome}
            explanation={LAST_WORDS.explanation}
            onDone={onComplete}
          >
            {null}
          </PredictionStep>
        )}
      </div>
    </div>
  );
}
