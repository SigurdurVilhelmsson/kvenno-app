import { HALF_STYLE, METAL_COLOR, matte, metal } from '@shared/components';

/** A dry cell cut in half: the zinc can, the paste with its ions and the rod of graphite. */
export function DryCellPicture() {
  return (
    <svg
      viewBox="0 0 400 200"
      className="block h-auto w-full"
      role="img"
      aria-label="Þurrker skorið í tvennt. Ytst er sinkdós sem er anóða og mínuspóll. Í miðjunni er stöng úr grafíti sem er katóða og plúspóll. Á milli þeirra er mauk með MnO₂ og jónum."
    >
      <g aria-hidden="true">
        <rect x={144} y={34} width={112} height={142} rx={9} fill={metal(METAL_COLOR.Zn)} />
        <rect x={156} y={40} width={88} height={126} rx={4} fill={matte('#6d6460')} />
        <rect x={189} y={22} width={22} height={128} rx={4} fill={matte('#2f2f33')} />
        <rect x={183} y={14} width={34} height={12} rx={4} fill={metal('#c9b27a')} />
        {[
          [170, 62],
          [229, 78],
          [171, 104],
          [228, 122],
          [176, 142],
          [224, 54],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={4} fill="#d8cfc8" />
        ))}
        <g stroke="#57534e" strokeWidth={1.5}>
          <path d="M220 20 H270" />
          <path d="M250 120 H270" />
          <path d="M170 104 H130" />
        </g>
        <g fontSize={15} fontWeight={700}>
          <text x={276} y={25} fill={HALF_STYLE.afoxun.line}>
            + katóða
          </text>
          <text x={276} y={43} fontWeight={400} fill="#1c1917">
            grafítstöng
          </text>
          <text x={276} y={125} fill={HALF_STYLE.oxun.line}>
            − anóða
          </text>
          <text x={276} y={143} fontWeight={400} fill="#1c1917">
            sinkdós
          </text>
          <text x={124} y={103} textAnchor="end" fill="#1c1917">
            mauk
          </text>
          <text x={124} y={121} textAnchor="end" fontWeight={400} fill="#1c1917">
            MnO₂ og jónir
          </text>
        </g>
      </g>
    </svg>
  );
}
