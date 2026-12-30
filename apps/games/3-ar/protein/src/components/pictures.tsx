import type { ReactNode } from 'react';

import { ball, darker, lighter, Unknown } from '@shared/components/Shaded';

import type { Amino } from '../engine/amino';

/** Shaded pictures of proteins: how a chain folds, stands in a membrane, and comes undone. */

export const NONPOLAR = '#eab308';
export const POLAR = '#0369a1';
export const WATER = '#e0f2fe';
const TAIL = '#b45309';
const CHAINS = ['#0f766e', '#7c3aed', '#be185d', '#c2410c'] as const;

/** A chain as a rod with the light on its upper side. */
export function Rod({ d, color, width }: { d: string; color: string; width: number }) {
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
export const BEAD_KEY = (
  <Key
    items={[
      [NONPOLAR, 'óskautuð hliðarkeðja'],
      [POLAR, 'skautuð hliðarkeðja'],
    ]}
  />
);

function Picture({
  label,
  size: [width, height],
  children,
  wide = 'max-w-80',
  ground = WATER,
  name,
}: {
  label: string;
  size: readonly [number, number];
  children: ReactNode;
  wide?: string;
  ground?: string;
  name?: string;
}) {
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${width} ${height}`}
      className={`mx-auto block w-full ${wide}`}
      data-picture={name}
    >
      <rect width={width} height={height} rx={8} fill={ground} />
      {children}
    </svg>
  );
}

/** A folded protein cut through: beads on the inside and beads round them. */
function Folded({
  x,
  y,
  inner,
  outer,
  patch,
  r = 6,
}: {
  x: number;
  y: number;
  inner: string;
  outer: string;
  /** The direction, in degrees, of the one bead on the outside that is non-polar. */
  patch?: number;
  r?: number;
}) {
  const ring = (count: number, reach: number) =>
    Array.from({ length: count }, (_, index) => {
      const degrees = (index * 360) / count;
      const angle = (degrees * Math.PI) / 180;
      return { degrees, x: x + reach * Math.cos(angle), y: y + reach * Math.sin(angle) };
    });
  return (
    <g>
      {ring(12, r * 3.75).map((bead) => (
        <circle
          key={bead.degrees}
          cx={bead.x}
          cy={bead.y}
          r={r}
          fill={ball(bead.degrees === patch ? NONPOLAR : outer)}
        />
      ))}
      {ring(6, r * 1.9).map((bead) => (
        <circle key={bead.degrees} cx={bead.x} cy={bead.y} r={r} fill={ball(inner)} />
      ))}
      <circle cx={x} cy={y} r={r} fill={ball(inner)} />
    </g>
  );
}

const TAILS = [12, 26, 40, 54, 68, 82, 96, 184, 198, 212, 226, 240, 254, 268];

function Lipid({ x, y, down }: { x: number; y: number; down: boolean }) {
  const way = down ? 1 : -1;
  const tail = (side: number) =>
    `M${x + side} ${y} l1 ${9 * way} l-2 ${8 * way} l2 ${8 * way} l-1 ${7 * way}`;
  return (
    <g>
      {[-2.4, 2.4].map((side) => (
        <Rod key={side} d={tail(side)} color={TAIL} width={2.8} />
      ))}
      <circle cx={x} cy={y} r={5.6} fill={ball('#0891b2')} />
    </g>
  );
}

/** A protein among the tails of a membrane: with a question mark, or turned inside out. */
export function MembraneView({ asked }: { asked: boolean }) {
  return (
    <Picture
      name="himna"
      label={
        asked
          ? 'Frumuhimna með vatni beggja vegna. Spurt er hvernig próteinið í henni snýr.'
          : 'Frumuhimna með próteini í miðjunni. Gular kúlur próteinsins snúa út að hölunum og bláar kúlur eru inni í því.'
      }
      size={[280, 116]}
    >
      <rect y={26} width={280} height={64} fill="#fdf3e3" />
      {TAILS.map((x) => (
        <g key={x}>
          <Lipid x={x} y={22} down />
          <Lipid x={x} y={94} down={false} />
        </g>
      ))}
      {asked ? (
        <Unknown x={140} y={58} size={52} />
      ) : (
        <Folded x={140} y={58} inner={POLAR} outer={NONPOLAR} r={8} />
      )}
    </Picture>
  );
}

/** The same protein as it folds in water. */
export function InWater() {
  return (
    <Picture
      name="vatn"
      label="Prótein í vatni. Gular kúlur eru inni í því og bláar kúlur yst."
      size={[90, 74]}
      wide="max-w-24"
    >
      <Folded x={45} y={37} inner={NONPOLAR} outer={POLAR} r={7} />
    </Picture>
  );
}

const APART: [number, number, number][] = [
  [38, 34, 60],
  [112, 74, 270],
  [184, 32, 180],
  [250, 78, 0],
];
const TOGETHER: [number, number, number][] = [
  [48, 36, 0],
  [105, 36, 180],
  [174, 76, 0],
  [231, 76, 180],
];

/** Four proteins with one yellow bead on the outside: apart, or stuck to each other by it. */
export function PatchView({ asked }: { asked: boolean }) {
  return (
    <Picture
      name="blettur"
      label={
        asked
          ? 'Fjögur prótein í vatni, hvert með einni gulri kúlu á yfirborðinu.'
          : 'Próteinin eru saman tvö og tvö og gulu kúlurnar á yfirborði þeirra snertast.'
      }
      size={[280, 112]}
    >
      {(asked ? APART : TOGETHER).map(([x, y, patch]) => (
        <Folded key={`${x}`} x={x} y={y} inner={NONPOLAR} outer={POLAR} patch={patch} />
      ))}
    </Picture>
  );
}

/**
 * One whole chain wound up on itself. It is drawn a short piece at a time so that it passes over
 * and under itself; `lean` winds each chain its own way.
 */
function WoundUp({ color, lean = 0, r = 17 }: { color: string; lean?: number; r?: number }) {
  const PIECES = 30;
  const STEPS = 6;
  const at = (step: number) => {
    const t = (step / (PIECES * STEPS)) * 9;
    const [there, back] = [2 * t + lean, lean - 1.3 * t];
    const x = r * (0.7 * Math.cos(there) + 0.3 * Math.cos(back));
    const y = r * (0.7 * Math.sin(there) + 0.3 * Math.sin(back));
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  };
  const width = r * 0.28;
  return Array.from({ length: PIECES }, (_, piece) => {
    const d = Array.from(
      { length: STEPS + 1 },
      (_, step) => `${step === 0 ? 'M' : 'L'}${at(piece * STEPS + step)}`
    ).join(' ');
    // The dark edge ends square, so a piece does not draw its own end on the one before it.
    return (
      <g key={piece} fill="none" strokeLinejoin="round">
        <path d={d} stroke={darker(color, 0.35)} strokeWidth={width} />
        <path d={d} stroke={color} strokeWidth={width * 0.7} strokeLinecap="round" />
        <path
          d={d}
          stroke={lighter(color, 0.5)}
          strokeWidth={width * 0.2}
          strokeLinecap="round"
          transform={`translate(${-width * 0.08} ${-width * 0.14})`}
        />
      </g>
    );
  });
}

const LOOSE = [
  'M4 24 C24 6 34 42 58 26 S96 12 112 34 S150 52 168 28 S214 14 236 30 S262 40 276 24',
  'M4 58 C22 74 40 44 62 60 S98 82 118 56 S156 40 176 62 S216 78 238 56 S266 52 276 66',
  'M6 90 C28 98 44 70 66 88 S104 98 126 78 S162 72 184 92 S220 96 242 78 S264 84 276 92',
  'M30 8 C22 34 44 44 34 68 S46 92 40 108',
  'M92 6 C104 30 80 48 94 70 S84 94 96 108',
  'M152 8 C140 32 164 50 150 72 S160 94 150 108',
  'M216 6 C228 30 202 46 214 70 S204 92 216 108',
];
const KNOTS: [number, number][] = [
  [34, 26],
  [36, 62],
  [92, 34],
  [92, 74],
  [150, 40],
  [152, 74],
  [214, 24],
  [214, 68],
  [38, 92],
  [95, 94],
  [152, 88],
  [212, 94],
];
const EGGS: [number, number, number][] = [
  [40, 34, 0],
  [118, 30, 1],
  [196, 36, 2],
  [246, 82, 3],
  [78, 84, 2],
  [160, 82, 0],
];

/** Egg white before and after it is boiled: chains wound up apart, or undone and tangled. */
export function EggView({ boiled }: { boiled: boolean }) {
  return (
    <Picture
      name={boiled ? 'sodid' : 'hratt'}
      label={
        boiled
          ? 'Keðjurnar eru raktar sundur og liggja í flækju. Þær festast saman þar sem gulu hliðarkeðjurnar mætast.'
          : 'Sex keðjur í vatni. Hver þeirra er undin saman í kúlu og þær snertast ekki.'
      }
      size={[280, 114]}
    >
      {boiled ? (
        <>
          {LOOSE.map((d, index) => (
            <Rod key={d} d={d} color={CHAINS[index % CHAINS.length]} width={5.5} />
          ))}
          {KNOTS.map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={5.6} fill={ball(NONPOLAR)} />
          ))}
        </>
      ) : (
        EGGS.map(([x, y, color]) => (
          <g key={`${x}`} transform={`translate(${x} ${y})`}>
            <WoundUp color={CHAINS[color]} lean={x} />
          </g>
        ))
      )}
    </Picture>
  );
}

const GROUND = '#f5f5f4';

/** The helix as a ribbon that passes behind and in front by turns. */
function Helix({ x, y, turns, color }: { x: number; y: number; turns: number; color: string }) {
  const each = Array.from({ length: turns }, (_, index) => x + index * 15);
  return (
    <g>
      {each.slice(1).map((at) => (
        <Rod
          key={at}
          d={`M${at} ${y - 13} C${at - 8} ${y - 13} ${at - 6} ${y + 13} ${at - 1} ${y + 13}`}
          color={darker(color, 0.35)}
          width={5}
        />
      ))}
      {each.map((at) => (
        <Rod
          key={at}
          d={`M${at - 1} ${y + 13} C${at + 7} ${y + 13} ${at + 7} ${y - 13} ${at + 15} ${y - 13}`}
          color={color}
          width={8}
        />
      ))}
    </g>
  );
}

const STRANDS = [18, 45, 72];

/** Three stretches of a chain side by side, tied by hydrogen bonds between their backbones. */
export function SheetView({ label }: { label: string }) {
  const arrow = (y: number, right: boolean) => {
    const [tail, neck, tip] = right ? [22, 176, 202] : [202, 48, 22];
    return `M${tail} ${y - 6} L${neck} ${y - 6} L${neck} ${y - 11} L${tip} ${y} L${neck} ${y + 11} L${neck} ${y + 6} L${tail} ${y + 6} Z`;
  };
  return (
    <Picture name="plata" label={label} size={[224, 90]} wide="max-w-64" ground={GROUND}>
      {STRANDS.slice(1).flatMap((y) =>
        [40, 72, 104, 136, 164].map((x) => (
          <line
            key={`${x}-${y}`}
            x1={x}
            x2={x}
            y1={y - 20}
            y2={y - 7}
            strokeWidth={2}
            strokeDasharray="3 3"
            className="stroke-warm-600"
          />
        ))
      )}
      <Rod d="M202 18 C222 20 222 43 202 45" color={CHAINS[0]} width={5} />
      <Rod d="M22 45 C2 47 2 70 22 72" color={CHAINS[0]} width={5} />
      {STRANDS.map((y, index) => (
        <g key={y}>
          <path
            d={arrow(y, index % 2 === 0)}
            fill={darker(CHAINS[0], 0.3)}
            transform="translate(0 2)"
          />
          <path d={arrow(y, index % 2 === 0)} fill={lighter(CHAINS[0], 0.15)} />
        </g>
      ))}
    </Picture>
  );
}

const ORDER = ['Val', 'Lys', 'Ala', 'Asp', 'Phe', 'Ser'] as const;
const ORDER_COLORS = [NONPOLAR, POLAR, NONPOLAR, POLAR, NONPOLAR, POLAR];

/** Each level of structure as it is taught. */
export const LEVEL_PICTURES = {
  fyrsta: (
    <Picture
      label="Röð amínósýra í keðju: Val, Lys, Ala, Asp, Phe, Ser."
      size={[224, 44]}
      wide="max-w-64"
      ground={GROUND}
    >
      <Rod d="M20 22 L204 22" color="#a8a29e" width={6} />
      {ORDER.map((name, index) => (
        <g key={name}>
          <circle cx={22 + index * 36} cy={22} r={16} fill={ball(ORDER_COLORS[index])} />
          <text
            x={22 + index * 36}
            y={26}
            textAnchor="middle"
            fontSize={12}
            fontWeight={700}
            className={index % 2 === 0 ? 'fill-warm-900' : 'fill-white'}
          >
            {name}
          </text>
        </g>
      ))}
    </Picture>
  ),
  annars: (
    <Picture
      label="Keðjan er undin í gorm með jöfnum vafningum."
      size={[224, 44]}
      wide="max-w-64"
      ground={GROUND}
    >
      <Rod d="M10 34 L34 34" color={CHAINS[0]} width={5} />
      <Rod d="M184 9 L212 9" color={CHAINS[0]} width={5} />
      <Helix x={36} y={22} turns={10} color={CHAINS[0]} />
    </Picture>
  ),
  thridja: (
    <Picture
      label="Ein heil keðja sem er lögð saman í þétta kúlu."
      size={[224, 64]}
      wide="max-w-64"
      ground={GROUND}
    >
      <g transform="translate(112 32)">
        <WoundUp color={CHAINS[0]} r={25} />
      </g>
    </Picture>
  ),
} satisfies Record<string, ReactNode>;

/** Four whole chains that make one protein. */
export function FourChains({ label }: { label: string }) {
  return (
    <Picture name="fjorar" label={label} size={[224, 112]} wide="max-w-64" ground={GROUND}>
      {[
        [88, 32],
        [136, 32],
        [88, 80],
        [136, 80],
      ].map(([x, y], index) => (
        <g key={index} transform={`translate(${x} ${y})`}>
          <WoundUp color={CHAINS[index]} lean={index * 1.3} r={21} />
        </g>
      ))}
    </Picture>
  );
}

interface SideWords {
  text: string;
  ring?: boolean;
}
const OUTWARDS: Record<string, SideWords> = {
  lys: { text: 'CH₂CH₂CH₂CH₂NH₃⁺' },
  asp: { text: '⁻OOCCH₂' },
  ile: { text: 'CH(CH₃)CH₂CH₃' },
  phe: { text: 'CH₂', ring: true },
  cys: { text: 'CH₂SH' },
  gln: { text: 'CH₂CH₂CONH₂' },
  thr: { text: 'HOCH(CH₃)' },
};
const FACING_LEFT: Record<string, SideWords> = { cys: { text: 'HSCH₂' } };

/** Two side chains that reach towards each other from two stretches of a folded chain. */
export function PairView({ pair: [left, right] }: { pair: readonly [Amino, Amino] }) {
  const from = OUTWARDS[left.id];
  const to = FACING_LEFT[right.id] ?? OUTWARDS[right.id];
  const letters = 'text-sm font-bold text-warm-900 whitespace-nowrap';
  const wall = (
    <svg aria-hidden="true" viewBox="0 0 14 84" className="h-20 w-3.5 shrink-0">
      <Rod d="M7 5 C12 20 2 30 7 42 S12 66 7 79" color={CHAINS[0]} width={8} />
    </svg>
  );
  const arm = <span aria-hidden="true" className="h-0.5 w-3 shrink-0 bg-warm-600" />;
  return (
    <div
      role="img"
      aria-label={`Tvær hliðarkeðjur hvor á móti annarri. Til vinstri ${said(from)}. Til hægri ${said(to)}.`}
      className="mx-auto flex max-w-sm items-center justify-between rounded-lg bg-warm-50 px-2 py-2"
      data-pair
    >
      <span className="flex items-center">
        {wall}
        {arm}
        <span className={letters}>{from.text}</span>
      </span>
      <span className="flex items-center">
        {to.ring && <Benzene />}
        <span className={letters}>{to.text}</span>
        {arm}
        {wall}
      </span>
    </div>
  );
}
const said = ({ text, ring }: SideWords) => (ring ? `${text} og bensenhringur` : text);

function Benzene() {
  const corners = Array.from({ length: 6 }, (_, index) => {
    const angle = (index * Math.PI) / 3;
    return `${20 + 17 * Math.cos(angle)},${20 + 17 * Math.sin(angle)}`;
  }).join(' ');
  return (
    <svg aria-hidden="true" viewBox="0 0 42 40" className="h-10 w-10">
      <g fill="none" strokeWidth={2} strokeLinejoin="round" className="stroke-warm-600">
        <polygon points={corners} />
        <circle cx={20} cy={20} r={9.5} />
        <line x1={37} x2={42} y1={20} y2={20} />
      </g>
    </svg>
  );
}

const PAPER = { left: 34, right: 266, y: 40 };
const POLE = { minus: '#1d4ed8', plus: '#b91c1c' };

export interface Spot {
  name: string;
  /** The words under the name. */
  note: string;
  /** Its net charge, which says which way it goes and how far. */
  charge: number;
}

/** A strip of wet paper between two poles: the spots where they were put, or where they end. */
export function StripView({ spots, run }: { spots: readonly Spot[]; run: boolean }) {
  const middle = (PAPER.left + PAPER.right) / 2;
  const at = (charge: number) => middle - Math.max(-1, Math.min(1, charge)) * 78;
  const label = run
    ? spots
        .map(({ name, charge }) =>
          Math.abs(charge) < 0.1
            ? `${name} er enn í miðjunni.`
            : `${name} er nær ${charge > 0 ? 'neikvæða' : 'jákvæða'} raftroðinu.`
        )
        .join(' ')
    : `Allt efnið er sett á miðjan pappírinn. ${spots.map(({ name, note }) => `${name}: ${note}`).join('. ')}.`;
  return (
    <svg
      role="img"
      aria-label={`Vættur pappír á milli neikvæðs raftroðs (−) til vinstri og jákvæðs raftroðs (+) til hægri. ${label}`}
      viewBox="0 0 300 84"
      className="mx-auto block w-full max-w-sm"
      data-strip={run ? 'run' : 'start'}
    >
      <rect
        x={PAPER.left}
        y={PAPER.y - 16}
        width={PAPER.right - PAPER.left}
        height={32}
        rx={3}
        fill="#f0f9ff"
        className="stroke-warm-400"
      />
      {(['minus', 'plus'] as const).map((pole) => {
        const x = pole === 'minus' ? 18 : 282;
        return (
          <g key={pole}>
            <circle cx={x} cy={PAPER.y} r={15} fill={ball(POLE[pole])} />
            <text
              x={x}
              y={PAPER.y + 7}
              textAnchor="middle"
              fontSize={20}
              fontWeight={700}
              className="fill-white"
            >
              {pole === 'minus' ? '−' : '+'}
            </text>
          </g>
        );
      })}
      {run ? (
        spots.map(({ name, charge }) => (
          <g key={name}>
            <ellipse cx={at(charge)} cy={PAPER.y} rx={11} ry={9} fill={ball('#7c3aed')} />
            <text
              x={at(charge)}
              y={PAPER.y + 32}
              textAnchor="middle"
              fontSize={12}
              fontWeight={700}
              className="fill-warm-800"
            >
              {name}
            </text>
          </g>
        ))
      ) : (
        <ellipse cx={middle} cy={PAPER.y} rx={11} ry={9} fill={ball('#7c3aed')} />
      )}
    </svg>
  );
}
