/** The pictures of Tegundir tengja and Grindarorka (docs/drawing-style.md). */
import { Ball, CardPicture } from '@shared/components';
import { lighter } from '@shared/components/Shaded';

const CATION = '#7c3aed';
const ANION = '#16a34a';
const PALE = '#e2e8f0';
const ELECTRON = '#1d4ed8';

interface RowProps {
  y: number;
  /** Where the shared pair stands, 0 halfway and 1 at the atom to the right. */
  pull: number;
  left: string;
  right: string;
  colors: readonly [string, string];
  signs?: readonly [string, string];
}

/** Two atoms and the pair between them, drawn towards the one that pulls harder. */
function Pair({ y, pull, left, right, colors, signs }: RowProps) {
  const apart = pull === 1 ? 46 : 32;
  const [x1, x2] = [150 - apart, 150 + apart];
  const pair = 150 + (pull === 1 ? 14 : pull * 26);
  return (
    <g>
      <Ball x={x1} y={y} r={pull === 1 ? 20 : 28} color={colors[0]} text={left} textSize={18} />
      <Ball x={x2} y={y} r={pull === 1 ? 30 : 28} color={colors[1]} text={right} textSize={18} />
      {[-7, 7].map((dy) => (
        <Ball key={dy} x={pair} y={y + dy} r={5} color={ELECTRON} />
      ))}
      {signs?.map((sign, i) => (
        <text
          key={sign}
          x={i === 0 ? x1 - 34 : x2 + 36}
          y={y - 16}
          textAnchor={i === 0 ? 'end' : 'start'}
          fontSize={18}
          fontWeight={700}
          fill="#44403c"
        >
          {sign}
        </text>
      ))}
    </g>
  );
}

const TINT = [lighter(CATION, 0.55), lighter(ANION, 0.5)] as const;

/** The three kinds under each other: a pair shared alike, one drawn to one side, one moved over. */
export function ThreeKinds() {
  return (
    <CardPicture
      width={300}
      height={258}
      label="Þrjár tegundir tengja. Í Cl₂ er rafeindaparið mitt á milli atómanna. Í HCl er það nær Cl, sem hefur þá δ− en H δ+. Í NaCl hefur rafeindin færst yfir á Cl og myndast hafa jónirnar Na⁺ og Cl⁻."
      notes={[
        { x: 150, y: 10, text: 'Óskautað samgilt tengi' },
        { x: 150, y: 96, text: 'Skautað samgilt tengi' },
        { x: 150, y: 182, text: 'Jónatengi' },
      ]}
      keys={[{ color: ELECTRON, name: 'rafeind' }]}
    >
      <Pair y={50} pull={0} left="Cl" right="Cl" colors={[TINT[1], TINT[1]]} />
      <Pair y={136} pull={0.5} left="H" right="Cl" colors={[PALE, TINT[1]]} signs={['δ+', 'δ−']} />
      <Pair y={224} pull={1} left="Na" right="Cl" colors={TINT} signs={['+', '−']} />
    </CardPicture>
  );
}

const STEP = 27;
const SOLID = Array.from({ length: 16 }, (_, i) => ({ row: Math.floor(i / 4), column: i % 4 }));

/** A solid of ions on the left; on the right the same ions, far apart. */
export function LatticeApart() {
  return (
    <CardPicture
      width={320}
      height={150}
      label="Vinstra megin er jónagrind þar sem jákvæðar og neikvæðar jónir skiptast á. Orka er sett í hana og hægra megin eru sömu jónir langt hver frá annarri, á gasformi."
      columns={[
        { at: 62, name: 'fast efni' },
        { at: 239, name: 'jónir á gasformi' },
      ]}
      notes={[{ x: 143, y: 56, text: 'orka' }]}
      keys={[
        { color: CATION, name: 'jákvæð jón' },
        { color: ANION, name: 'neikvæð jón' },
      ]}
    >
      {SOLID.map(({ row, column }) => {
        const positive = (row + column) % 2 === 0;
        return (
          <g key={`${row}-${column}`}>
            <Ball
              x={22 + column * STEP}
              y={34 + row * STEP}
              r={positive ? 10 : 15}
              color={positive ? CATION : ANION}
            />
            <Ball
              x={178 + column * 38 + (row % 2) * 8}
              y={18 + row * 38}
              r={positive ? 10 : 15}
              color={positive ? CATION : ANION}
            />
          </g>
        );
      })}
      <path
        d="M124 75 h26 M143 67 l9 8 l-9 8"
        fill="none"
        stroke="#57534e"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </CardPicture>
  );
}
