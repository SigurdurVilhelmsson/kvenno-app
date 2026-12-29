import { Shadow, metal } from '@shared/components';

/**
 * Three beams of radiation between two charged plates: one bends a lot towards plus, one goes
 * straight, and one bends a little towards minus. They leave the block unnamed, as A, B and C.
 */
const BEAM = '#0f766e';

export function RafsvidPicture() {
  return (
    <svg
      viewBox="0 0 400 206"
      className="mx-auto block h-auto w-full max-w-sm"
      role="img"
      aria-label="Geislar koma úr gati á blýkubbi og fara milli tveggja hlaðinna platna. Sú efri er jákvæð og sú neðri neikvæð. Geisli A sveigir mikið í átt að plús, geisli B fer beint áfram og geisli C sveigir lítið í átt að mínus."
    >
      <g aria-hidden="true" fontWeight={700}>
        <Shadow x={50} y={152} width={92} />
        <rect x={8} y={58} width={84} height={92} rx={4} fill={metal('#6b7280')} />
        <rect x={48} y={99} width={44} height={10} fill="#292524" />
        <text x={50} y={140} fontSize={15} textAnchor="middle" fill="#ffffff">
          Blý
        </text>
        <rect x={132} y={12} width={170} height={12} rx={3} fill={metal('#b8b2aa', 'across')} />
        <rect x={132} y={184} width={170} height={12} rx={3} fill={metal('#b8b2aa', 'across')} />
        <text x={117} y={26} fontSize={24} textAnchor="middle" fill="#1c1917">
          +
        </text>
        <text x={117} y={198} fontSize={24} textAnchor="middle" fill="#1c1917">
          −
        </text>
        <g fill="none" stroke={BEAM} strokeWidth={3} strokeLinecap="round">
          <path d="M92 104 H140 Q210 104 250 34" />
          <path d="M92 104 H356" />
          <path d="M92 104 H140 Q250 104 350 134" />
        </g>
        {[
          ['A', 268, 44],
          ['B', 374, 110],
          ['C', 368, 145],
        ].map(([letter, x, y]) => (
          <text key={letter} x={x} y={y} fontSize={18} textAnchor="middle" fill="#134e4a">
            {letter}
          </text>
        ))}
      </g>
    </svg>
  );
}
