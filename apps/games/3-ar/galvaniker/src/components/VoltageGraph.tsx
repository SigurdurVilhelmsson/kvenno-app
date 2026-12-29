import { voltageAfter } from '../data/stodvast';

const W = 400;
const H = 210;
const X0 = 46;
const X1 = W - 16;
const Y0 = H - 40;
const Y1 = 12;
const MAX = 1.2;

const x = (gone: number) => X0 + (X1 - X0) * gone;
const y = (volt: number) => Y0 - ((Y0 - Y1) * volt) / MAX;
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Even steps, and then ever closer to all of it, where the voltage falls. */
const STEPS = [
  ...Array.from({ length: 20 }, (_, i) => i / 20),
  0.97,
  0.99,
  0.999,
  1 - 1e-6,
  1 - 1e-12,
];

interface VoltageGraphProps {
  /** Only the reading at the start is drawn. */
  asked: boolean;
}

/** The voltage of a sink-kopar cell from the start until all the Cu²⁺ is gone. */
export function VoltageGraph({ asked }: VoltageGraphProps) {
  const curve = STEPS.map((gone) => `${r1(x(gone))},${r1(y(voltageAfter(gone)))}`);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="block h-auto w-full"
      role="img"
      aria-label={
        asked
          ? 'Línurit af spennu eftir því hve mikið af Cu²⁺ er farið. Aðeins upphafið er sýnt, 1,10 V.'
          : 'Línurit af spennu eftir því hve mikið af Cu²⁺ er farið. Hún er 1,10 V í upphafi og 1,09 V þegar helmingurinn er farinn, og fellur í núll alveg í lokin.'
      }
    >
      <g aria-hidden="true">
        {[0, 0.5, 1].map((volt) => (
          <g key={volt}>
            <line x1={X0} x2={X1} y1={y(volt)} y2={y(volt)} stroke="#e7e5e4" />
            <text x={X0 - 6} y={y(volt) + 4} fontSize={13} textAnchor="end" fill="#57534e">
              {volt === 0.5 ? '0,5' : volt}
            </text>
          </g>
        ))}
        {[0, 0.5, 1].map((gone) => (
          <text
            key={gone}
            x={x(gone)}
            y={Y0 + 17}
            fontSize={13}
            textAnchor={gone === 1 ? 'end' : 'middle'}
            fill="#57534e"
          >
            {gone * 100} %
          </text>
        ))}
        <line x1={X0} x2={X1} y1={Y0} y2={Y0} stroke="#78716c" />
        <line x1={X0} x2={X0} y1={Y0} y2={Y1} stroke="#78716c" />
        <text x={(X0 + X1) / 2} y={H - 5} fontSize={13} textAnchor="middle" fill="#44403c">
          Cu²⁺ sem er farið
        </text>
        <text
          x={12}
          y={(Y0 + Y1) / 2}
          fontSize={13}
          textAnchor="middle"
          fill="#44403c"
          transform={`rotate(-90 12 ${(Y0 + Y1) / 2})`}
        >
          Spenna (V)
        </text>
        {asked ? (
          <>
            <line
              x1={x(0.5)}
              x2={x(0.5)}
              y1={Y1}
              y2={Y0}
              stroke="#c2410c"
              strokeWidth={2}
              strokeDasharray="5 4"
            />
            <text x={x(0.5) + 8} y={y(0.55)} fontSize={20} fontWeight={800} fill="#c2410c">
              ?
            </text>
          </>
        ) : (
          <>
            <polyline
              points={[...curve, `${x(1)},${Y0}`].join(' ')}
              fill="none"
              stroke="#0e7490"
              strokeWidth={3}
              strokeLinejoin="round"
            />
            <circle cx={x(0.5)} cy={y(voltageAfter(0.5))} r={5} fill="#c2410c" />
            <text
              x={x(0.5)}
              y={y(voltageAfter(0.5)) + 22}
              fontSize={14}
              fontWeight={700}
              textAnchor="middle"
              fill="#c2410c"
            >
              1,09 V
            </text>
          </>
        )}
        <circle cx={x(0)} cy={y(voltageAfter(0))} r={5} fill="#0e7490" />
        <text
          x={x(0) + 9}
          y={y(voltageAfter(0)) + 22}
          fontSize={14}
          fontWeight={700}
          fill="#0e7490"
        >
          1,10 V
        </text>
      </g>
    </svg>
  );
}
