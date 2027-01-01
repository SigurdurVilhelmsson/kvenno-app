import { Ball, matte, metal } from '@shared/components';

const ROWS = [
  { name: 'alfa', y: 42, stop: 146, color: '#c2410c' },
  { name: 'beta', y: 88, stop: 236, color: '#1d4ed8' },
  { name: 'gamma', y: 134, stop: 380, color: '#6d28d9' },
];

/** How far each kind of radiation gets: paper, a sheet of metal and a block of lead. */
export function ReachPicture() {
  return (
    <svg
      viewBox="0 0 400 184"
      className="block h-auto w-full"
      role="img"
      aria-label="Alfageislar stöðvast í pappír. Betageislar fara í gegnum pappírinn en stöðvast í málmplötu. Gammageislar fara í gegnum hvort tveggja og þykkt blý tekur aðeins hluta þeirra í sig."
    >
      <g aria-hidden="true">
        <rect x={146} y={14} width={7} height={144} fill={matte('#efe9dc')} stroke="#a8a29e" />
        <rect x={236} y={14} width={16} height={144} rx={2} fill={metal('#ccd4da')} />
        <rect x={312} y={14} width={44} height={144} rx={3} fill={metal('#6b7280')} />
        {ROWS.map(({ name, y, stop, color }) => (
          <g key={name}>
            <text x={6} y={y + 5} fontSize={16} fontWeight={700} fill={color}>
              {name}
            </text>
            {name !== 'gamma' && <Ball x={74} y={y} r={name === 'alfa' ? 9 : 5} color={color} />}
            <path
              d={`M${name === 'gamma' ? 70 : 88} ${y} H${name === 'gamma' ? 312 : stop - 3}`}
              stroke={color}
              strokeWidth={3}
              strokeDasharray={name === 'gamma' ? '7 4' : undefined}
            />
            {name === 'gamma' && (
              <path
                d={`M312 ${y} H${stop} m-9 -6 l9 6 l-9 6`}
                fill="none"
                stroke={color}
                strokeWidth={1.5}
                strokeDasharray="7 4"
              />
            )}
          </g>
        ))}
        <g fontSize={14} textAnchor="middle" fill="#44403c">
          <text x={150} y={177}>
            pappír
          </text>
          <text x={244} y={177}>
            málmplata
          </text>
          <text x={334} y={177}>
            blý
          </text>
        </g>
      </g>
    </svg>
  );
}
