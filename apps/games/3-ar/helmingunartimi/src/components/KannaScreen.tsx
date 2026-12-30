import {
  Becomes,
  CardPicture,
  ExploreOnward,
  ExplorePage,
  PredictionPage,
  Segments,
  StepSlider,
  Unbroken,
  UncountedPages,
  Unknown,
  useExploreOnward,
  type UncountedProps,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { counted, countForm, useIsWide } from '@shared/utils';

import {
  ALDUR,
  COLUMNS,
  CURVE_END,
  FERILL,
  FOLLOWED,
  isHalf,
  KANNA_SUMMARY,
  KANNA_TITLE,
  nucleiAt,
  PASSED_END,
  PASSED_STEP,
  RADON,
  SAMPLE,
  STARTS,
  STEP,
  STEP_SHARE,
  STEPS,
  TILVILJUN,
  VETERANS,
  VETERANS_LEFT,
  type Followed,
} from '../data/kanna';
import { pass } from '../engine/sundrun';
import { NOW, START } from './colors';
import { DecayGraph } from './DecayGraph';
import { gridSize, Kjarnar, placeOf } from './Kjarnar';

/** Kanna: chance in one nucleus, order in four hundred, and a clock that never runs down. */
export function KannaScreen(props: UncountedProps) {
  return (
    <UncountedPages
      {...props}
      title={KANNA_TITLE}
      summary={KANNA_SUMMARY}
      pages={[
        (next) => <Tilviljun onDone={next} />,
        (next) => <Ferill onDone={next} />,
        (next) => (
          <PredictionPage
            card={ALDUR}
            onDone={next}
            picture={(revealed) => <VeteransPicture revealed={revealed} />}
          />
        ),
      ]}
    />
  );
}

const ACTION =
  'min-h-11 rounded-lg border-2 border-warm-300 bg-white px-2 font-semibold text-warm-800 transition-colors hover:border-kvenno-orange aria-disabled:opacity-40 aria-disabled:hover:border-warm-300';

type Sample = readonly (number | null)[];
const FRESH: Sample = Array.from({ length: SAMPLE }, () => null);
const TIMES = Array.from({ length: STEPS + 1 }, (_, i) => i * STEP);
const left = (sample: Sample, step: number) =>
  sample.filter((decayedIn) => decayedIn === null || decayedIn > step).length;

/** What became of the picked nucleus, after its letter, and at the end which of the three went first. */
function fate(sample: Sample, step: number, picked: Followed): string {
  const mine = sample[FOLLOWED.find(({ id }) => id === picked)!.at];
  const own =
    mine === null
      ? 'er enn heill.'
      : `sundraðist á milli {${(mine - 1) * STEP} og ${mine * STEP} s}.`;
  if (step < STEPS) return own;
  const gone = FOLLOWED.map(({ id, at }) => ({ id, when: sample[at] ?? Infinity }));
  const first = Math.min(...gone.map(({ when }) => when));
  const names = gone.filter(({ when }) => when === first).map(({ id }) => id);
  if (first === Infinity) return `${own} Það eru hinir tveir líka.`;
  if (names.length === 1) return `${own} ${names[0]} sundraðist fyrst.`;
  return `${own} ${names.slice(0, -1).join(', ')} og ${names.at(-1)} sundruðust fyrstir, á sama bili.`;
}

function Tilviljun({ onDone }: { onDone: () => void }) {
  const [picked, setPicked] = useKept<Followed | null>('Tilviljun.picked', null);
  const [sample, setSample] = useKept<Sample>('Tilviljun.sample', FRESH);
  const [step, setStep] = useKept('Tilviljun.step', 0);
  /** What was left at each time in the samples that are finished. */
  const [finished, setFinished] = useKept<readonly (readonly number[])[]>('Tilviljun.finished', []);
  const found = finished.length >= 2;
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  const wide = useIsWide();
  const over = step === STEPS;
  const readings = (of: Sample, until: number) =>
    TIMES.slice(0, until + 1).map((_, i) => left(of, i));

  const waitOn = () => {
    if (!picked || over) return;
    const next = pass(sample, step + 1, STEP_SHARE, Math.random);
    setSample(next);
    setStep(step + 1);
    if (step + 1 === STEPS) setFinished((now) => [...now, readings(next, STEPS)]);
  };
  const renew = () => {
    if (!over) return;
    setSample(FRESH);
    setStep(0);
  };

  // The last two samples, the one under way last.
  const rows = (over ? finished : [...finished, readings(sample, step)]).slice(-2);
  const firstNumber = finished.length + (over ? 0 : 1) - rows.length + 1;
  const table = (
    <table className="w-full table-fixed text-center text-sm text-warm-800" data-readings data-live>
      <caption className="sr-only">Heilir kjarnar í hvoru sýni</caption>
      <thead>
        <tr className="text-xs text-warm-600">
          <th scope="col" className="w-16 text-left font-normal">
            Eftir
          </th>
          {TIMES.map((time) => (
            <th key={time} scope="col" className="font-normal">
              {time} s
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={firstNumber + i} className="border-t border-warm-200">
            <th scope="row" className="py-0.5 text-left font-semibold">
              Sýni {firstNumber + i}
            </th>
            {TIMES.map((time, at) => (
              <td key={time} className={time % (2 * STEP) === 0 ? 'font-bold' : undefined}>
                {row[at] ?? '–'}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );

  const size = gridSize(SAMPLE, COLUMNS);
  const count = left(sample, step);
  return (
    <ExplorePage
      heading={TILVILJUN.heading}
      body={TILVILJUN.body}
      view={
        <div ref={viewRef} className="mx-auto max-w-lg phone:max-w-[19rem]">
          <svg
            viewBox={`-3 -3 ${size.width + 6} ${size.height + 6}`}
            className="block h-auto w-full"
            role="img"
            aria-label={`Sýni með 400 kjörnum. ${count} þeirra ${countForm(count, 'er heill', 'eru heilir')} þegar ${step * STEP} sekúndur eru liðnar. Kjarnarnir A, B og C eru merktir.`}
            data-live
          >
            <Kjarnar whole={sample.map((decayedIn) => decayedIn === null)} columns={COLUMNS}>
              {FOLLOWED.map(({ id, at }) => {
                const { x, y } = placeOf(at, COLUMNS);
                return (
                  <g key={id}>
                    <circle
                      cx={x}
                      cy={y}
                      r={6.2}
                      fill="none"
                      stroke={id === picked ? NOW : '#1c1917'}
                      strokeWidth={id === picked ? 2.6 : 1.8}
                    />
                    <text
                      x={x + 13}
                      y={y + 4.2}
                      fontSize={12}
                      fontWeight={800}
                      textAnchor="middle"
                      fill={id === picked ? NOW : '#1c1917'}
                      stroke="#ffffff"
                      strokeWidth={4}
                      strokeLinejoin="round"
                      paintOrder="stroke"
                    >
                      {id}
                    </text>
                  </g>
                );
              })}
            </Kjarnar>
          </svg>
          {wide && <div className="mt-3">{table}</div>}
        </div>
      }
    >
      <div className="mt-3 space-y-2 phone:mt-2">
        <Segments
          label="Spáin þín"
          columns={3}
          options={FOLLOWED.map(({ id }) => ({ value: id as Followed, text: id }))}
          value={picked}
          onChoose={setPicked}
        />
        <div className="grid grid-cols-2 gap-1.5">
          <button type="button" aria-disabled={!picked || over} onClick={waitOn} className={ACTION}>
            Bíða í {STEP} s
          </button>
          <button type="button" aria-disabled={!over} onClick={renew} className={ACTION}>
            Nýtt sýni
          </button>
        </div>
        <p className="text-sm text-warm-800" role="status">
          <strong className="whitespace-nowrap" data-live>
            {step * STEP} s: {count} eftir.
          </strong>{' '}
          {picked ? (
            <>
              {picked}{' '}
              <span data-live>
                <Unbroken text={fate(sample, step, picked)} />
              </span>
            </>
          ) : (
            'Veldu fyrst einn af kjörnunum þremur.'
          )}
        </p>
        {!wide && table}
      </div>
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Unbroken text={TILVILJUN.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

function Ferill({ onDone }: { onDone: () => void }) {
  const [start, setStart] = useKept<number>('Ferill.start', STARTS[0]);
  const [passed, setPassed] = useKept('Ferill.passed', 0);
  const [halved, setHalved] = useKept<readonly number[]>('Ferill.halved', []);
  const found = halved.length === STARTS.length;
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);

  const now = start + passed;
  const set = (value: number) => {
    setPassed(value);
    if (isHalf(value) && !halved.includes(start)) setHalved([...halved, start]);
  };

  return (
    <ExplorePage
      heading={FERILL.heading}
      body={FERILL.body}
      view={
        <div ref={viewRef} className="mx-auto max-w-lg phone:max-w-[20rem]">
          <DecayGraph
            amount={SAMPLE}
            half={RADON}
            end={CURVE_END}
            timeTicks={[0, 50, 100, 150, 200]}
            amountTicks={[0, 100, 200, 300, 400]}
            timeName="Tími (s)"
            amountName="Kjarnar eftir"
            marks={[
              { time: start, color: START, guides: true },
              { time: now, color: NOW, guides: true },
            ]}
            label={`Ferill sem fellur frá 400 kjörnum, hratt fyrst og svo hægar. Byrjunin er við ${nucleiAt(start)} kjarna og punkturinn er nú við ${nucleiAt(now)}.`}
          />
        </div>
      }
    >
      <div className="mt-3 space-y-2 phone:mt-2">
        <Segments
          label="Kjarnar í byrjun"
          columns={3}
          options={STARTS.map((value) => ({
            value: value as number,
            text: String(nucleiAt(value)),
          }))}
          value={start}
          onChoose={(value) => {
            setStart(value);
            setPassed(0);
          }}
        />
        <StepSlider
          id="timi"
          name="Tími frá byrjun"
          reading={`${passed} s`}
          more="Bíða lengur"
          less="Bíða skemur"
          value={passed}
          max={PASSED_END}
          step={PASSED_STEP}
          onChange={set}
        />
        <p className="text-sm text-warm-800" role="status">
          <strong className="whitespace-nowrap">
            {counted(nucleiAt(now), 'kjarni er', 'kjarnar eru')} eftir.
          </strong>{' '}
          {isHalf(passed) && 'Það er um helmingur.'}
        </p>
        <table className="w-full table-fixed text-center text-sm text-warm-800" data-readings>
          <caption className="sr-only">Tíminn þar til helmingurinn er eftir</caption>
          <tbody>
            <tr className="text-xs text-warm-600">
              <th scope="row" className="w-28 text-left font-normal">
                Byrjun
              </th>
              {STARTS.map((value) => (
                <td key={value}>{nucleiAt(value)}</td>
              ))}
            </tr>
            <tr className="border-t border-warm-200">
              <th scope="row" className="py-0.5 text-left font-semibold">
                Tími
              </th>
              {STARTS.map((value) => (
                <td key={value} className="font-bold">
                  {halved.includes(value) ? `${2 * STEP} s` : '–'}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Unbroken text={FERILL.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

/** Twenty nuclei that have lasted long, and what is left of them after one half-life more. */
function VeteransPicture({ revealed }: { revealed: boolean }) {
  const { width, height } = gridSize(VETERANS, 5);
  const scale = 2.6;
  return (
    <div className="mx-auto max-w-sm phone:max-w-[17rem]">
      <CardPicture
        width={360}
        height={height * scale + 8}
        label={`20 kjarnar sem hafa enst í 10 mínútur. ${revealed ? 'Eftir 56 sekúndur í viðbót eru 10 þeirra eftir.' : 'Hve margir eru eftir 56 sekúndum síðar er það sem spurt er um.'}`}
        columns={[
          { at: 70, name: 'Eftir 10 mínútur', value: '20' },
          {
            at: 290,
            name: '56 s síðar',
            value: revealed ? VETERANS_LEFT.length : '?',
            asked: !revealed,
          },
        ]}
      >
        <g transform={`translate(${70 - (width * scale) / 2} 4) scale(${scale})`}>
          <Kjarnar whole={Array.from({ length: VETERANS }, () => true)} columns={5} />
        </g>
        <Becomes x={180} y={(height * scale) / 2 + 4} length={50} />
        {revealed ? (
          <g transform={`translate(${290 - (width * scale) / 2} 4) scale(${scale})`}>
            <Kjarnar
              whole={Array.from({ length: VETERANS }, (_, i) => VETERANS_LEFT.includes(i))}
              columns={5}
            />
          </g>
        ) : (
          <Unknown x={290} y={(height * scale) / 2 + 4} size={64} />
        )}
      </CardPicture>
    </div>
  );
}
