const TILE = 20;
const BOND = '#f36b22';
const hexagon = (x: number, y: number) =>
  Array.from({ length: 6 }, (_, corner) => {
    const angle = (corner * Math.PI) / 3;
    return `${(x + TILE * Math.cos(angle)).toFixed(1)},${(y + TILE * Math.sin(angle)).toFixed(1)}`;
  }).join(' ');

const ROW = [0, 1, 2, 3].map((index) => ({ x: 34 + index * 72, y: 112 }));
const BRANCH = [
  { x: 106, y: 34 },
  { x: 34, y: 34 },
];

/** Where a branch starts, close up: a chain of four rings and one that hangs on the second. */
export function BranchPicture() {
  const [first, ...rest] = BRANCH;
  return (
    <svg
      role="img"
      aria-label="Fjórir hringir í keðju. Á þeim þriðja frá hægri byrjar grein, og tengið þar er appelsínugult."
      viewBox="0 0 284 140"
      style={{ width: '100%', maxWidth: 320 }}
      className="mx-auto block"
      data-branch
    >
      <g stroke="#57534e" strokeWidth={3}>
        <line x1={ROW[0].x} y1={ROW[0].y} x2={ROW[3].x} y2={ROW[3].y} />
        <line x1={first.x} y1={first.y} x2={rest[0].x} y2={rest[0].y} />
      </g>
      <line x1={first.x} y1={first.y} x2={ROW[1].x} y2={ROW[1].y} stroke={BOND} strokeWidth={5} />
      {[...ROW, ...BRANCH].map(({ x, y }) => (
        <g key={`${x}-${y}`}>
          <polygon points={hexagon(x, y)} fill="#f3cf97" stroke="#8a6a35" strokeWidth={1.2} />
          <text
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={11}
            fontWeight={700}
            className="fill-warm-900"
          >
            glú
          </text>
        </g>
      ))}
    </svg>
  );
}
