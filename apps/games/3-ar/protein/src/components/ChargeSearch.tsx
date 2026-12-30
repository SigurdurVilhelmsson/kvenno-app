import { useEffect, useRef } from 'react';

import { ExploreOnward, ExplorePage, Segments, useExploreOnward } from '@shared/components';
import { RuleQuestion, Words } from '@shared/components/Sections';
import { useKept } from '@shared/hooks';
import { counted, useRevealAfterCommit } from '@shared/utils';

import { capital } from '../data/aminos';
import { one, PH, SEARCH, SEARCHED, seenBoth, signed, type Tried } from '../data/hledsla';
import { chargeAt, formAt, type Amino } from '../engine/amino';
import { aminoInWords, PeptideView } from './PeptideView';

const SLIDER =
  'h-2 w-full cursor-pointer appearance-none rounded-lg bg-warm-200 accent-kvenno-orange-600 pointer-coarse:h-11 pointer-coarse:rounded-none pointer-coarse:bg-transparent pointer-coarse:bg-[linear-gradient(var(--color-warm-200),var(--color-warm-200))] pointer-coarse:bg-[length:100%_8px] pointer-coarse:bg-center pointer-coarse:bg-no-repeat';

const tryAt = (amino: Amino, pH: number): Tried => ({
  id: amino.id,
  pH,
  charge: chargeAt(amino, pH),
});

/** An amino acid at any pH: what holds H⁺, and the mean charge with a point for each pH tried. */
export function ChargeSearch({ onDone }: { onDone: () => void }) {
  const [amino, setAmino] = useKept<Amino>('ChargeSearch.amino', SEARCHED[0]);
  const [pH, setPH] = useKept('ChargeSearch.pH', PH.start);
  const [tried, setTried] = useKept<readonly Tried[]>('ChargeSearch.tried', () => [
    tryAt(SEARCHED[0], PH.start),
  ]);
  const [found, setFound] = useKept('ChargeSearch.found', false);
  const [asked, setAsked] = useKept('ChargeSearch.asked', false);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  const questionRef = useRef<HTMLDivElement>(null);
  useRevealAfterCommit(asked, () => ({
    bottom: questionRef.current,
    tops: [viewRef.current, questionRef.current],
    focus: null,
  }));
  const show = (next: Amino, at: number): readonly Tried[] => {
    setAmino(next);
    setPH(at);
    const own = tryAt(next, at);
    const all = tried.some(({ id, pH: seen }) => id === own.id && seen === own.pH)
      ? tried
      : [...tried, own];
    setTried(all);
    return all;
  };
  // The question waits until the slider is let go: it scrolls the page on a phone, and a page
  // that moves under a finger takes the slider with it. React's `onChange` comes at every step;
  // the browser's own `change` comes once, at the end.
  const sliderRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const slider = sliderRef.current!;
    const letGo = () => {
      if (seenBoth([...tried, tryAt(amino, Number(slider.value))])) setAsked(true);
    };
    slider.addEventListener('change', letGo);
    return () => slider.removeEventListener('change', letGo);
  }, [amino, setAsked, tried]);
  const form = formAt(amino, pH);
  const charge = signed(chargeAt(amino, pH), 1);

  return (
    <ExplorePage
      heading={SEARCH.heading}
      body={SEARCH.body}
      view={
        <div ref={viewRef} className="mx-auto max-w-md">
          <Segments
            label="Amínósýra"
            stacked
            columns={3}
            options={SEARCHED.map(({ id, name }) => ({ value: id, text: capital(name) }))}
            value={amino.id}
            onChoose={(id) => {
              if (
                seenBoth(
                  show(
                    SEARCHED.find((each) => each.id === id)!,
                    pH
                  )
                )
              )
                setAsked(true);
            }}
          />
          <div className="mt-2 flex h-50 items-end justify-center phone:mt-1">
            <PeptideView peptide={[amino]} form={form} label={aminoInWords(amino, form)} />
          </div>
          <p className="mt-1 text-center text-warm-800" aria-live="polite" data-charge={charge}>
            Við <span className="font-bold whitespace-nowrap">pH {one(pH)}</span> er heildarhleðslan{' '}
            <span className="font-bold whitespace-nowrap">{charge}</span>
          </p>
          <ChargePlot points={tried.filter(({ id }) => id === amino.id)} pH={pH} />
          <input
            ref={sliderRef}
            type="range"
            min={PH.from}
            max={PH.to}
            step={PH.step}
            value={pH}
            onChange={(event) => show(amino, Number(event.target.value))}
            aria-label="pH lausnarinnar"
            aria-valuetext={`pH ${one(pH)}`}
            className={SLIDER}
          />
        </div>
      }
    >
      {asked && (
        <RuleQuestion
          boxRef={questionRef}
          question={SEARCH.question}
          rules={SEARCH.rules}
          found={found}
          onFound={() => setFound(true)}
        />
      )}
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Words text={SEARCH.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

const WIDE = 320;
const HIGH = 100;
const EDGE = 8;
const x = (pH: number) => EDGE + (pH / PH.to) * (WIDE - 2 * EDGE);
const y = (charge: number) => 48 - charge * 18;

/** The charge at each pH tried. The pH axis stands over the slider and is as wide as it. */
function ChargePlot({ points, pH }: { points: readonly Tried[]; pH: number }) {
  return (
    <svg
      role="img"
      aria-label={`Graf af heildarhleðslu eftir pH. ${points.length === 1 ? 'Einn punktur er kominn' : counted(points.length, 'punktur er kominn', 'punktar eru komnir')} á það.`}
      viewBox={`0 0 ${WIDE} ${HIGH}`}
      className="mt-1 block w-full"
    >
      {[2, 1, 0, -1, -2].map((charge) => (
        <g key={charge}>
          <line
            x1={EDGE}
            x2={WIDE - EDGE}
            y1={y(charge)}
            y2={y(charge)}
            className={charge === 0 ? 'stroke-warm-500' : 'stroke-warm-200'}
          />
          {charge !== 0 && (
            <text x={EDGE + 1} y={y(charge) - 2} fontSize={10} className="fill-warm-600">
              {signed(charge)}
            </text>
          )}
        </g>
      ))}
      {[0, 2, 4, 6, 8, 10, 12, 14].map((tick) => (
        <text
          key={tick}
          x={x(tick)}
          y={HIGH - 2}
          textAnchor={tick === 0 ? 'start' : tick === 14 ? 'end' : 'middle'}
          fontSize={11}
          className="fill-warm-600"
        >
          {tick === 0 ? 'pH 0' : tick}
        </text>
      ))}
      {points.map((point) => (
        <circle
          key={point.pH}
          data-point={point.pH}
          cx={x(point.pH)}
          cy={y(point.charge)}
          r={point.pH === pH ? 5.5 : 3.5}
          className={point.pH === pH ? 'fill-kvenno-orange' : 'fill-teal-700'}
        />
      ))}
    </svg>
  );
}
