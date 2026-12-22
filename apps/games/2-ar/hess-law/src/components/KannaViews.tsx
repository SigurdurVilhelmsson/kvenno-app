import { CUPS, LEDGER_ROWS } from '../data/kanna';

type Flow = 'in' | 'out';

/** An arrow along y, from x1 to x2, with its letter over it. */
function FlowArrow({
  from,
  to,
  y,
  letter,
  colour,
}: {
  from: number;
  to: number;
  y: number;
  letter: string;
  colour: string;
}) {
  const tip = to > from ? -1 : 1;
  return (
    <g data-flow={letter}>
      <line x1={from} y1={y} x2={to + tip * 6} y2={y} stroke={colour} strokeWidth="3" />
      <polygon
        points={`${to},${y} ${to + tip * 10},${y - 6} ${to + tip * 10},${y + 6}`}
        fill={colour}
      />
      <text
        x={(from + to) / 2}
        y={y - 9}
        textAnchor="middle"
        fontSize="14"
        fontStyle="italic"
        fontWeight="700"
        fill={colour}
      >
        {letter}
      </text>
    </g>
  );
}

/**
 * The book's picture of a system in its surroundings (kafli 5, „Vermi“): the system in the
 * middle, everything else around it, and an arrow for the heat or the work that crosses
 * between them.
 */
export function SystemView({
  system,
  surroundings,
  heat,
  work,
  note,
}: {
  /** What the system is here: „efnin í handhitaranum“. */
  system: string;
  /** What stands for the surroundings here: „höndin og loftið“. */
  surroundings: string;
  heat?: Flow;
  work?: Flow;
  /** One line under the picture: the sign and what the process is called. */
  note: string;
}) {
  const said = [
    `Kerfi: ${system}.`,
    `Umhverfi: ${surroundings}.`,
    heat === 'out' && 'Varmi, q, fer úr kerfinu í umhverfið.',
    heat === 'in' && 'Varmi, q, fer úr umhverfinu í kerfið.',
    work === 'in' && 'Vinna, w, er unnin á kerfinu.',
    work === 'out' && 'Kerfið vinnur vinnu, w, á umhverfinu.',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <figure className="mx-auto w-full max-w-xs" data-system-view>
      <svg viewBox="0 0 300 140" className="w-full h-auto" role="img" aria-label={said}>
        <rect
          x="3"
          y="3"
          width="294"
          height="134"
          rx="12"
          fill="#fffbeb"
          stroke="#d6d3d1"
          strokeWidth="2"
        />
        <text x="14" y="22" fontSize="12" fontWeight="700" fill="#57534e">
          Umhverfi
        </text>
        <text x="14" y="37" fontSize="11" fill="#57534e">
          {surroundings}
        </text>
        <ellipse cx="150" cy="86" rx="80" ry="38" fill="#dcfce7" stroke="#16a34a" strokeWidth="2" />
        <text x="150" y="82" textAnchor="middle" fontSize="12" fontWeight="700" fill="#14532d">
          Kerfi
        </text>
        <text x="150" y="98" textAnchor="middle" fontSize="11" fill="#14532d">
          {system}
        </text>
        {heat && (
          <FlowArrow
            from={heat === 'out' ? 234 : 290}
            to={heat === 'out' ? 290 : 234}
            y={86}
            letter="q"
            colour="#dc2626"
          />
        )}
        {work && (
          <FlowArrow
            from={work === 'in' ? 10 : 66}
            to={work === 'in' ? 66 : 10}
            y={86}
            letter="w"
            colour="#2563eb"
          />
        )}
      </svg>
      <figcaption className="mt-1 text-center text-sm font-semibold text-warm-800" data-note>
        {note}
      </figcaption>
    </figure>
  );
}

const CUP = { width: 60, top: 26, bottom: 90 };
/** Millimetres of drawing per gram of water: the larger cup's water fills most of it. */
const LEVEL_PER_GRAM = 0.27;

/**
 * Two insulated cups, one with twice the water of the other, with what each thermometer
 * reads. `when` says which reading is shown, and the caption names it.
 */
export function CupsView({ when }: { when: 'before' | 'after' }) {
  const caption = when === 'before' ? 'Fyrir hvarfið' : 'Eftir hvarfið';
  const said = `${caption}: ${CUPS.map((cup) => `${cup.grams} g af vatni við ${cup[when]}`).join(' og ')}.`;
  return (
    <figure className="mx-auto w-full max-w-[15rem] phone:max-w-[12rem]" data-cups={when}>
      <figcaption className="text-center text-xs font-semibold text-warm-600">{caption}</figcaption>
      <svg viewBox="0 0 240 108" className="w-full h-auto" role="img" aria-label={said}>
        {CUPS.map((cup, i) => {
          const x = 40 + i * 100;
          const level = cup.grams * LEVEL_PER_GRAM;
          return (
            <g key={cup.grams}>
              <text
                x={x + CUP.width / 2}
                y="16"
                textAnchor="middle"
                fontSize="13"
                fontWeight="700"
                fill="#1c1917"
                data-cup-reading
              >
                {cup[when]}
              </text>
              <rect
                x={x + 2}
                y={CUP.bottom - level}
                width={CUP.width - 4}
                height={level}
                fill={when === 'before' ? '#bae6fd' : '#fecaca'}
              />
              <path
                d={`M${x} ${CUP.top} V${CUP.bottom} H${x + CUP.width} V${CUP.top}`}
                fill="none"
                stroke="#64748b"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <text x={x + CUP.width / 2} y="104" textAnchor="middle" fontSize="11" fill="#57534e">
                {cup.grams} g vatn
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

/** Who took up heat and who gave it off, with the sum under them. */
export function LedgerView() {
  return (
    <table className="mx-auto text-sm tabular-nums" data-ledger>
      <caption className="mb-1 text-xs font-semibold text-warm-600">Varmi, q</caption>
      <tbody>
        {LEDGER_ROWS.map((row, i) => (
          <tr
            key={row.who}
            className={
              i === LEDGER_ROWS.length - 1
                ? 'border-t-2 border-warm-400 font-semibold'
                : 'border-b border-warm-200'
            }
          >
            <th scope="row" className="px-3 py-1 text-left font-normal text-warm-700">
              {row.who}
            </th>
            <td className="px-3 py-1 text-right text-warm-900">{row.heat}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
