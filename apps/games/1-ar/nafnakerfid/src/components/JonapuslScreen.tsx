import { useLayoutEffect, useRef, type ReactNode } from 'react';

import {
  ExploreOnward,
  ExplorePage,
  PredictionStep,
  SectionBar,
  Segments,
  Unbroken,
  useExploreOnward,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { focusTarget, useItemTop } from '@shared/utils';

import { formulaOf, ionLabel, lowestCounts, type Ion } from '../data/ions';
import {
  FIRST_PREDICTION,
  JONAPUSL_TITLE,
  LATER_PREDICTIONS,
  METALS,
  NONMETALS,
  PAIRS,
  PUZZLE_PAGE,
  THREE_WAYS,
  anion,
  cation,
  compoundName,
  isLowest,
  mostOf,
  pairId,
  statusLine,
  type PuzzlePrediction,
} from '../data/jonapusl';
import { CarbonOxide, IonPuzzle, OxideHeap } from './IonPuzzle';

/**
 * Jónapúsl: ions fitted together until the charges cancel, before any rule of naming is read. One
 * page to try things on and four predictions; nothing is counted, so it ends `Lokið` on the menu.
 */

const PAGES = 2 + LATER_PREDICTIONS.length;

/**
 * How many of one ion lie on the table, with a button to take one away and one to add. At its limit
 * a button does nothing but keeps focus: a `disabled` one would drop it to the page under a student
 * who works with the keyboard.
 */
function CountRow({ ion, count, set }: { ion: Ion; count: number; set: (n: number) => void }) {
  const button =
    'h-11 w-11 rounded-lg bg-warm-100 text-xl font-bold text-warm-800 hover:bg-warm-200 aria-disabled:opacity-40 aria-disabled:hover:bg-warm-100 phone:h-10';
  return (
    <div className="flex items-center justify-center gap-2">
      <button
        type="button"
        aria-label={`Færri ${ionLabel(ion)}`}
        aria-disabled={count <= 1 || undefined}
        onClick={() => count > 1 && set(count - 1)}
        className={button}
      >
        −
      </button>
      <span className="w-6 text-center text-lg font-bold text-warm-800" data-ion-count>
        {count}
      </span>
      <button
        type="button"
        aria-label={`Fleiri ${ionLabel(ion)}`}
        aria-disabled={count >= mostOf(ion) || undefined}
        onClick={() => count < mostOf(ion) && set(count + 1)}
        className={button}
      >
        +
      </button>
    </div>
  );
}

interface Table {
  plus: Ion;
  minus: Ion;
  cation: number;
  anion: number;
}

function PuzzlePage({ onDone }: { onDone: () => void }) {
  const [table, setTable] = useKept<Table>('PuzzlePage.table', {
    plus: METALS[0],
    minus: NONMETALS[1],
    cation: 1,
    anion: 1,
  });
  /** The compounds made so far. One that has been made stays made, whatever is tried after it. */
  const [made, setMade] = useKept<string[]>('PuzzlePage.made', []);
  const done = made.length === PAIRS.length;
  const { viewRef, boxRef, buttonRef } = useExploreOnward(done, false);
  const { plus, minus } = table;

  const lay = (change: Partial<Table>) => {
    const next = { ...table, ...change };
    next.cation = Math.min(next.cation, mostOf(next.plus));
    next.anion = Math.min(next.anion, mostOf(next.minus));
    setTable(next);
    const id = pairId(next.plus, next.minus);
    if (isLowest(next.plus, next.minus, next) && !made.includes(id)) setMade([...made, id]);
  };

  const choice = (list: readonly Ion[]) =>
    list.map((ion) => ({ value: ion.id, text: ionLabel(ion) }));

  return (
    <ExplorePage
      heading={PUZZLE_PAGE.heading}
      body={PUZZLE_PAGE.body}
      view={
        <div ref={viewRef}>
          <div className="grid grid-cols-[3fr_2fr] gap-x-3">
            <Segments
              label="Jákvæð jón"
              options={choice(METALS)}
              value={plus.id}
              onChoose={(id) => lay({ plus: cation(id) })}
              stacked
            />
            <Segments
              label="Neikvæð jón"
              options={choice(NONMETALS)}
              value={minus.id}
              onChoose={(id) => lay({ minus: anion(id) })}
              columns={2}
              stacked
            />
          </div>
          <div className="mt-2 rounded-lg bg-warm-50 p-2">
            <IonPuzzle plus={plus} minus={minus} counts={table} />
          </div>
          <div className="mt-2 grid grid-cols-2 gap-x-3">
            <CountRow ion={plus} count={table.cation} set={(n) => lay({ cation: n })} />
            <CountRow ion={minus} count={table.anion} set={(n) => lay({ anion: n })} />
          </div>
          <p
            role="status"
            className="mt-2 text-center text-sm font-semibold text-warm-800"
            data-puzzle-line
          >
            <Unbroken text={statusLine(plus, minus, table)} />
          </p>
        </div>
      }
    >
      <ul className="mt-2 grid grid-cols-[13fr_11fr] gap-1 text-xs" data-compounds>
        {PAIRS.map((pair) => {
          const id = pairId(pair.plus, pair.minus);
          const found = made.includes(id);
          return (
            <li
              key={`${id}-${found}`}
              className={`rounded-lg border px-1 py-1 leading-tight ${
                found
                  ? 'border-blue-200 bg-blue-50 text-blue-900'
                  : 'border-dashed border-warm-300 text-warm-600'
              }`}
              data-made={found ? id : undefined}
            >
              {found ? (
                <>
                  <span className="font-bold">{formulaOf(pair.plus, pair.minus)}</span>{' '}
                  {compoundName(pair.plus, pair.minus)}
                </>
              ) : (
                <>
                  {ionLabel(pair.plus)} og {ionLabel(pair.minus)}
                  <span className="sr-only">: {PUZZLE_PAGE.empty}</span>
                </>
              )}
            </li>
          );
        })}
      </ul>
      {done && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <p className="font-semibold">{PUZZLE_PAGE.found[0]}</p>
          <p className="mt-1">{PUZZLE_PAGE.found[1]}</p>
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

/** A picture with the formula, and the name where it is known, under it. */
function Captioned({
  formula,
  name,
  children,
}: {
  formula: string;
  name?: string;
  children?: ReactNode;
}) {
  return (
    <figure className="text-center">
      {children}
      <figcaption className="mt-1 text-sm text-warm-800">
        <span className="font-bold">{formula}</span> {name}
      </figcaption>
    </figure>
  );
}

const CA = cation('ca');
const CL = anion('cl');
const NO3 = anion('no3');
const O = anion('o');
/** The two oxides of copper as they look: one red powder, one black. */
const OXIDE = {
  cu1: { color: '#b4442f', label: 'Rautt duft á úrgleri.' },
  cu2: { color: '#3b3836', label: 'Svart duft á úrgleri.' },
};

/** What each prediction asks about, and what it becomes once the student has chosen. */
function PredictionPicture({ id, revealed }: { id: PuzzlePrediction['id']; revealed: boolean }) {
  switch (id) {
    case 'kalsium':
      return revealed ? (
        <Captioned key="after" formula={formulaOf(CA, CL)} name={compoundName(CA, CL)}>
          <IonPuzzle plus={CA} minus={CL} counts={lowestCounts(CA, CL)} room={2} />
        </Captioned>
      ) : (
        <Captioned key="before" formula="?">
          <IonPuzzle plus={CA} minus={CL} counts={{ cation: 1, anion: 1 }} room={2} />
        </Captioned>
      );
    case 'svigar':
      return (
        <Captioned
          key={revealed ? 'after' : 'before'}
          formula={revealed ? formulaOf(CA, NO3) : '?'}
          name={compoundName(CA, NO3)}
        >
          <IonPuzzle plus={CA} minus={NO3} counts={lowestCounts(CA, NO3)} room={2} />
        </Captioned>
      );
    case 'kopar':
      return (
        <div key={revealed ? 'after' : 'before'} className="grid grid-cols-2 gap-3">
          {(['cu1', 'cu2'] as const).map((which) => {
            const copper = cation(which);
            return (
              <Captioned key={which} formula={formulaOf(copper, O)} name={compoundName(copper, O)}>
                {revealed ? (
                  <IonPuzzle plus={copper} minus={O} counts={lowestCounts(copper, O)} room={2} />
                ) : (
                  <OxideHeap {...OXIDE[which]} />
                )}
              </Captioned>
            );
          })}
        </div>
      );
    case 'sameind':
      return (
        <div key={revealed ? 'after' : 'before'} className="grid grid-cols-2 gap-3">
          <Captioned formula="CO" name={revealed ? 'kolmónoxíð' : undefined}>
            <CarbonOxide oxygens={1} />
          </Captioned>
          <Captioned formula="CO₂" name={revealed ? 'koldíoxíð' : undefined}>
            <CarbonOxide oxygens={2} />
          </Captioned>
        </div>
      );
  }
}

/** The three ways of naming, which close the last prediction's explanation. */
function ThreeWays() {
  return (
    <ul
      className="mt-2 space-y-1.5 text-warm-800 phone-land:space-y-1 phone-land:text-xs"
      data-three-ways
    >
      {THREE_WAYS.map(({ formula, name, why }) => (
        <li
          key={formula}
          className="rounded-lg bg-white px-2.5 py-1.5 phone:py-1 phone-land:py-0.5"
        >
          <span className="font-bold">{formula}</span> <span className="font-semibold">{name}</span>{' '}
          <span className="block text-warm-700 phone-land:inline">{why}</span>
        </li>
      ))}
    </ul>
  );
}

interface Props {
  onComplete: () => void;
  onBack: () => void;
}

export function JonapuslScreen({ onComplete, onBack }: Props) {
  const [index, setIndex] = useKept('JonapuslScreen.index', 0);
  const pageRef = useItemTop<HTMLDivElement>(index, { gap: 0 });
  const next = () => (index + 1 === PAGES ? onComplete() : setIndex((n) => n + 1));
  // The card that opened the section has gone with the menu, so the section's name takes focus.
  const mainRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    focusTarget(mainRef.current?.querySelector('h1') ?? null);
  }, []);
  const prediction = index === 0 ? FIRST_PREDICTION : LATER_PREDICTIONS[index - 2];

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-white">
      <main ref={mainRef} className="mx-auto max-w-4xl px-3 py-4 sm:px-4 sm:py-6 phone:py-2">
        <SectionBar
          title={JONAPUSL_TITLE}
          onBack={onBack}
          position={{ current: index + 1, total: PAGES }}
        />
        <div ref={pageRef}>
          {index === 1 && <PuzzlePage onDone={next} />}
          {prediction && (
            <PredictionStep
              key={prediction.id}
              setup={(revealed) => (
                <>
                  <p className="mb-2 text-sm text-warm-700">
                    <Unbroken text={prediction.setup} />
                  </p>
                  <PredictionPicture id={prediction.id} revealed={revealed} />
                </>
              )}
              question={prediction.question}
              options={prediction.options.map(({ id, label }) => ({
                id,
                label: <Unbroken text={label} />,
              }))}
              outcome={prediction.outcome}
              explanation={
                <>
                  {prediction.explanation.map((sentence, place) => (
                    <p key={sentence} className={place > 0 ? 'mt-1' : ''}>
                      <Unbroken text={sentence} />
                    </p>
                  ))}
                  {prediction.id === 'sameind' && <ThreeWays />}
                </>
              }
              onDone={next}
            >
              {null}
            </PredictionStep>
          )}
        </div>
      </main>
    </div>
  );
}
