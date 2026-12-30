import { type ReactNode } from 'react';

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
import { useItemTop } from '@shared/utils';

import {
  FIRST_PREDICTION,
  KVARDAR_TITLE,
  LATER_PREDICTIONS,
  RULER_PAGE,
  STRIPS,
  SUMS,
  cmText,
  holds,
  rulerLine,
  ENOUGH,
  strip,
  sum,
  sumText,
  tommurText,
  type ScalePrediction,
  type StripId,
  type SumId,
} from '../data/kvardar';
import {
  FactorLine,
  StripOnRuler,
  StripTwoNames,
  ThermometerSums,
  TwoScaleGlass,
  TwoScaleThermometer,
} from './KvardarViews';

/**
 * Tveir kvarðar: where a conversion factor comes from, found before the levels use one. A page to
 * measure on and three predictions; nothing is counted, so it ends `Lokið` on the menu.
 */

const PAGES = 2 + LATER_PREDICTIONS.length;

/** The table of readings. Every strip has its row from the start, so nothing moves as it fills. */
function Readings({ measured, tried }: { measured: readonly StripId[]; tried: SumId | null }) {
  const head = 'whitespace-nowrap px-0.5 py-0.5 text-right font-semibold phone-land:tracking-tight';
  return (
    <table
      className="mt-2 w-full table-fixed text-sm tabular-nums phone-land:text-xs text-warm-800"
      data-readings
    >
      <thead className="border-b border-warm-300">
        <tr>
          <th scope="col" className="w-14 px-0.5 py-0.5 text-left font-semibold phone-land:w-10">
            Borði
          </th>
          <th scope="col" className={`${head} phone-land:w-10`}>
            cm
          </th>
          <th scope="col" className={head}>
            tommur
          </th>
          <th scope="col" className={`${head} w-28 phone-land:w-[5.75rem]`}>
            {tried ? sum(tried).label : 'reikniaðgerð'}
          </th>
        </tr>
      </thead>
      <tbody>
        {STRIPS.map((one) => {
          const read = measured.includes(one.id);
          const cell = 'px-0.5 text-right leading-snug';
          return (
            <tr key={one.id} data-measured={read ? one.id : undefined}>
              <th scope="row" className="px-0.5 text-left font-semibold leading-snug">
                {one.id}
              </th>
              <td className={cell}>{read && cmText(one)}</td>
              <td className={cell}>{read && tommurText(one)}</td>
              <td className={`${cell} font-bold`}>{read && tried && sumText(tried, one)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function RulerPage({ onDone }: { onDone: () => void }) {
  const [laid, setLaid] = useKept<StripId>('RulerPage.laid', STRIPS[0].id);
  const [measured, setMeasured] = useKept<StripId[]>('RulerPage.measured', [STRIPS[0].id]);
  const [tried, setTried] = useKept<SumId | null>('RulerPage.tried', null);
  /** Found once is found: a sum tried afterwards does not take the way on away again. */
  const [found, setFound] = useKept('RulerPage.found', false);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);

  const settle = (strips: StripId[], sumId: SumId | null) => {
    if (sumId && strips.length >= ENOUGH && holds(sumId, strips)) setFound(true);
  };
  const lay = (id: StripId) => {
    const strips = measured.includes(id) ? measured : [...measured, id];
    setLaid(id);
    setMeasured(strips);
    settle(strips, tried);
  };
  const work = (id: SumId) => {
    setTried(id);
    settle(measured, id);
  };

  return (
    <ExplorePage
      heading={RULER_PAGE.heading}
      body={RULER_PAGE.body}
      view={
        <div ref={viewRef}>
          <StripOnRuler strip={strip(laid)} />
          <div className="mt-2">
            <Segments
              label="Borði"
              options={STRIPS.map(({ id }) => ({ value: id, text: id }))}
              columns={4}
              value={laid}
              onChoose={lay}
            />
          </div>
          <div className="mt-2">
            <Segments
              label="Reikniaðgerð"
              options={SUMS.map(({ id, label }) => ({
                value: id,
                text: <span className="phone:text-xs phone:tracking-tight">{label}</span>,
              }))}
              value={tried}
              onChoose={work}
              columns={3}
              stacked
            />
          </div>
        </div>
      }
    >
      <Readings measured={measured} tried={tried} />
      <p
        role="status"
        className="mt-1.5 text-center text-sm font-semibold text-warm-800"
        data-ruler-line
      >
        {rulerLine(measured, tried)}
      </p>
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <p className="font-semibold">
            <Unbroken text={RULER_PAGE.found[0]} />
          </p>
          <p className="mt-1">
            <Unbroken text={RULER_PAGE.found[1]} />
          </p>
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

/** What each prediction asks about, and what it reads once the student has chosen. */
function PredictionPicture({
  id,
  revealed,
}: {
  id: ScalePrediction['id'];
  revealed: boolean;
}): ReactNode {
  switch (id) {
    case 'vatn':
      return <TwoScaleGlass both={revealed} />;
    case 'studull':
      return (
        <>
          <StripTwoNames both={revealed} />
          <FactorLine worked={revealed} />
        </>
      );
    case 'hiti':
      return <TwoScaleThermometer read={revealed} />;
  }
}

interface Props {
  onComplete: () => void;
  onBack: () => void;
}

export function KvardarScreen({ onComplete, onBack }: Props) {
  const [index, setIndex] = useKept('KvardarScreen.index', 0);
  const pageRef = useItemTop<HTMLDivElement>(index, { gap: 0 });
  const next = () => (index + 1 === PAGES ? onComplete() : setIndex((n) => n + 1));
  const prediction = index === 0 ? FIRST_PREDICTION : LATER_PREDICTIONS[index - 2];

  return (
    <div className="mx-auto max-w-4xl">
      <SectionBar
        title={KVARDAR_TITLE}
        onBack={onBack}
        position={{ current: index + 1, total: PAGES }}
      />
      <div ref={pageRef}>
        {index === 1 && <RulerPage onDone={next} />}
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
            question={<Unbroken text={prediction.question} />}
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
                {prediction.id === 'hiti' && <ThermometerSums />}
              </>
            }
            onDone={next}
          >
            {null}
          </PredictionStep>
        )}
      </div>
    </div>
  );
}
