import {
  ExploreOnward,
  ExplorePage,
  PredictionStep,
  SectionBar,
  Unbroken,
  useExploreOnward,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { useItemTop } from '@shared/utils';

import {
  LEIDAKORT_TITLE,
  PAGES,
  sameStation,
  startLine,
  visit,
  type Journey,
  type Station,
} from '../data/leidakort';
import { MassPair, RouteMap } from './LeidakortViews';

/**
 * Flæðiritið: which ratios lead from one unit to another, before any number is set in. Two
 * predictions on what an equation says about mass, and four routes to find on a map of units.
 * Nothing is counted, so it ends `Lokið`.
 */

/** One journey. The way on appears when the route reaches its end, and stays. */
function JourneyPage({ journey, onDone }: { journey: Journey; onDone: () => void }) {
  const [{ route, line }, setTrip] = useKept<ReturnType<typeof visit>>('JourneyPage.trip', {
    route: [journey.from],
    line: startLine(journey),
  });
  const [found, setFound] = useKept('JourneyPage.found', false);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);

  const go = (to: Station) => {
    const trip = visit(journey, route, to);
    setTrip(trip);
    if (trip.route.some((station) => sameStation(station, journey.to))) setFound(true);
  };

  return (
    <ExplorePage
      heading={journey.heading}
      body={journey.body}
      view={
        <div ref={viewRef}>
          <p className="mb-2 text-center font-bold text-warm-900 phone:mb-1" data-equation>
            <span className="whitespace-nowrap phone:tracking-tight">{journey.equation}</span>
          </p>
          <RouteMap journey={journey} route={route} onVisit={go} />
        </div>
      }
    >
      <p
        role="status"
        className="mt-3 min-h-10 text-center text-sm font-semibold text-warm-800 phone:mt-2"
        data-route-line
      >
        <Unbroken text={line} />
      </p>
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          {journey.found.map((sentence, place) => (
            <p key={sentence} className={place > 0 ? 'mt-1' : 'font-semibold'}>
              <Unbroken text={sentence} />
            </p>
          ))}
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

interface Props {
  onComplete: () => void;
  onBack: () => void;
}

export function LeidakortScreen({ onComplete, onBack }: Props) {
  const [index, setIndex] = useKept('LeidakortScreen.index', 0);
  const pageRef = useItemTop<HTMLDivElement>(index, { gap: 0 });
  const next = () => (index + 1 === PAGES.length ? onComplete() : setIndex((n) => n + 1));
  const page = PAGES[index];

  return (
    <div className="mx-auto max-w-4xl">
      <SectionBar
        title={LEIDAKORT_TITLE}
        onBack={onBack}
        position={{ current: index + 1, total: PAGES.length }}
      />
      <div ref={pageRef}>
        {'equation' in page ? (
          <JourneyPage key={page.id} journey={page} onDone={next} />
        ) : (
          <PredictionStep
            key={page.id}
            setup={(revealed) => (
              <>
                <p className="mb-2 text-sm text-warm-700 phone:mb-1">
                  <Unbroken text={page.setup} />
                </p>
                <MassPair picture={page.picture} revealed={revealed} />
              </>
            )}
            question={page.question}
            options={[...page.options]}
            outcome={page.outcome}
            explanation={page.explanation.map((sentence, place) => (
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
