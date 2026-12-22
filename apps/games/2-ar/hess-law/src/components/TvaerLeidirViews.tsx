import { formatDecimal } from '@shared/utils';

import { EQUATIONS, TABLE } from '../data/tvaer-leidir';

/**
 * The ΔH of the three reactions as the pictures print them, in kJ/mól. A value
 * the student has not found yet is `null` and prints as a question mark.
 */
export interface RouteValues {
  first: string;
  second: string | null;
  direct: string | null;
}

const SUBSCRIPT = { 1: '₁', 2: '₂', 3: '₃' } as const;
const shown = (value: string | null): string => value ?? '?';

/**
 * The three reactions, numbered. Their ΔH are printed by the picture of the
 * two routes, which always stands right under the list, so the list does not
 * print them a second time: with both, the field was off the screen on a small
 * phone and the verdict half off it on a laptop.
 */
export function EquationList() {
  return (
    <dl
      className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm text-warm-800 phone:gap-y-1"
      data-equations
    >
      {([1, 2, 3] as const).map((n) => (
        <div key={n} className="contents">
          <dt className="font-semibold text-warm-700 whitespace-nowrap">Hvarf {n}</dt>
          <dd>{EQUATIONS[n]}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The picture's own coordinates. The middle level stands where hvarf 1 leaves the vermi. */
const LEVEL = { top: 28, bottom: 146 };
const MIDDLE = LEVEL.top + (LEVEL.bottom - LEVEL.top) * (TABLE[1] / TABLE[3]);
const STEPS_X = 34;
const DIRECT_X = 258;

function Arrow({ x, from, to, colour }: { x: number; from: number; to: number; colour: string }) {
  return (
    <g stroke={colour} fill={colour}>
      <line x1={x} x2={x} y1={from + 3} y2={to - 9} strokeWidth="2.5" />
      <path d={`M${x - 5} ${to - 10} h10 l-5 8 z`} stroke="none" />
    </g>
  );
}

/**
 * Two routes between the same two states: down the left in two steps, down the
 * right in one. Vermi is a state function, so both arrive at the same level,
 * which is what the bench then measures.
 */
export function RouteDiagram({ values }: { values: RouteValues }) {
  const name = (n: 1 | 2 | 3, value: string | null) =>
    `ΔH${SUBSCRIPT[n]} ${value === null ? 'er ómælt' : `= ${value} kJ/mól`}`;
  const label = [
    'Tvær leiðir frá föstu NaOH og H⁺ að Na⁺ og vatni.',
    `Leið A er í tveimur skrefum: hvarf 1, ${name(1, values.first)}, og hvarf 2, ${name(2, values.second)}.`,
    `Leið B er í einu skrefi: hvarf 3, ${name(3, values.direct)}.`,
  ].join(' ');
  return (
    <figure className="mx-auto w-full max-w-[22rem]" data-route-diagram>
      <svg viewBox="0 0 280 172" className="w-full h-auto" role="img" aria-label={label}>
        <g stroke="#57534e" strokeWidth="2" strokeLinecap="round">
          <line x1="14" x2="266" y1={LEVEL.top} y2={LEVEL.top} />
          <line x1="14" x2="54" y1={MIDDLE} y2={MIDDLE} />
          <line x1="14" x2="266" y1={LEVEL.bottom} y2={LEVEL.bottom} />
        </g>
        <g fontSize="12" fill="#292524">
          <text x="140" y={LEVEL.top - 9} textAnchor="middle" fontWeight="600">
            NaOH(s) + H⁺(aq)
          </text>
          <text x="60" y={MIDDLE + 4}>
            Na⁺(aq) + OH⁻(aq) + H⁺(aq)
          </text>
          <text x="140" y={LEVEL.bottom + 17} textAnchor="middle" fontWeight="600">
            Na⁺(aq) + H₂O(l)
          </text>
        </g>
        <Arrow x={STEPS_X} from={LEVEL.top} to={MIDDLE} colour="#0f766e" />
        <Arrow x={STEPS_X} from={MIDDLE} to={LEVEL.bottom} colour="#0f766e" />
        <Arrow x={DIRECT_X} from={LEVEL.top} to={LEVEL.bottom} colour="#b45309" />
        <g fontSize="12" className="tabular-nums">
          <text x={STEPS_X + 9} y={LEVEL.top + 16} fill="#0f766e" fontWeight="700">
            Leið A
          </text>
          <text x={STEPS_X + 9} y={(LEVEL.top + MIDDLE) / 2 + 11} fill="#134e4a">
            ΔH₁ = {shown(values.first)}
          </text>
          <text x={STEPS_X + 9} y={(MIDDLE + LEVEL.bottom) / 2 + 9} fill="#134e4a">
            ΔH₂ = {shown(values.second)}
          </text>
          <text
            x={DIRECT_X - 9}
            y={LEVEL.top + 16}
            textAnchor="end"
            fill="#b45309"
            fontWeight="700"
          >
            Leið B
          </text>
          <text
            x={DIRECT_X - 9}
            y={(MIDDLE + LEVEL.bottom) / 2 + 9}
            textAnchor="end"
            fill="#78350f"
          >
            ΔH₃ = {shown(values.direct)}
          </text>
        </g>
      </svg>
      <figcaption className="text-center text-xs text-warm-600">ΔH í kJ/mól</figcaption>
    </figure>
  );
}

/**
 * What the second prediction shows: the two warmings of Leið A added, and the
 * warming of hvarf 3 beside it, to scale and without its number. The number
 * comes with the thermometer, in the item after.
 */
export function WarmingBars({ sum, direct }: { sum: number; direct: number }) {
  const share = Math.round((direct / sum) * 100);
  const total = `${formatDecimal(sum, 1)} °C`;
  return (
    <div
      role="img"
      aria-label={`Hitabreytingin í hvarfi 3 er minni en summa hinna tveggja, ${total}.`}
      className="mx-auto max-w-xs space-y-2 text-sm text-warm-800"
      data-warming-bars
    >
      <div>
        <div className="flex justify-between gap-2">
          <span>Hvarf 1 + hvarf 2</span>
          <span className="tabular-nums">{total}</span>
        </div>
        <div className="h-3 rounded bg-warm-200">
          <div className="h-3 w-full rounded bg-red-300" />
        </div>
      </div>
      <div>
        <div>Hvarf 3</div>
        <div className="h-3 rounded bg-warm-200">
          <div className="h-3 rounded bg-red-400" style={{ width: `${share}%` }} data-direct-bar />
        </div>
      </div>
    </div>
  );
}
