import { EquationText, Segments } from '@shared/components';
import { useKept } from '@shared/hooks';

import { STATE_PATHS } from '../data/state-paths';
import type { StatePathExample } from '../data/state-paths';
import { kjLabel } from '../utils/kj-label';

/** The two routes keep the colours they have in Tvær leiðir: teal in steps, amber straight there. */
const STEPWISE = { line: '#0f766e', text: '#134e4a' };
const DIRECT = { line: '#b45309', text: '#78350f' };

const SUBSCRIPT = ['₁', '₂'] as const;

/** The data writes `3/2` for the parser; on the page it stands as `½` does. */
const written = (side: string): string => side.replace(/3\/2/g, '³⁄₂');

const equation = (reactants: string, products: string): string =>
  `${written(reactants)} → ${written(products)}`;

/** The drawing's own coordinates. A phone shows it at about its own size, a laptop larger. */
const VIEW = { width: 300, height: 226 };
const LEVEL = { top: 28, bottom: 198 };
const DIRECT_X = 274;
/** Where a one-step arrow too short to see is drawn enlarged: right of the steps, clear of both. */
const LENS = { left: 176, right: 294, top: 46, bottom: 88 };

function Arrow({ x, from, to, colour }: { x: number; from: number; to: number; colour: string }) {
  const down = to > from ? 1 : -1;
  // Ammonia's straight route is 46 kJ on a scale of 1 170: an arrow too short for a shaft is
  // all head, and still true to the scale.
  const head = Math.min(8, Math.abs(to - from) - 2);
  const tip = to - down;
  return (
    <g data-arrow stroke={colour} fill={colour}>
      <line x1={x} x2={x} y1={from + down} y2={tip - down * head} strokeWidth="2.5" />
      <path d={`M${x - 5} ${tip - down * head} h10 l-5 ${down * head} z`} stroke="none" />
    </g>
  );
}

/** A white edge behind a word in the drawing. */
const EDGE = { stroke: '#ffffff', strokeWidth: 4, paintOrder: 'stroke' } as const;

/**
 * The vermi of what is there before, between and after, as levels, with an arrow for each step.
 * Both routes leave the same level and end on the same level, which is the law. The arrows are
 * to scale and carry the same names as the equations beside them.
 */
function LevelDiagram({ example }: { example: StatePathExample }) {
  const { start, middle, end, middleH, totalDeltaH, steps } = example;
  const top = Math.max(0, middleH, totalDeltaH);
  const bottom = Math.min(0, middleH, totalDeltaH);
  const y = (h: number) => LEVEL.top + ((top - h) / (top - bottom)) * (LEVEL.bottom - LEVEL.top);
  const [y0, y1, y2] = [y(0), y(middleH), y(totalDeltaH)];
  // A first step that takes heat in goes up past the start, and its middle level is the top one.
  const climbs = middleH > 0;
  const firstX = 36;
  const secondX = climbs ? 148 : 138;
  // Beside a step twenty times its size the one-step arrow is all but gone, so the gap it
  // crosses is drawn again, enlarged, in a frame of its own.
  const tiny = Math.abs(totalDeltaH) * 20 < Math.abs(middleH);
  const label = [
    `Vermi efnanna á báðum leiðum, frá ${written(start)} að ${written(end)}.`,
    `Tvö skref: fyrst að ${written(middle)}, ΔH₁ = ${kjLabel(steps[0].deltaH)} kJ, svo að ${written(end)}, ΔH₂ = ${kjLabel(steps[1].deltaH)} kJ.`,
    `Eitt skref: beint að ${written(end)}, ΔH = ${kjLabel(totalDeltaH)} kJ.`,
  ].join(' ');
  return (
    <figure className="mx-auto w-full max-w-[27rem]" data-level-diagram>
      <svg
        viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
        className="h-auto w-full"
        role="img"
        aria-label={label}
      >
        {/* Up is more vermi. */}
        <g stroke="#8a8178" fill="#8a8178">
          <line x1="8" x2="8" y1={LEVEL.bottom} y2={LEVEL.top + 6} strokeWidth="1.5" />
          <path d={`M4 ${LEVEL.top + 7} h8 l-4 -7 z`} stroke="none" />
        </g>
        <text
          x="22"
          y={(LEVEL.top + LEVEL.bottom) / 2}
          fontSize="12"
          fill="#5c534a"
          textAnchor="middle"
          transform={`rotate(-90 22 ${(LEVEL.top + LEVEL.bottom) / 2})`}
        >
          Vermi
        </text>
        <g stroke="#57534e" strokeWidth="2" strokeLinecap="round">
          <line x1="26" x2="294" y1={y0} y2={y0} />
          <line x1={firstX - 10} x2={secondX + 10} y1={y1} y2={y1} />
          <line x1="26" x2="294" y1={y2} y2={y2} />
        </g>
        <Arrow x={firstX} from={y0} to={y1} colour={STEPWISE.line} />
        <Arrow x={secondX} from={y1} to={y2} colour={STEPWISE.line} />
        <Arrow x={DIRECT_X} from={y0} to={y2} colour={DIRECT.line} />
        {/* The frame's guide lines come before the words, and each word has a white edge, so a
            line that has to pass behind a number is cut there and not drawn through it. */}
        {tiny && (
          <g fill="none" stroke="#a8a29e" strokeWidth="1" strokeDasharray="3,3">
            <rect x={DIRECT_X - 9} y={y0 - 4} width="18" height={y2 - y0 + 8} />
            <line x1={DIRECT_X - 9} x2={LENS.left} y1={y0 - 4} y2={LENS.bottom + 10} />
            <line x1={DIRECT_X + 9} x2={LENS.right} y1={y0 - 4} y2={LENS.bottom + 10} />
          </g>
        )}
        <g fontSize="12" fontWeight="600" fill="#292524" {...EDGE}>
          <text
            x={climbs ? secondX + 9 : (VIEW.width + 20) / 2}
            y={y0 - 8}
            textAnchor={climbs ? 'start' : 'middle'}
          >
            {written(start)}
          </text>
          <text
            x={climbs ? (firstX + secondX) / 2 : secondX + 16}
            y={climbs ? y1 - 8 : y1 + 4}
            textAnchor={climbs ? 'middle' : 'start'}
          >
            {written(middle)}
          </text>
          <text
            x={climbs ? (firstX + secondX) / 2 : (VIEW.width + 20) / 2}
            y={y2 + 17}
            textAnchor="middle"
          >
            {written(end)}
          </text>
        </g>
        <g fontSize="12" className="tabular-nums" {...EDGE}>
          <text x={firstX + 9} y={(y0 + y1) / 2 + 4} fill={STEPWISE.text}>
            ΔH₁ = {kjLabel(steps[0].deltaH)}
          </text>
          <text
            x={climbs ? secondX + 9 : secondX - 9}
            y={(y1 + y2) / 2 + 4}
            textAnchor={climbs ? 'start' : 'end'}
            fill={STEPWISE.text}
          >
            ΔH₂ = {kjLabel(steps[1].deltaH)}
          </text>
          <text
            x={DIRECT_X - 9}
            y={
              tiny ? (LENS.top + LENS.bottom) / 2 + 4 : LEVEL.top + (LEVEL.bottom - LEVEL.top) * 0.6
            }
            textAnchor="end"
            fill={DIRECT.text}
          >
            ΔH = {kjLabel(totalDeltaH)}
          </text>
        </g>
        {tiny && (
          <g data-lens>
            <rect
              x={LENS.left}
              y={LENS.top - 10}
              width={LENS.right - LENS.left}
              height={LENS.bottom - LENS.top + 20}
              rx="6"
              fill="none"
              stroke="#a8a29e"
            />
            <g stroke="#57534e" strokeWidth="2" strokeLinecap="round">
              <line x1={LENS.left + 6} x2={LENS.right - 6} y1={LENS.top} y2={LENS.top} />
              <line x1={LENS.left + 6} x2={LENS.right - 6} y1={LENS.bottom} y2={LENS.bottom} />
            </g>
            <Arrow x={DIRECT_X} from={LENS.top} to={LENS.bottom} colour={DIRECT.line} />
          </g>
        )}
      </svg>
      <figcaption className="text-center text-xs text-warm-600">
        ΔH í kJ.
        {tiny &&
          ' Örvarnar eru í réttum hlutföllum. Örin fyrir leiðina í einu skrefi er því mjög stutt og er sýnd stækkuð í rammanum.'}
      </figcaption>
    </figure>
  );
}

/**
 * One line of a route: which step, its equation, its ΔH. An upright phone has no room for the
 * equation beside its ΔH, so there it takes a line of its own, under the step's name when it
 * has one.
 */
function Row({
  name,
  text,
  symbol,
  value,
  sum = false,
}: {
  name?: string;
  text: string;
  symbol: string;
  value: number;
  sum?: boolean;
}) {
  return (
    <li
      className={`flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-sm text-warm-800 ${
        sum ? 'border-t border-warm-400 pt-1.5 font-semibold' : ''
      }`}
    >
      {name && <span className="w-16 shrink-0 text-warm-600">{name}</span>}
      <span className={`flex-1 max-sm:basis-full ${name ? 'max-sm:order-last' : ''}`}>
        <EquationText equation={text} />
      </span>
      <span className="ml-auto whitespace-nowrap text-right tabular-nums">
        {symbol} = {kjLabel(value)} kJ
      </span>
    </li>
  );
}

interface StatePathComparisonProps {
  /** Examples left out of the panel, e.g. one whose steps print an open question's answer. */
  withheldExampleIds?: string[];
}

/**
 * The law as a worked example under every item of part 1: the same reaction in one step and in
 * two, each written out as equations, beside a diagram of the levels they run between.
 *
 * **Until 2026-12-26 the routes were names without equations and had a switch, `Sýna saman`,
 * that moved two curves by three units** (Siggi: it "doesn't seem to do anything"). Both routes
 * now always stand side by side, so there is nothing to switch on.
 */
export function StatePathComparison({ withheldExampleIds = [] }: StatePathComparisonProps) {
  const examples = STATE_PATHS.filter((e) => !withheldExampleIds.includes(e.id));
  const [chosen, setChosen] = useKept('StatePathComparison.chosen', examples[0].id);
  const example = examples.find((e) => e.id === chosen) ?? examples[0];
  const { start, end, steps, totalDeltaH } = example;

  return (
    <section
      aria-labelledby="state-paths-title"
      className="rounded-2xl bg-white p-4 shadow-lg sm:p-6 phone:p-3"
      data-state-paths
    >
      <h3 id="state-paths-title" className="mb-3 text-lg font-bold text-warm-800 phone:text-base">
        Ástandsfall: tvær leiðir, sama ΔH
      </h3>
      <div className="mb-4 max-w-md phone:mb-3">
        <Segments
          label="Myndun"
          options={examples.map((e) => ({ value: e.id, text: e.product }))}
          value={example.id}
          onChoose={setChosen}
          columns={3}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-6 phone:gap-3">
        <div className="space-y-3">
          <div
            className="rounded-r-lg border-l-4 bg-warm-50 p-3"
            style={{ borderColor: DIRECT.line }}
            data-route="direct"
          >
            <h4 className="font-semibold" style={{ color: DIRECT.text }}>
              Í einu skrefi
            </h4>
            <p className="mb-2 text-sm text-warm-700">{example.direct}</p>
            <ol>
              <Row text={equation(start, end)} symbol="ΔH" value={totalDeltaH} />
            </ol>
          </div>
          <div
            className="rounded-r-lg border-l-4 bg-warm-50 p-3"
            style={{ borderColor: STEPWISE.line }}
            data-route="stepwise"
          >
            <h4 className="font-semibold" style={{ color: STEPWISE.text }}>
              Í tveimur skrefum
            </h4>
            <p className="mb-2 text-sm text-warm-700">{example.stepwise}</p>
            <ol className="space-y-1.5">
              {steps.map((step, i) => (
                <Row
                  key={step.products}
                  name={`Skref ${i + 1}`}
                  text={equation(step.reactants, step.products)}
                  symbol={`ΔH${SUBSCRIPT[i]}`}
                  value={step.deltaH}
                />
              ))}
              <Row name="Samtals" text={equation(start, end)} symbol="ΔH" value={totalDeltaH} sum />
            </ol>
            <p className="mt-1.5 text-sm text-warm-700">{example.cancels}</p>
          </div>
        </div>
        <LevelDiagram example={example} />
      </div>

      <p className="mt-4 text-sm text-warm-800 phone:mt-3">
        Báðar leiðir byrja á sömu efnum og enda á sömu efnum, svo að ΔH er það sama. Vermi (H) er{' '}
        <strong>ástandsfall</strong>: gildi þess fer aðeins eftir upphafs- og lokaástandi, ekki
        leiðinni þar á milli.
      </p>
    </section>
  );
}
