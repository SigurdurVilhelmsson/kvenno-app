import { Beaker, Shadow, Stick, matte, metal } from '@shared/components/Shaded';
import { formatDecimal } from '@shared/utils';

export interface Volume {
  value: number;
  unit: 'mL' | 'L';
}

interface VolumeBalanceProps {
  left: Volume;
  right: Volume;
}

/** The most a beaker on the balance holds, in mL. */
export const BALANCE_BEAKER_ML = 2000;

const inMillilitres = ({ value, unit }: Volume) => (unit === 'L' ? value * 1000 : value);
const written = ({ value, unit }: Volume) => `${formatDecimal(value)} ${unit}`;

/** What the balance shows, in words: the line under it and part of its label. */
export function balanceVerdict(left: Volume, right: Volume): string {
  const difference = Math.round(inMillilitres(right) - inMillilitres(left));
  if (difference === 0) return 'Jafnvægi: sama rúmmál';
  return difference < 0 ? 'Of lítið vatn í hægra glasinu' : 'Of mikið vatn í hægra glasinu';
}

const MIDDLE = 180;
/** From the support out to where a pan hangs. */
const ARM = 104;
const BEAM = 26;
/** From the beam down to the pan. */
const HANG = 92;
/** How far an end moves when one glass holds a whole litre more than the other. */
const DIP = 15;
const GLASS = { width: 56, height: 72 };

/**
 * C1's balance: a glass of water on each pan. The pan with more water goes down, as it does on a
 * real balance, and the water in each glass stands at its volume.
 */
export function VolumeBalance({ left, right }: VolumeBalanceProps) {
  const leftMl = inMillilitres(left);
  const rightMl = inMillilitres(right);
  const dip = Math.max(-1, Math.min(1, (leftMl - rightMl) / 1000)) * DIP;
  const verdict = balanceVerdict(left, right);
  const equal = Math.round(leftMl - rightMl) === 0;
  const pans = [
    { x: MIDDLE - ARM, end: BEAM + dip, volume: left, ml: leftMl },
    { x: MIDDLE + ARM, end: BEAM - dip, volume: right, ml: rightMl },
  ];

  return (
    <div className="flex flex-col items-center rounded-xl bg-warm-50 p-3 sm:p-4 phone:p-2">
      <svg
        viewBox="26 4 308 190"
        className="w-full max-w-sm phone:max-w-[17rem] [@media(max-width:639.98px)_and_(max-height:600px)]:max-w-[11.5rem]"
        role="img"
        aria-label={`Vog með vatnsglasi á hvorri skál: ${written(left)} vinstra megin og ${written(right)} hægra megin. ${verdict}.`}
        data-balance-dip={dip > 0 ? 'left' : dip < 0 ? 'right' : 'level'}
      >
        <Shadow x={MIDDLE} y={188} width={128} />
        <rect x={MIDDLE - 5} y={BEAM} width={10} height={154} fill={metal('#94a3ad')} />
        <rect x={MIDDLE - 46} y={178} width={92} height={10} rx={3} fill={matte('#4b5a64')} />
        {pans.map(({ x, end }) => (
          <path
            key={x}
            d={`M${x} ${end} L${x - 40} ${end + HANG} M${x} ${end} L${x + 40} ${end + HANG}`}
            stroke="#94a3ad"
            strokeWidth={1.5}
            fill="none"
          />
        ))}
        <Stick
          x1={pans[0].x}
          y1={pans[0].end}
          x2={pans[1].x}
          y2={pans[1].end}
          color="#6b7a84"
          width={7}
        />
        <circle cx={MIDDLE} cy={BEAM} r={6} fill={metal('#c08a3e')} />
        {pans.map(({ x, end, volume, ml }) => {
          const pan = end + HANG;
          const glassTop = pan - GLASS.height;
          return (
            <g key={x}>
              <Beaker
                x={x - GLASS.width / 2}
                y={glassTop}
                width={GLASS.width}
                height={GLASS.height}
                level={ml > 0 ? pan - (GLASS.height - 6) * (ml / BALANCE_BEAKER_ML) : null}
                standing={false}
              />
              <rect x={x - 44} y={pan} width={88} height={6} rx={3} fill={metal('#94a3ad')} />
              <text
                x={x}
                y={pan + 25}
                textAnchor="middle"
                fontSize={19}
                fontWeight={700}
                fill="#1f2937"
              >
                {written(volume)}
              </text>
            </g>
          );
        })}
      </svg>
      <p
        className={`mt-1 rounded-full px-4 py-1.5 text-base font-bold ${equal ? 'bg-green-100 text-green-800' : 'bg-warm-200 text-warm-800'}`}
      >
        {verdict}
      </p>
    </div>
  );
}
