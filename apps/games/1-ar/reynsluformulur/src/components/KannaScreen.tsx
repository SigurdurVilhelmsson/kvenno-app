import { type ReactNode } from 'react';

import {
  ExploreOnward,
  ExplorePage,
  LabAction,
  PredictionStep,
  SectionBar,
  Unbroken,
  useExploreOnward,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { useIsWide, useItemTop } from '@shared/utils';

import {
  ATOMS,
  BURNING,
  CRUCIBLE_PAGE,
  FIRST_HEATING,
  LONGER,
  MOST_HEATINGS,
  STILL_RISING,
  crucibleFound,
  isConstant,
  weighingLine,
  type CruciblePrediction,
} from '../data/deigla';
import { CompoundsPage } from './CompoundsPage';
import { BurningView, PowderBar, StripTable, WeighingView } from './DeiglaViews';

/**
 * Kanna: where a formula comes from. Magnesium is burnt in a crucible and weighed, and the two
 * masses that gives turn into numbers of atoms; then the compounds, where the largest share of
 * the mass is often not the most atoms. Nothing is counted, so it ends `Lokið`.
 */

/** Both labels stand on one line, side by side on a phone. */
const ACTION = 'phone:px-1 phone:text-sm aria-disabled:cursor-not-allowed aria-disabled:opacity-50';

/** Heated and weighed again until the student says it is all burnt, which only the balance tells. */
function CruciblePage({ onDone }: { onDone: () => void }) {
  const [heatings, setHeatings] = useKept<number>('CruciblePage.heatings', FIRST_HEATING);
  /** `Hætta að hita` was pressed after a heating that still raised the mass. */
  const [tooSoon, setTooSoon] = useKept('CruciblePage.tooSoon', false);
  const [found, setFound] = useKept('CruciblePage.found', false);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, true);
  const mayHeat = heatings < MOST_HEATINGS;

  const heat = () => {
    if (!mayHeat) return;
    setHeatings((n) => n + 1);
    setTooSoon(false);
  };
  const stop = () => (isConstant(heatings) ? setFound(true) : setTooSoon(true));

  return (
    <ExplorePage
      heading={CRUCIBLE_PAGE.heading}
      body={CRUCIBLE_PAGE.body}
      view={
        <div ref={viewRef}>
          <WeighingView heatings={heatings} />
        </div>
      }
    >
      {found ? (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          {crucibleFound(heatings).map((sentence, place) => (
            <p key={sentence} className={place > 0 ? 'mt-1' : 'font-semibold'}>
              <Unbroken text={sentence} />
            </p>
          ))}
        </ExploreOnward>
      ) : (
        <>
          <p
            role="status"
            className="mt-3 min-h-10 text-center text-sm font-semibold text-warm-800 phone:mt-2"
            data-weighing-line
          >
            <Unbroken text={tooSoon ? STILL_RISING : weighingLine(heatings)} />
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <LabAction onClick={heat} aria-disabled={!mayHeat} className={ACTION}>
              {CRUCIBLE_PAGE.heat}
            </LabAction>
            <LabAction onClick={stop} className={ACTION}>
              {CRUCIBLE_PAGE.stop}
            </LabAction>
          </div>
        </>
      )}
    </ExplorePage>
  );
}

function PredictionPicture({
  id,
  revealed,
}: {
  id: CruciblePrediction['id'];
  revealed: boolean;
}): ReactNode {
  switch (id) {
    case 'bruni':
      return <BurningView revealed={revealed} />;
    case 'lengri':
      return <StripTable revealed={revealed} />;
    case 'fjoldi':
      return <PowderBar cut={revealed} />;
  }
}

/** The pages in the order they are met. */
const PAGES = [BURNING, CruciblePage, LONGER, ATOMS, CompoundsPage];

interface Props {
  onComplete: () => void;
  onBack: () => void;
}

export function KannaScreen({ onComplete, onBack }: Props) {
  const [index, setIndex] = useKept('KannaScreen.index', 0);
  const pageRef = useItemTop<HTMLDivElement>(index, { gap: 0 });
  const wide = useIsWide();
  const next = () => (index + 1 === PAGES.length ? onComplete() : setIndex((n) => n + 1));
  const Page = PAGES[index];

  return (
    <div className={`mx-auto ${wide ? 'max-w-5xl' : 'max-w-3xl'}`}>
      <SectionBar
        title="Kanna"
        onBack={onBack}
        position={{ current: index + 1, total: PAGES.length }}
      />
      <div ref={pageRef}>
        {typeof Page === 'function' ? (
          <Page onDone={next} />
        ) : (
          <PredictionStep
            key={Page.id}
            setup={(revealed) => (
              <>
                <p className="mb-2 text-sm text-warm-700 phone:mb-1">
                  <Unbroken text={Page.setup} />
                </p>
                <PredictionPicture id={Page.id} revealed={revealed} />
              </>
            )}
            question={Page.question}
            options={[...Page.options]}
            outcome={Page.outcome}
            explanation={Page.explanation.map((sentence, place) => (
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
    </div>
  );
}
