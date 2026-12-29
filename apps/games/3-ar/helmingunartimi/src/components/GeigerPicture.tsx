import { Ball, lighter, matte, metal, Shadow, Stick } from '@shared/components';

const ELECTRON = '#2563eb';
const ION = '#dc2626';

/** A Geiger counter cut open: one ray knocks an electron off a gas atom, and that is one count. */
export function GeigerPicture() {
  return (
    <svg
      viewBox="0 0 400 214"
      className="mx-auto block h-auto w-full max-w-md"
      role="img"
      aria-label="Geiger-nemi opnaður. Geisli frá sýni fer inn um þunnan glugga í rör með gasi og slær rafeind af gasatómi. Rafeindin fer að vírnum í miðjunni, sem er plús, og jónin að veggnum, sem er mínus. Teljari er tengdur við vírinn."
    >
      <g aria-hidden="true" fontSize={14} fill="#1c1917">
        <Shadow x={186} y={150} width={200} />
        {/* The tube: a metal wall over and under the gas, and a thin window on the left. */}
        <rect x={92} y={48} width={186} height={96} rx={6} fill={lighter('#bfe3ea', 0.45)} />
        <rect x={92} y={40} width={186} height={12} rx={4} fill={metal('#9aa3ab', 'across')} />
        <rect x={92} y={140} width={186} height={12} rx={4} fill={metal('#9aa3ab', 'across')} />
        <rect x={90} y={50} width={4} height={92} fill="#7d95a3" />
        <rect x={270} y={46} width={14} height={100} rx={4} fill={matte('#6b7280')} />
        <Stick x1={112} y1={96} x2={312} y2={96} color="#b45309" width={5} />

        {/* The sample and its ray. */}
        <Shadow x={30} y={125} width={44} />
        <Ball x={30} y={108} r={15} color="#d9822b" />
        <path
          d="M50 104 L158 74"
          fill="none"
          stroke="#0f766e"
          strokeWidth={3}
          strokeLinecap="round"
          strokeDasharray="8 6"
        />
        <path
          d="M149 69 L160 73.5 L152 82"
          fill="none"
          stroke="#0f766e"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* The pair: the electron to the wire, the ion to the wall. */}
        <Ball x={180} y={72} r={10} color={ION} />
        <Ball x={204} y={76} r={6} color={ELECTRON} />
        <g fill="none" stroke="#44403c" strokeWidth={2} strokeLinecap="round">
          <path d="M180 60 V55" />
          <path d="M207 84 L210 90 M205 88 L210.5 90.5 L212 85" />
        </g>

        {/* The counter. */}
        <path d="M312 96 H336" fill="none" stroke="#44403c" strokeWidth={3} />
        <rect x={322} y={62} width={70} height={70} rx={8} fill={matte('#475569')} />
        <rect x={331} y={76} width={52} height={24} rx={3} fill="#ecfccb" />
        <text x={357} y={94} fontSize={16} fontWeight={700} textAnchor="middle">
          340
        </text>
        <text x={357} y={121} fontSize={12} textAnchor="middle" fill="#ffffff">
          Teljari
        </text>

        <text x={30} y={82} textAnchor="middle">
          Sýni
        </text>
        <text x={62} y={174} textAnchor="middle">
          Gluggi
        </text>
        <path d="M70 160 L90 134" fill="none" stroke="#78716c" />
        <text x={228} y={126} textAnchor="middle">
          Gas
        </text>
        <text x={130} y={116} fontWeight={700}>
          Vír (+)
        </text>
        <text x={186} y={174} textAnchor="middle" fontWeight={700}>
          Veggur (−)
        </text>
        <text x={173} y={32} textAnchor="end" fill="#b91c1c" fontWeight={700}>
          Jón
        </text>
        <path d="M170 36 L177 60" fill="none" stroke="#b91c1c" />
        <text x={210} y={32} fill="#1d4ed8" fontWeight={700}>
          Rafeind
        </text>
        <path d="M222 36 L208 69" fill="none" stroke="#1d4ed8" />
      </g>
    </svg>
  );
}
