import { lewisLabel, lewisOf } from '../data/lewis';

/** A formula is written, not drawn (docs/drawing-style.md): ink on paper, no shading. */
const INK = '#2e2823';
const LINE = '#5c534a';
const BOND = 48;
/** How far a letter keeps the lines and dots around it away. */
const LETTER = 13;
const DOTS = 17;

const direction = (degrees: number) => {
  const t = (degrees * Math.PI) / 180;
  return { x: Math.cos(t), y: -Math.sin(t) };
};
const n = (value: number) => Math.round(value * 100) / 100;

/** The two dots of a lone pair, on the side of the letter the direction names. */
function Pair({ x, y, at }: { x: number; y: number; at: number }) {
  const dir = direction(at);
  return (
    <g data-lone-pair>
      {[-3.5, 3.5].map((aside) => (
        <circle
          key={aside}
          cx={n(x + dir.x * DOTS - dir.y * aside)}
          cy={n(y + dir.y * DOTS + dir.x * aside)}
          r={2}
          fill={INK}
        />
      ))}
    </g>
  );
}

const Letter = ({ x, y, children }: { x: number; y: number; children: string }) => (
  <text
    x={n(x)}
    y={n(y)}
    textAnchor="middle"
    dominantBaseline="central"
    fontSize={18}
    fontWeight={700}
    fill={INK}
  >
    {children}
  </text>
);

/** The sides of an outer atom its own lone pairs stand on: every one but its bond's. */
function freeSides(at: number, lonePairs: number): number[] {
  if (lonePairs === 3) return [at, at + 90, at - 90];
  if (lonePairs === 2) return [at + 60, at - 60];
  return [];
}

/**
 * A molecule's Lewis formula as it is written on paper, with every lone pair. It shows what
 * there is to count and nothing of the shape, and a line under it says so.
 */
export function LewisFormula({ formula }: { formula: string }) {
  const { central, bonds, lonePairs } = lewisOf(formula);
  const outer = bonds.map((bond) => {
    const dir = direction(bond.at);
    return { ...bond, dir, x: dir.x * BOND, y: dir.y * BOND };
  });
  const edge = (atom: { lonePairs: number }) => (atom.lonePairs > 0 ? DOTS + 5 : LETTER);
  const own = lonePairs.map((at) => direction(at)).map((dir) => ({ x: dir.x * 20, y: dir.y * 20 }));
  const xs = [
    ...outer.flatMap((atom) => [atom.x - edge(atom), atom.x + edge(atom)]),
    ...own.map((p) => p.x),
  ];
  const ys = [
    -LETTER,
    LETTER,
    ...outer.flatMap((atom) => [atom.y - edge(atom), atom.y + edge(atom)]),
    ...own.map((p) => p.y),
  ];
  const [left, top] = [Math.min(...xs) - 4, Math.min(...ys) - 4];
  const [width, height] = [Math.max(...xs) + 4 - left, Math.max(...ys) + 4 - top];

  return (
    <figure data-lewis={formula}>
      <svg
        viewBox={`${n(left)} ${n(top)} ${n(width)} ${n(height)}`}
        width={n(width * 1.15)}
        height={n(height * 1.15)}
        role="img"
        aria-label={lewisLabel(formula)}
        className="mx-auto block h-auto max-w-full"
      >
        {outer.map(({ dir, order = 1 }, i) =>
          (order === 2 ? [-3.5, 3.5] : [0]).map((aside) => (
            <line
              key={`${i} ${aside}`}
              x1={n(dir.x * LETTER - dir.y * aside)}
              y1={n(dir.y * LETTER + dir.x * aside)}
              x2={n(dir.x * (BOND - LETTER) - dir.y * aside)}
              y2={n(dir.y * (BOND - LETTER) + dir.x * aside)}
              stroke={LINE}
              strokeWidth={2.5}
              strokeLinecap="round"
              data-line
            />
          ))
        )}
        <Letter x={0} y={0}>
          {central}
        </Letter>
        {lonePairs.map((at) => (
          <Pair key={at} x={0} y={0} at={at} />
        ))}
        {outer.map((atom, i) => (
          <g key={i} data-outer={atom.symbol}>
            <Letter x={atom.x} y={atom.y}>
              {atom.symbol}
            </Letter>
            {freeSides(atom.at, atom.lonePairs).map((at) => (
              <Pair key={at} x={atom.x} y={atom.y} at={at} />
            ))}
          </g>
        ))}
      </svg>
      <figcaption className="mt-1 text-center text-xs text-warm-600">
        Lewis-formúla. Hún sýnir tengi og stök pör, en ekki lögunina.
      </figcaption>
    </figure>
  );
}
