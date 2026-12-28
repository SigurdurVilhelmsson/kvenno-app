import { HALF_STYLE, METAL_COLOR, liquid, matte, metal } from '@shared/components';

import { CRYOLITE } from './colors';

/** Three anodes of carbon over a bath of krýólít, with the melted aluminium at the bottom. */
export function AlverPicture() {
  return (
    <svg
      viewBox="0 0 400 214"
      className="mx-auto block h-auto w-full max-w-sm"
      role="img"
      aria-label="Þversnið af keri í álveri. Efst eru anóður úr kolefni sem standa niður í bráðið krýólít með súráli. Koldíoxíð stígur upp með þeim. Neðst er bráðið ál og undir því katóða úr kolefni."
    >
      <g aria-hidden="true" fontWeight={700} textAnchor="middle" fill="#1c1917">
        <path d="M44 20 H356" stroke="#78716c" strokeWidth={7} strokeLinecap="round" />
        <path
          d="M30 78 H48 V176 H352 V78 H370 V204 Q370 210 364 210 H36 Q30 210 30 204 Z"
          fill={matte('#4b4a4d')}
        />
        <path d="M48 88 H352 V150 H48 Z" fill={liquid(CRYOLITE)} />
        <rect x={48} y={148} width={304} height={29} fill={metal(METAL_COLOR.Al)} />
        {[100, 200, 300].map((x) => (
          <g key={x}>
            <path d={`M${x} 22 V60`} stroke="#78716c" strokeWidth={5} />
            <rect x={x - 30} y={54} width={60} height={62} rx={4} fill={matte('#57565a')} />
            {[
              [-36, 104, 3.6],
              [-38, 90, 3],
              [36, 108, 3.2],
              [38, 94, 3.8],
              [-18, 122, 3],
              [6, 122, 3.6],
              [22, 121, 2.8],
            ].map(([dx, y, r]) => (
              <circle
                key={`${dx} ${y}`}
                cx={x + dx}
                cy={y}
                r={r}
                fill="#ffffff"
                fillOpacity={0.9}
                stroke="#a8a29e"
                strokeWidth={0.8}
              />
            ))}
          </g>
        ))}
        <text x={200} y={92} fontSize={17} fill="#ffffff">
          C
        </text>
        <text x={100} y={92} fontSize={17} fill="#ffffff">
          C
        </text>
        <text x={300} y={92} fontSize={17} fill="#ffffff">
          C
        </text>
        <text x={150} y={74} fontSize={15}>
          CO₂
        </text>
        <text x={250} y={74} fontSize={15}>
          CO₂
        </text>
        <text x={200} y={143} fontSize={15}>
          Súrál í krýólíti
        </text>
        <text x={200} y={168} fontSize={15}>
          Bráðið ál
        </text>
        <text x={200} y={199} fontSize={15} fill="#ffffff">
          Katóða (−)
        </text>
        <text
          x={200}
          y={42}
          fontSize={15}
          fill={HALF_STYLE.oxun.line}
          stroke="#ffffff"
          strokeWidth={4}
          paintOrder="stroke"
        >
          Anóður (+)
        </text>
      </g>
    </svg>
  );
}
