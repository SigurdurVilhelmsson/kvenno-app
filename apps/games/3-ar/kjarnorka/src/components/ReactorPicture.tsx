import { liquid, matte, metal, ball } from '@shared/components';

import type { ReactorLetter } from '../data/ofn';
import { FUEL, INK, ROD } from './colors';

const W = 400;
const H = 208;

/** The four parts the task asks about: where the line from the name ends, and the name's height. */
const PARTS: readonly { letter: ReactorLetter; name: string; y: number; to: [number, number] }[] = [
  { letter: 'A', name: 'Innilokunarkerfi', y: 34, to: [136, 60] },
  { letter: 'B', name: 'Hemilstangir', y: 74, to: [166, 78] },
  { letter: 'C', name: 'Eldsneyti', y: 124, to: [159, 142] },
  { letter: 'D', name: 'Vatn', y: 176, to: [176, 177] },
];

/**
 * A nuclear power station cut open: the core in its water, the closed loop that carries the heat
 * out of it, and the steam that turns the turbine. The parts have their names, or a letter each.
 */
export function ReactorPicture({ letters = false }: { letters?: boolean }) {
  const label = letters
    ? 'Kjarnaofn með fjórum merktum hlutum. A bendir á þykka veggi og hvolfþak utan um allt, B á stangir sem ganga niður í ofninn að ofan, C á stangir sem standa kyrrar niðri í ofninum og D á vatnið umhverfis þær.'
    : 'Kjarnaofn. Eldsneytið stendur í vatni og hemilstangirnar ganga niður á milli. Heita vatnið sýður annað vatn, gufan snýr hverfli og hann knýr rafal. Innilokunarkerfið er utan um ofninn.';
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={label}>
      <g aria-hidden="true">
        <path
          d="M124 200 V92 A83 80 0 0 1 290 92 V200 Z"
          fill="#f5f5f4"
          stroke="#8b8f94"
          strokeWidth={9}
          strokeLinejoin="round"
        />
        {/* The vessel, its water, the fuel that stands still and the rods that move. */}
        <rect x={144} y={90} width={72} height={102} rx={14} fill={metal('#94a3ad')} />
        <rect x={150} y={97} width={60} height={89} rx={9} fill={liquid('#7cc4e8')} />
        {[155, 173, 191].map((x) => (
          <rect key={x} x={x} y={122} width={8} height={48} rx={2} fill={metal(FUEL)} />
        ))}
        {[165.5, 183.5].map((x) => (
          <rect key={x} x={x} y={50} width={6} height={94} rx={2} fill={metal(ROD)} />
        ))}
        {/* The closed loop and the boiler. */}
        <rect x={234} y={92} width={36} height={98} rx={12} fill={metal('#a8b0b6')} />
        <rect x={239} y={138} width={26} height={46} rx={7} fill={liquid('#7cc4e8')} />
        <path
          d="M212 154 H252 V166 H212"
          fill="none"
          stroke="#c2410c"
          strokeWidth={5}
          strokeLinejoin="round"
        />
        {/* Steam out to the turbine, and the generator on the same axle. */}
        <path d="M252 94 V76 H318 V104" fill="none" stroke="#b9c4cc" strokeWidth={7} />
        <path d="M304 104 L336 92 V148 L304 136 Z" fill={metal('#7f8b93', 'across')} />
        <path d="M336 120 H350" stroke="#5f6d75" strokeWidth={5} />
        <rect x={350} y={102} width={42} height={36} rx={5} fill={matte('#4f7f5b')} />
        <circle cx={371} cy={120} r={9} fill={ball('#e7c65a')} />
        <path d="M314 141 V190 H262" fill="none" stroke="#2f7fb5" strokeWidth={5} />
        <path d="M112 201 H398" stroke="#a8a29e" strokeWidth={3} />
      </g>
      <g aria-hidden="true" fontSize={13} fontWeight={600} fill={INK}>
        {PARTS.map(({ letter, name, y, to }) => (
          <g key={letter}>
            <path
              d={`M${letters ? 84 : letter === 'A' ? 96 : 102} ${letter === 'A' && !letters ? 18 : y} L${to[0]} ${to[1]}`}
              stroke={INK}
              strokeWidth={1.4}
              fill="none"
            />
            <circle cx={to[0]} cy={to[1]} r={2.6} />
            {letters ? (
              <>
                <circle cx={72} cy={y} r={13} fill="#fff" stroke={INK} strokeWidth={1.6} />
                <text x={72} y={y + 5} textAnchor="middle" fontSize={15} fontWeight={800}>
                  {letter}
                </text>
              </>
            ) : (
              // The longest name has its room above the vault.
              <text
                x={letter === 'A' ? 2 : 98}
                y={letter === 'A' ? 13 : y + 4}
                textAnchor={letter === 'A' ? 'start' : 'end'}
              >
                {name}
              </text>
            )}
          </g>
        ))}
        {!letters && (
          <>
            <text x={285} y={14} textAnchor="middle">
              Gufa
            </text>
            <path d="M285 19 V70" stroke={INK} strokeWidth={1.4} />
            <text x={322} y={166}>
              Hverfill
            </text>
            <text x={371} y={95} textAnchor="middle">
              Rafall
            </text>
          </>
        )}
      </g>
    </svg>
  );
}
