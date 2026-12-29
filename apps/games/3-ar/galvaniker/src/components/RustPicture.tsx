import { liquid, metal, matte } from '@shared/components';
import { HALF_STYLE, METAL_COLOR } from '@shared/components';

/** A drop on a plate of iron: iron goes out in the middle and oxygen is reduced at the edge. */
export function RustPicture() {
  return (
    <svg
      viewBox="0 0 400 190"
      className="block h-auto w-full"
      role="img"
      aria-label="Vatnsdropi á járnplötu. Undir miðjum dropanum er anóða, þar sem Fe²⁺ fer út í vatnið. Rafeindirnar fara um járnið að jaðri dropans, þar sem súrefni úr lofti tekur við þeim. Þar er katóða."
    >
      <g aria-hidden="true">
        <path d="M70 118 Q90 34 200 32 Q310 34 330 118 Z" fill={liquid('#cfe6f2')} />
        <path
          d="M104 78 Q132 48 176 42"
          fill="none"
          stroke="#ffffff"
          strokeWidth={5}
          strokeLinecap="round"
          opacity={0.8}
        />
        <rect x={16} y={116} width={368} height={44} rx={4} fill={metal(METAL_COLOR.Fe)} />
        <ellipse cx={200} cy={117} rx={34} ry={13} fill={matte('#7a6a5f')} />
        <path
          d="M200 104 V72 m-6 9 l6 -9 l6 9"
          fill="none"
          stroke={HALF_STYLE.oxun.line}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text x={200} y={64} fontSize={17} fontWeight={700} textAnchor="middle" fill="#1c1917">
          Fe²⁺
        </text>
        {[1, -1].map((way) => (
          <g key={way}>
            <path
              d={`M${200 + way * 44} 138 H${200 + way * 112} m${-way * 8} -6 l${way * 8} 6 l${-way * 8} 6`}
              fill="none"
              stroke="#ffffff"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <text
              x={200 + way * 78}
              y={156}
              fontSize={15}
              fontWeight={700}
              textAnchor="middle"
              fill="#ffffff"
              stroke="#3f3a36"
              strokeWidth={3}
              paintOrder="stroke"
            >
              e⁻
            </text>
            <path
              d={`M${200 + way * 160} 62 L${200 + way * 122} 98 m${way * 2} -11 l${-way * 2} 11 l${way * 11} -2`}
              fill="none"
              stroke={HALF_STYLE.afoxun.line}
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <text
              x={200 + way * 164}
              y={52}
              fontSize={17}
              fontWeight={700}
              textAnchor="middle"
              fill="#1c1917"
            >
              O₂
            </text>
          </g>
        ))}
        <g fontSize={15} fontWeight={700} textAnchor="middle">
          <text x={200} y={181} fill={HALF_STYLE.oxun.line}>
            anóða
          </text>
          <text x={72} y={181} fill={HALF_STYLE.afoxun.line}>
            katóða
          </text>
          <text x={328} y={181} fill={HALF_STYLE.afoxun.line}>
            katóða
          </text>
        </g>
      </g>
    </svg>
  );
}
