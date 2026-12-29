import { flatAngle } from '../data/kanna';

const SIZE = 150;
const MIDDLE = SIZE / 2;
const REACH = 52;

/** The flat ring an OH would close: its atoms at the corners, the angle between its bonds inside. */
export function RingOfSize({ atoms }: { atoms: number }) {
  const at = Array.from({ length: atoms }, (_, index) => {
    // The oxygen stands at the top, with carbon 1 to the right of it.
    const angle = (-90 + (index * 360) / atoms) * (Math.PI / 180);
    return { x: MIDDLE + REACH * Math.cos(angle), y: MIDDLE + 4 + REACH * Math.sin(angle) };
  });
  const angle = Math.round(flatAngle(atoms));
  return (
    <svg
      role="img"
      aria-label={`${atoms} atóma hringur, súrefni og ${atoms - 1} kolefni. Hornin eru ${angle}°.`}
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      width={SIZE}
      height={SIZE}
      className="mx-auto block max-w-full"
      data-closed={atoms}
    >
      <polygon
        points={at.map(({ x, y }) => `${x},${y}`).join(' ')}
        className="fill-warm-100 stroke-warm-700"
        strokeWidth={2.5}
      />
      {at.map(({ x, y }, index) => (
        <g key={index}>
          <circle cx={x} cy={y} r={11} className="fill-white" />
          <text
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={14}
            fontWeight={700}
            className="fill-warm-900"
          >
            {index === 0 ? 'O' : `C${index}`}
          </text>
        </g>
      ))}
      <text
        x={MIDDLE}
        y={MIDDLE + 4 + (atoms === 3 ? 4 : 0)}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={atoms === 3 ? 14 : 18}
        fontWeight={700}
        className="fill-kvenno-orange-700"
      >
        {angle}°
      </text>
    </svg>
  );
}
