import {
  Beaker,
  ElectronArrow,
  HALF_STYLE,
  METAL_COLOR,
  matte,
  metal,
  useLabelSize,
  type Half,
} from '@shared/components';

/** What one electrode is and what has happened on it. */
export interface Electrode {
  /** A strip of metal when left out. A rod of carbon does not react. */
  kind?: 'strip' | 'carbon' | 'spoon';
  metal?: keyof typeof METAL_COLOR;
  /** On a strip: `Cu`. */
  symbol?: string;
  /** A layer that has settled on the part in the liquid: its colour, and how thick it is. */
  coat?: { color: string; thick: number };
  /** How wide the strip is, where some of it has gone: 20 when new. */
  strip?: number;
  /** Bubbles rise from it: the formula of the gas. */
  gas?: string;
  /** Which half of the reaction is here. It names the electrode under the beaker. */
  half?: Half;
  /** Under the name: what has formed, or `?`. */
  note?: string;
}

interface RafkerPictureProps {
  left: Electrode;
  right: Electrode;
  /** The side the power supply pumps electrons to. */
  minus: 'left' | 'right';
  /** On the power supply: `4,5 V`, `2 A`. */
  reading: string;
  liquid: string;
  /** In the middle of the beaker, each with an arrow to the electrode it goes to. */
  ions?: readonly { text: string; to?: 'left' | 'right' }[];
  /** The arrows over the wire. */
  electrons?: boolean;
  /** `−` and `+` on the power supply. */
  signs?: boolean;
  /** The whole picture in words. */
  label: string;
}

const WIDTH = 400;
const INK = '#44403c';
const AT = { left: 110, right: 290 } as const;
/** The liquid's surface, and the feet of the electrodes. */
const LEVEL = 118;
const FOOT = 202;
const BRASS = '#b08d57';
const CARBON = '#4b4a4d';
const HALF_NAME = { oxun: 'Anóða (+)', afoxun: 'Katóða (−)' } as const;

/** One vessel, two electrodes and a power supply that pumps electrons from one to the other. */
export function RafkerPicture({
  left,
  right,
  minus,
  reading,
  liquid,
  ions = [],
  electrons = false,
  signs = false,
  label,
}: RafkerPictureProps) {
  const { frameRef, fs } = useLabelSize(WIDTH);
  const size = fs(12);
  const box = Math.max(30, reading.length * size * 0.33);
  const boxHeight = size * 1.9;
  // The name stands over the box, and over the electrons where there are any.
  const nameY = Math.min(40 - boxHeight / 2 - 5, electrons ? 16 - size * 0.9 : 40);
  const top = Math.min(-14, nameY - fs(11) * 0.85 - 3);
  const captionY = Math.max(245, 235 + size * 0.8);
  const named = left.half || right.half;
  const noteY = captionY + (named ? size * 1.35 : 0);
  const height = (left.note || right.note ? noteY : captionY) + 6 - top;

  return (
    <div ref={frameRef} className="mx-auto flex max-w-sm justify-center phone:max-w-[14rem]">
      <svg
        viewBox={`0 ${top} ${WIDTH} ${height}`}
        className="h-auto w-full rounded-xl border border-warm-200 bg-warm-50"
        style={{ maxWidth: WIDTH, aspectRatio: `${WIDTH} / ${height}` }}
        role="img"
        aria-label={label}
      >
        <path
          d={`M${AT.left} 66 V40 H${AT.right} V66`}
          fill="none"
          stroke={INK}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <Beaker x={58} y={86} width={284} height={144} level={LEVEL} color={liquid} line={2}>
          <ElectrodeDrawing at={AT.left} {...left} />
          <ElectrodeDrawing at={AT.right} {...right} />
        </Beaker>

        {ions.map(({ text, to }, i) => {
          const y = 140 + i * Math.max(28, size * 1.7);
          return (
            <g key={text}>
              <text
                x={200}
                y={y + size * 0.36}
                textAnchor="middle"
                fontSize={size}
                fontWeight="bold"
                fill={INK}
              >
                {text}
              </text>
              {to && <Towards to={to} y={y} from={size * 1.35} />}
            </g>
          );
        })}

        {electrons && (
          <ElectronArrow
            towards={minus}
            meter={box}
            size={size}
            ends={[AT.left + 6, AT.right - 6]}
          />
        )}
        <PowerSupply
          x={200}
          half={box}
          size={size}
          reading={reading}
          minus={signs ? minus : undefined}
        />
        <text x={200} y={nameY} textAnchor="middle" fontSize={fs(11)} fill={INK}>
          Spennugjafi
        </text>

        {(['left', 'right'] as const).map((side) => {
          const { half, note, gas, symbol } = { left, right }[side];
          const outward = side === 'left' ? -1 : 1;
          return (
            <g key={side} textAnchor="middle" fontWeight="bold" fontSize={size}>
              {symbol && (
                <text
                  x={AT[side]}
                  y={106}
                  fontSize={fs(14)}
                  fill="white"
                  stroke="#3f3a36"
                  strokeWidth={3}
                  paintOrder="stroke"
                >
                  {symbol}
                </text>
              )}
              {gas && (
                <text x={AT[side] + outward * (16 + size)} y={76} fill={INK}>
                  {gas}
                </text>
              )}
              {half && (
                <text x={AT[side]} y={captionY} fill={HALF_STYLE[half].line}>
                  {HALF_NAME[half]}
                </text>
              )}
              {note && (
                <text x={AT[side]} y={noteY} fill={note === '?' ? '#d9500f' : INK}>
                  {note}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** The box that pumps the electrons, on the wire, with what it is set to. */
function PowerSupply({
  x,
  half,
  size,
  reading,
  minus,
}: {
  x: number;
  half: number;
  size: number;
  reading: string;
  minus?: 'left' | 'right';
}) {
  const height = size * 1.9;
  return (
    <g>
      <rect
        x={x - half}
        y={40 - height / 2}
        width={half * 2}
        height={height}
        rx={6}
        fill={matte('#fafaf9')}
        stroke="#78716c"
        strokeWidth="2.5"
      />
      <text
        x={x}
        y={40 + size * 0.36}
        textAnchor="middle"
        fontSize={size}
        fontWeight="bold"
        fill="#424242"
      >
        {reading}
      </text>
      {minus &&
        (['left', 'right'] as const).map((side) => (
          <text
            key={side}
            x={x + (side === 'left' ? -1 : 1) * (half + size * 0.55)}
            y={40 + size * 1.15}
            textAnchor="middle"
            fontSize={size * 1.15}
            fontWeight="bold"
            fill={INK}
          >
            {side === minus ? '−' : '+'}
          </text>
        ))}
    </g>
  );
}

/** An arrow from the middle of the beaker to one electrode, at the height of its ion. */
function Towards({ to, y, from }: { to: 'left' | 'right'; y: number; from: number }) {
  const way = to === 'left' ? -1 : 1;
  const start = 200 + way * from;
  const end = AT[to] - way * 24;
  return (
    <path
      d={`M${start} ${y} H${end} m${-way * 7} -5 l${way * 7} 5 l${-way * 7} 5`}
      fill="none"
      stroke={INK}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

function ElectrodeDrawing({
  at,
  kind = 'strip',
  metal: of = 'Cu',
  strip = 20,
  coat,
  gas,
}: Electrode & { at: number }) {
  if (kind === 'spoon') return <Spoon at={at} coat={coat} />;
  const width = kind === 'carbon' ? 14 : strip;
  return (
    <g>
      <rect
        x={at - width / 2}
        y={62}
        width={width}
        height={FOOT - 62}
        rx={kind === 'carbon' ? 5 : 2}
        fill={kind === 'carbon' ? matte(CARBON) : metal(METAL_COLOR[of])}
      />
      {coat && (
        <rect
          x={at - width / 2 - coat.thick}
          y={LEVEL + 2}
          width={width + 2 * coat.thick}
          height={FOOT - LEVEL - 2 + coat.thick}
          rx={3}
          fill={metal(coat.color)}
        />
      )}
      {gas && <Bubbles at={at} half={width / 2 + (coat?.thick ?? 0)} />}
    </g>
  );
}

/** A teaspoon of brass, held by its handle, and the silver on it. */
function Spoon({ at, coat }: Pick<Electrode, 'coat'> & { at: number }) {
  const bowl = { cx: at, cy: 176, rx: 15, ry: 24 };
  return (
    <g>
      <rect x={at - 3.5} y={62} width={7} height={96} rx={3} fill={metal(BRASS)} />
      {coat && (
        <>
          <rect
            x={at - 3.5 - coat.thick / 2}
            y={LEVEL + 2}
            width={7 + coat.thick}
            height={40}
            rx={3}
            fill={metal(coat.color)}
          />
          <ellipse
            {...bowl}
            rx={bowl.rx + coat.thick}
            ry={bowl.ry + coat.thick}
            fill={metal(coat.color)}
          />
        </>
      )}
      <ellipse {...bowl} fill={metal(coat ? coat.color : BRASS)} />
      <ellipse
        cx={at}
        cy={174}
        rx={10}
        ry={18}
        fill="none"
        stroke="#57534e"
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />
    </g>
  );
}

function Bubbles({ at, half }: { at: number; half: number }) {
  return (
    <g>
      {[
        [-7, 194, 3.2],
        [-11, 176, 2.8],
        [-7, 156, 3.4],
        [-12, 138, 2.8],
        [7, 186, 2.8],
        [11, 166, 3.2],
        [7, 146, 2.6],
        [10, 128, 3.2],
      ].map(([dx, y, r]) => (
        <circle
          key={`${dx} ${y}`}
          cx={at + dx + Math.sign(dx) * half}
          cy={y}
          r={r}
          fill="#ffffff"
          fillOpacity="0.85"
          stroke="#94a3b8"
          strokeWidth="0.8"
        />
      ))}
    </g>
  );
}

/** Two vessels on one wire, so the same electrons go through both. */
export function SeriesPicture({ answer, label }: { answer: string | null; label: string }) {
  const { frameRef, fs } = useLabelSize(WIDTH);
  const size = fs(12);
  const captionY = Math.max(222, 212 + size * 0.8);
  const top = Math.min(-14, 40 - size * 0.95 - 5 - fs(11) * 0.85 - 3);
  const height = captionY + 6 + size * 1.4 - top;
  const cells = [
    { x: 14, metal: 'Ag', ion: 'Ag⁺', liquid: '#deecf0', coat: 5, amount: '0,10 mól' },
    { x: 226, metal: 'Cu', ion: 'Cu²⁺', liquid: '#4a9fdd', coat: 3, amount: answer },
  ] as const;
  return (
    <div ref={frameRef} className="mx-auto flex max-w-sm justify-center phone:max-w-[14rem]">
      <svg
        viewBox={`0 ${top} ${WIDTH} ${height}`}
        className="h-auto w-full rounded-xl border border-warm-200 bg-warm-50"
        style={{ maxWidth: WIDTH, aspectRatio: `${WIDTH} / ${height}` }}
        role="img"
        aria-label={label}
      >
        <path
          d="M50 100 V40 H350 V100 M138 100 V76 H262 V100"
          fill="none"
          stroke={INK}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {cells.map(({ x, metal: of, ion, liquid, coat, amount }) => (
          <g key={of} fontSize={size} fontWeight="bold" textAnchor="middle">
            <Beaker x={x} y={106} width={160} height={98} level={128} color={liquid} line={2}>
              <rect
                x={x + 36 - 6}
                y={92}
                width={12}
                height={94}
                rx={2}
                fill={metal(METAL_COLOR[of])}
              />
              <rect
                x={x + 36 - 6 - coat}
                y={132}
                width={12 + 2 * coat}
                height={54 + coat}
                rx={2.5}
                fill={metal(METAL_COLOR[of])}
              />
              <rect
                x={x + 124 - 6}
                y={92}
                width={12}
                height={94}
                rx={2}
                fill={metal(METAL_COLOR[of])}
              />
            </Beaker>
            <text x={x + 82} y={164} fill={INK}>
              {ion}
            </text>
            <text x={x + 80} y={captionY} fill={HALF_STYLE.afoxun.line}>
              Á katóðu:
            </text>
            <text
              x={x + 80}
              y={captionY + size * 1.35}
              fill={amount === null ? '#d9500f' : INK}
              data-unknown={amount === null ? true : undefined}
            >
              {amount ?? '?'} {of}
            </text>
          </g>
        ))}
        <PowerSupply
          x={200}
          half={Math.max(30, size * 1.6)}
          size={size}
          reading="2 A"
          minus="left"
        />
        <text x={200} y={40 - size * 0.95 - 5} textAnchor="middle" fontSize={fs(11)} fill={INK}>
          Spennugjafi
        </text>
      </svg>
    </div>
  );
}
