import { ball, lighter, darker, matte, Unknown } from '@shared/components/Shaded';

import { chainAsV, sizeOf, type Point } from '../engine/chain';
import type { FattyAcid } from '../engine/fat';

/** Shaded pictures of whole molecules: how they pack, and how they stand in water. */

export const HEAD = '#c2410c';
export const CHAIN = '#8a9a5b';
export const WATER_HEAD = '#0369a1';
export const TAIL = '#b45309';
export const FAT = '#eab308';
export const PROTEIN = '#7c3aed';
const WATER = '#e0f2fe';

const path = (points: readonly Point[]) =>
  points
    .map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(' ');

/** A chain as a rod with the light on its upper side. */
function Rod({ d, color, width }: { d: string; color: string; width: number }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={darker(color, 0.25)} strokeWidth={width} />
      <path d={d} stroke={color} strokeWidth={width * 0.72} />
      <path
        d={d}
        stroke={lighter(color, 0.55)}
        strokeWidth={width * 0.2}
        transform={`translate(${-width * 0.1} ${-width * 0.17})`}
      />
    </g>
  );
}

const STEP = 7.4;

interface Lying {
  x: number;
  y: number;
  turn: number;
}
/** Where each molecule lies: in a tight pile, in a loose one, or every way. */
const PILES: Record<'close' | 'loose' | 'spread', readonly Lying[]> = {
  close: [0, 1, 2, 3, 4, 5].map((index) => ({
    x: index % 2 === 0 ? 1.5 : -1.5,
    y: (index - 2.5) * 9.6,
    turn: 0,
  })),
  loose: [0, 1, 2, 3].map((index) => ({
    x: index % 2 === 0 ? 5 : -5,
    y: (index - 1.5) * 24,
    turn: index % 2 === 0 ? 7 : -7,
  })),
  spread: [
    { x: -44, y: -30, turn: 100 },
    { x: 38, y: -34, turn: 10 },
    { x: -36, y: 32, turn: -20 },
    { x: 44, y: 32, turn: 200 },
  ],
};

const turned = ({ x, y }: Point, degrees: number): Point => {
  const angle = (degrees * Math.PI) / 180;
  return {
    x: x * Math.cos(angle) - y * Math.sin(angle),
    y: x * Math.sin(angle) + y * Math.cos(angle),
  };
};

/** Molecules of one acid side by side: close where they are straight, apart where they bend. */
export function PackedView({ acid, label }: { acid: FattyAcid; label: string }) {
  const bends = acid.trans ? 0 : acid.double.length;
  const pile = bends === 0 ? 'close' : bends === 1 ? 'loose' : 'spread';
  const shape = chainAsV(acid);
  const { left, width, top, height } = sizeOf(shape);
  const step = pile === 'spread' ? STEP * 0.8 : STEP;
  const centred = shape.map(({ x, y }) => ({
    x: (x - left - width / 2) * step,
    y: (y - top - height / 2) * step,
  }));
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox="-84 -66 168 132"
      className="mx-auto block w-full max-w-52"
      data-packed={pile}
    >
      {PILES[pile].map((lying, index) => {
        const points = centred.map((point) => {
          const { x, y } = turned(point, lying.turn);
          return { x: x + lying.x, y: y + lying.y };
        });
        return (
          <g key={index}>
            <Rod d={path(points)} color={CHAIN} width={step} />
            <circle cx={points[0].x} cy={points[0].y} r={step * 0.73} fill={ball(HEAD)} />
          </g>
        );
      })}
    </svg>
  );
}

/** A molecule with a head and one or two tails, the head at `x`,`y` and the tails along `towards`. */
function Amphiphile({
  x,
  y,
  towards,
  tails = 1,
  length = 26,
  head = 5,
}: {
  x: number;
  y: number;
  /** The direction of the tails, in degrees. */
  towards: number;
  tails?: 1 | 2;
  length?: number;
  head?: number;
}) {
  const wave = (side: number) =>
    path(
      Array.from({ length: 6 }, (_, index) => {
        const along = head * 0.7 + (index * (length - head)) / 5;
        const off = side + (index % 2 === 0 ? -1.1 : 1.1);
        const { x: dx, y: dy } = turned({ x: along, y: off }, towards);
        return { x: x + dx, y: y + dy };
      })
    );
  return (
    <g>
      {(tails === 1 ? [0] : [-2.4, 2.4]).map((side) => (
        <Rod key={side} d={wave(side)} color={TAIL} width={2.8} />
      ))}
      <circle cx={x} cy={y} r={head} fill={ball(WATER_HEAD)} />
    </g>
  );
}

/** Phospholipids in water: one alone with the rest asked about, or the double layer they form. */
export function BilayerView({ asked = false }: { asked?: boolean }) {
  const across = Array.from({ length: 15 }, (_, index) => 14 + index * 14);
  return (
    <svg
      role="img"
      aria-label={
        asked
          ? 'Ein sameind með haus og tvo hala í vatni. Hvernig margar raða sér er það sem spurt er um.'
          : 'Tvö lög af sameindum í vatni. Hausarnir snúa út í vatnið báðum megin og halarnir inn hver að öðrum.'
      }
      viewBox="0 0 224 104"
      className="mx-auto block w-full max-w-80"
      data-bilayer={asked ? 'asked' : 'shown'}
    >
      <rect width={224} height={104} rx={8} fill={WATER} />
      {asked ? (
        <>
          <Amphiphile x={52} y={34} towards={90} tails={2} length={42} head={7} />
          <Unknown x={150} y={52} size={44} />
        </>
      ) : (
        <>
          <rect y={24} width={224} height={56} fill="#fdf3e3" />
          {across.map((x) => (
            <g key={x}>
              <Amphiphile x={x} y={22} towards={90} tails={2} length={28} head={5.6} />
              <Amphiphile x={x} y={82} towards={-90} tails={2} length={28} head={5.6} />
            </g>
          ))}
        </>
      )}
    </svg>
  );
}

export type Around = 'halar-inn' | 'hausar-inn' | 'fjarri';
const WORDS: Record<Around, string> = {
  'halar-inn': 'Fitudropi í vatni. Halar sápunnar eru í dropanum og hausarnir úti í vatninu.',
  'hausar-inn': 'Fitudropi í vatni. Hausar sápunnar eru í dropanum og halarnir úti í vatninu.',
  fjarri: 'Fitudropi í vatni. Sápan er á víð og dreif í vatninu og snertir ekki dropann.',
};
const FREE: [number, number, number][] = [
  [18, 20, 20],
  [92, 16, 140],
  [16, 78, -30],
  [92, 88, 200],
  [48, 10, 10],
  [58, 100, 190],
  [100, 48, 100],
  [12, 44, 80],
];

/** A drop of fat in water with soap, in one of three arrangements. */
export function SoapDrop({ around }: { around: Around }) {
  const round = Array.from({ length: 12 }, (_, index) => index * 30);
  return (
    <svg
      role="img"
      aria-label={WORDS[around]}
      viewBox="0 0 112 112"
      className="block w-full max-w-36"
    >
      <rect width={112} height={112} rx={8} fill={WATER} />
      <circle cx={56} cy={56} r={24} fill={ball(FAT)} />
      {around === 'fjarri'
        ? FREE.map(([x, y, towards]) => (
            <Amphiphile key={`${x}-${y}`} x={x} y={y} towards={towards} length={20} head={4.4} />
          ))
        : round.map((angle) => {
            const inwards = around === 'halar-inn';
            const { x, y } = turned({ x: inwards ? 34 : 20, y: 0 }, angle);
            return (
              <Amphiphile
                key={angle}
                x={56 + x}
                y={56 + y}
                towards={inwards ? angle + 180 : angle}
                length={26}
                head={4.4}
              />
            );
          })}
    </svg>
  );
}

/** A particle that carries fat in the blood: phospholipids outside, protein, and fat within. */
export function LipoproteinView() {
  const round = Array.from({ length: 20 }, (_, index) => index * 18);
  return (
    <svg
      role="img"
      aria-label="Kringlótt ögn. Yst er eitt lag af fosfólípíðum með hausana út og prótein á milli þeirra. Inni í er fita og kólesteról."
      viewBox="0 0 130 130"
      className="block w-32 shrink-0"
    >
      <circle cx={65} cy={65} r={57} fill={WATER} />
      <circle cx={65} cy={65} r={34} fill={ball(FAT)} />
      {round.map((angle) => {
        const { x, y } = turned({ x: 47, y: 0 }, angle);
        return (
          <Amphiphile
            key={angle}
            x={65 + x}
            y={65 + y}
            towards={angle + 180}
            tails={2}
            length={18}
            head={4.6}
          />
        );
      })}
      {[-40, 95, 205].map((angle) => {
        const { x, y } = turned({ x: 46, y: 0 }, angle);
        return <ellipse key={angle} cx={65 + x} cy={65 + y} rx={13} ry={9} fill={ball(PROTEIN)} />;
      })}
    </svg>
  );
}

/** What one colour in a picture is. */
export function Key({ items }: { items: readonly (readonly [string, string])[] }) {
  return (
    <ul className="flex flex-wrap justify-center gap-x-3 gap-y-0.5 text-xs text-warm-700">
      {items.map(([color, name]) => (
        <li key={name} className="flex items-center gap-1">
          <svg aria-hidden="true" viewBox="0 0 12 12" className="h-3 w-3">
            <circle cx={6} cy={6} r={5.5} fill={ball(color)} />
          </svg>
          {name}
        </li>
      ))}
    </ul>
  );
}

const SHARES = { saturated: '#a8a29e', other: '#fbbf24' };

/** How much of a fat's acids is saturated: one bar a fat. */
export function ShareBars({ fats }: { fats: readonly { name: string; saturated: number }[] }) {
  return (
    <div className="mx-auto max-w-sm space-y-1.5" data-shares>
      {fats.map(({ name, saturated }) => (
        <div key={name} className="grid grid-cols-[5.5rem_1fr] items-center gap-2 text-sm">
          <span className="font-semibold text-warm-800">{name}</span>
          <svg
            role="img"
            aria-label={`${name}: um ${saturated} % mettaðar fitusýrur`}
            viewBox="0 0 200 22"
            className="block w-full"
          >
            <rect width={200} height={22} rx={3} fill={matte(SHARES.other)} />
            <rect width={saturated * 2} height={22} rx={3} fill={matte(SHARES.saturated)} />
            <text x={6} y={15.5} fontSize={12} fontWeight={700} className="fill-warm-900">
              {saturated} %
            </text>
          </svg>
        </div>
      ))}
      <Key
        items={[
          [SHARES.saturated, 'mettaðar'],
          [SHARES.other, 'ómettaðar'],
        ]}
      />
    </div>
  );
}
