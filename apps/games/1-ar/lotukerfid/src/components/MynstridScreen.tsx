import { useLayoutEffect, useRef } from 'react';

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

import {
  FILLED,
  FIRST_SIXTEEN,
  GAPS,
  GAPS_NEEDED,
  GAPS_PAGE,
  MYNSTRID_TITLE,
  NOBLE_GASES,
  PERIOD,
  PREDICTIONS,
  ROWS_PAGE,
  ROW_LENGTHS,
  WITH_NOBLE_GASES,
  element,
  inRows,
  matchingColumns,
  withThreeMore,
  type PatternPrediction,
} from '../data/mynstrid';
import { PatternTable } from './PatternTable';

/**
 * Mynstrið: the elements in order of atomic mass, put into rows until those that behave alike
 * share a column. Two pages to try things on and three predictions; nothing is right or wrong and
 * nothing is counted, so it ends `Lokið` on the menu.
 */

const PAGES = 2 + PREDICTIONS.length;
const MOST_ROWS = Math.ceil(FIRST_SIXTEEN.length / ROW_LENGTHS[0]);

/** The three places after calcium that may stand empty, by how many the student leaves. */
const gapCells = (count: number) =>
  Array.from({ length: count }, (_, n) => ({ row: 2, column: 2 + n }));

function RowsPage({ onDone }: { onDone: () => void }) {
  const [length, setLength] = useKept<number>('RowsPage.length', ROW_LENGTHS[0]);
  /** Once the row length has been found it stays found, whatever is tried after it. */
  const [done, setDone] = useKept('RowsPage.done', false);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(done, false);
  const rows = inRows(FIRST_SIXTEEN, length);

  return (
    <ExplorePage
      heading={ROWS_PAGE.heading}
      body={ROWS_PAGE.body}
      view={
        <div ref={viewRef}>
          <PatternTable rows={rows} matching={matchingColumns(rows)} room={MOST_ROWS} />
        </div>
      }
    >
      <div className="mt-2">
        <Segments
          label={ROWS_PAGE.setting}
          options={ROW_LENGTHS.map((value) => ({ value: value as number, text: value }))}
          value={length}
          onChoose={(value) => {
            setLength(value);
            if (value === PERIOD) setDone(true);
          }}
          columns={4}
          stacked
        />
      </div>
      <p role="status" className="mt-2 text-sm text-warm-800" data-pattern-line>
        <Unbroken text={ROWS_PAGE.status(length)} />
      </p>
      {done && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <p className="font-semibold">{ROWS_PAGE.found[0]}</p>
          <p className="mt-1">{ROWS_PAGE.found[1]}</p>
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

function GapsPage({ onDone }: { onDone: () => void }) {
  const [gaps, setGaps] = useKept<number>('GapsPage.gaps', GAPS[0]);
  const [done, setDone] = useKept('GapsPage.done', false);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(done, false);

  return (
    <ExplorePage
      heading={GAPS_PAGE.heading}
      body={GAPS_PAGE.body}
      view={
        <div ref={viewRef}>
          <PatternTable
            rows={withThreeMore(gaps)}
            matching={matchingColumns(withThreeMore(gaps))}
            gaps={gapCells(gaps)}
          />
        </div>
      }
    >
      <div className="mt-2">
        <Segments
          label={GAPS_PAGE.setting}
          options={GAPS.map((value) => ({ value: value as number, text: value }))}
          value={gaps}
          onChoose={(value) => {
            setGaps(value);
            if (value === GAPS_NEEDED) setDone(true);
          }}
          stacked
        />
      </div>
      <p role="status" className="mt-2 text-sm text-warm-800" data-pattern-line>
        <Unbroken text={GAPS_PAGE.status(gaps)} />
      </p>
      {done && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <p className="font-semibold">{GAPS_PAGE.found[0]}</p>
          <p className="mt-1">{GAPS_PAGE.found[1]}</p>
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

/** The table each prediction asks about, and what it becomes once the student has chosen. */
function PredictionTable({ id, revealed }: { id: PatternPrediction['id']; revealed: boolean }) {
  switch (id) {
    case 'germanium':
      return revealed ? (
        <PatternTable key="after" rows={FILLED} fresh={[element('Ga'), element('Ge')]} />
      ) : (
        <PatternTable
          key="before"
          rows={withThreeMore(GAPS_NEEDED)}
          gaps={gapCells(GAPS_NEEDED).map((cell, n) => (n === 1 ? { ...cell, mark: '?' } : cell))}
        />
      );
    case 'argon':
      return revealed ? (
        <PatternTable key="after" rows={WITH_NOBLE_GASES} top="number" fresh={NOBLE_GASES} />
      ) : (
        <PatternTable key="before" rows={FILLED} />
      );
    case 'outer':
      return (
        <PatternTable
          key={revealed ? 'after' : 'before'}
          rows={WITH_NOBLE_GASES}
          top="number"
          bottom={revealed ? 'outer' : 'hydrogens'}
        />
      );
  }
}

interface Props {
  onComplete: () => void;
  onBack: () => void;
}

export function MynstridScreen({ onComplete, onBack }: Props) {
  const [index, setIndex] = useKept('MynstridScreen.index', 0);
  const pageRef = useItemTop<HTMLDivElement>(index, { gap: 0 });
  const next = () => (index + 1 === PAGES ? onComplete() : setIndex((n) => n + 1));
  // The card that opened the section has gone with the menu, so the section's name takes focus.
  const mainRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    focusTarget(mainRef.current?.querySelector('h1') ?? null);
  }, []);
  const prediction = PREDICTIONS[index - 2];

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-white">
      <main ref={mainRef} className="mx-auto max-w-4xl px-3 py-4 sm:px-4 sm:py-6 phone:py-2">
        <SectionBar
          title={MYNSTRID_TITLE}
          onBack={onBack}
          position={{ current: index + 1, total: PAGES }}
        />
        <div ref={pageRef}>
          {index === 0 && <RowsPage onDone={next} />}
          {index === 1 && <GapsPage onDone={next} />}
          {prediction && (
            <PredictionStep
              key={prediction.id}
              setup={(revealed) => (
                <>
                  <p className="mb-2 text-sm text-warm-700">
                    <Unbroken text={prediction.setup} />
                  </p>
                  <PredictionTable id={prediction.id} revealed={revealed} />
                </>
              )}
              question={prediction.question}
              options={prediction.options.map(({ id, label }) => ({
                id,
                label: <Unbroken text={label} />,
              }))}
              outcome={prediction.outcome}
              explanation={prediction.explanation.map((sentence, place) => (
                <p key={sentence} className={place > 0 ? 'mt-1' : ''}>
                  <Unbroken text={sentence} />
                </p>
              ))}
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
