import {
  Ball,
  Beaker,
  ConicalFlask,
  Crystal,
  GLASS_LINE,
  Sediment,
  Shadow,
  SmallMolecule,
  Thermometer,
  Tube,
  glare,
  glass,
  liquid,
  matte,
  metal,
  paper,
  scatter,
} from '@kvenno/shared/components';

import { Arrow, BENCH, INK, Text } from './bench';

/** The pictures on the third year's tiles. */

/** A gas under a weighted piston, and the gauge that reads its pressure. */
export function Piston() {
  const left = 34;
  const right = 126;
  const floor = BENCH + 2;
  const top = 72;
  const gauge = { x: 182, y: 78, r: 31 };
  return (
    <g>
      <Shadow x={82} y={floor + 1} width={116} />
      <rect x={left} y={22} width={right - left} height={floor - 22} fill={glass()} />
      <rect x={left} y={top} width={right - left} height={floor - top} fill={liquid('#dfe3fb')} />
      <path
        d={`M${right} ${floor - 14} H${gauge.x} V${gauge.y + gauge.r - 2}`}
        fill="none"
        stroke="#7d8d98"
        strokeWidth={7}
        strokeLinejoin="round"
      />
      <rect x={76} y={12} width={8} height={50} fill={metal('#a3b1ba')} />
      <rect x={52} y={34} width={56} height={26} rx={3} fill={matte('#43525d')} />
      <rect
        x={left + 1}
        y={top - 12}
        width={right - left - 2}
        height={12}
        rx={2}
        fill={metal('#7d8d98')}
      />
      {scatter(15, { left: left + 10, right: right - 10, top: top + 9, bottom: floor - 9 }, 5).map(
        (p, i) => (
          <Ball key={i} x={p.x} y={p.y} r={5.4} color="#7c3aed" />
        )
      )}
      <rect
        x={left + 7}
        y={30}
        width={5}
        height={floor - 48}
        rx={2.5}
        fill={glare()}
        opacity={0.75}
      />
      <path
        d={`M${left} 22 V${floor} H${right} V22`}
        fill="none"
        stroke={GLASS_LINE}
        strokeWidth={3.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={gauge.x} cy={gauge.y} r={gauge.r + 5} fill={metal('#c08a3e')} />
      <circle cx={gauge.x} cy={gauge.y} r={gauge.r} fill={paper('#ffffff')} stroke="#6b5023" />
      {Array.from({ length: 9 }, (_, i) => {
        const a = ((-130 + i * 32.5) * Math.PI) / 180;
        return (
          <path
            key={i}
            d={`M${gauge.x + 22 * Math.sin(a)} ${gauge.y - 22 * Math.cos(a)} L${gauge.x + 27 * Math.sin(a)} ${gauge.y - 27 * Math.cos(a)}`}
            stroke={INK}
            strokeWidth={i % 2 ? 1.2 : 2.2}
          />
        );
      })}
      <path
        d={`M${gauge.x} ${gauge.y} L${gauge.x + 10} ${gauge.y - 19}`}
        stroke="#d35a15"
        strokeWidth={3.4}
        strokeLinecap="round"
      />
      <circle cx={gauge.x} cy={gauge.y} r={4} fill="#d35a15" />
    </g>
  );
}

/** The equilibrium constant with the molecules themselves standing in it. */
export function Fraction() {
  return (
    <g>
      <Text x={46} y={94} size={44} weight={600}>
        <tspan fontStyle="italic">K</tspan>
      </Text>
      <Text x={84} y={92} size={36} weight={500}>
        =
      </Text>
      <path d="M108 80 H222" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <SmallMolecule name="NO2" x={138} y={45} scale={2.5} />
      <SmallMolecule name="NO2" x={192} y={45} scale={2.5} />
      <SmallMolecule name="N2O4" x={165} y={117} scale={2.6} />
    </g>
  );
}

/** One equilibrium in three glasses, pushed one way and the other. */
export function Shifted() {
  const glasses = [
    { x: 38, color: '#f6cf7a' },
    { x: 104, color: '#e8792b' },
    { x: 170, color: '#a61b1b' },
  ];
  return (
    <g>
      {glasses.map(({ x, color }) => (
        <g key={x}>
          <Shadow x={x + 17} y={BENCH + 4} width={40} />
          <Tube x={x} y={24} width={32} height={114} level={56} color={color} />
        </g>
      ))}
      {[87, 153].map((x) => (
        <g key={x}>
          <Arrow from={[x - 11, 86]} to={[x + 12, 86]} width={3} head={8} />
          <Arrow from={[x + 11, 98]} to={[x - 12, 98]} width={3} head={8} />
        </g>
      ))}
    </g>
  );
}

/** A weak acid in water: most of it whole, one molecule in many split. */
export function WeakAcid() {
  const glass = { x: 44, y: 16, width: 152, height: 122 };
  const whole = [
    { x: 72, y: 66, turn: 10 },
    { x: 118, y: 62, turn: 160 },
    { x: 166, y: 74, turn: 60 },
    { x: 70, y: 113, turn: 250 },
    { x: 168, y: 116, turn: 200 },
  ];
  return (
    <Beaker {...glass} level={38} color="#cfe6ee">
      {whole.map((m) => (
        <SmallMolecule key={`${m.x}-${m.y}`} name="CH3COOH" {...m} scale={1.35} />
      ))}
      <SmallMolecule name="CH3COO" x={112} y={112} turn={0} scale={1.35} />
      <Ball x={137} y={97} r={8.5} color="#f36b22" text="+" textColor="#ffffff" textSize={16} />
    </Beaker>
  );
}

/** A solution that holds an acid and its base in equal parts, and the meter in it. */
export function Buffer() {
  const glass = { x: 26, y: 40, width: 104, height: 98 };
  const places = scatter(12, { left: 38, right: 88, top: 76, bottom: 128 }, 4);
  return (
    <g>
      <path d="M108 26 C108 6 150 4 172 40" fill="none" stroke="#3f4a52" strokeWidth={3.4} />
      <Beaker {...glass} level={62} color="#cfe6ee">
        {places.map((p, i) => (
          <Ball key={i} x={p.x} y={p.y} r={7} color={i % 2 ? '#0d9488' : '#f0883e'} />
        ))}
        <rect
          x={101}
          y={22}
          width={14}
          height={86}
          rx={6}
          fill={metal('#e4e9ec')}
          stroke="#8a969d"
        />
        <Ball x={108} y={108} r={7.5} color="#c9dde6" stroke="#8a969d" />
      </Beaker>
      <Shadow x={190} y={BENCH + 5} width={84} />
      <rect x={152} y={40} width={74} height={98} rx={9} fill={matte('#4b5156')} />
      <rect x={160} y={50} width={58} height={36} rx={3} fill="#e4f3c6" stroke="#2b3033" />
      <text
        x={189}
        y={75}
        textAnchor="middle"
        fontSize={20}
        fontWeight={700}
        fontFamily="ui-monospace, monospace"
        fill="#1c1917"
      >
        7,20
      </text>
      <Text x={189} y={105} size={15} fill="#ffffff">
        pH
      </Text>
      {[172, 189, 206].map((x) => (
        <circle key={x} cx={x} cy={121} r={5} fill="#aab4bb" />
      ))}
    </g>
  );
}

/** A burette over a flask that has just turned. */
export function Titration() {
  const x = 128;
  return (
    <g>
      <rect x={42} y={BENCH - 4} width={134} height={10} rx={3} fill={matte('#5c6b75')} />
      <rect x={52} y={4} width={7} height={BENCH - 6} fill={metal('#94a3ad')} />
      <rect x={52} y={24} width={x - 58} height={6} rx={2} fill={metal('#7d8d98', 'across')} />
      <rect x={x - 9} y={-4} width={18} height={66} fill={glass()} />
      <rect x={x - 9} y={12} width={18} height={50} fill={liquid('#c5e3ed')} />
      {Array.from({ length: 11 }, (_, i) => (
        <path
          key={i}
          d={`M${x - 9} ${6 + i * 5} h${i % 5 === 0 ? 9 : 5}`}
          stroke={INK}
          strokeWidth={i % 5 === 0 ? 1.3 : 0.8}
        />
      ))}
      <path d={`M${x - 9} -4 V62 M${x + 9} -4 V62`} stroke={GLASS_LINE} strokeWidth={1.8} />
      <rect x={x - 14} y={21} width={28} height={12} rx={3} fill={matte('#43525d')} />
      <path
        d={`M${x - 9} 62 L${x - 3} 69 V84 H${x + 3} V69 L${x + 9} 62 Z`}
        fill={glass()}
        stroke={GLASS_LINE}
        strokeWidth={1.6}
      />
      <rect x={x - 11} y={66} width={22} height={6} rx={3} fill={metal('#d35a15', 'across')} />
      <path d={`M${x} 87 q-4 6 0 8.5 q4 -2.5 0 -8.5 Z`} fill="#8fc7da" />
      <ConicalFlask
        cx={x}
        y={80}
        width={76}
        height={58}
        neck={24}
        neckShare={0.26}
        level={112}
        color="#f2a0c4"
      />
    </g>
  );
}

/** A solid that both dissolves and settles. */
export function Dissolving() {
  const glass = { x: 50, y: 20, width: 140, height: 118 };
  const foot = glass.y + glass.height;
  const silver = '#8d99a6';
  const chloride = '#22a35a';
  const ions = [
    [66, 62],
    [92, 56],
    [120, 60],
    [149, 55],
    [174, 64],
    [76, 88],
    [120, 88],
    [163, 88],
  ];
  return (
    <Beaker {...glass} level={42} color="#cfe6ee">
      <Sediment x={52} foot={foot - 2} width={136} height={25} color="#f1f0ea" />
      {ions.map((p, i) => (
        <Ball key={i} x={p[0]} y={p[1]} r={i % 2 ? 7.5 : 6.5} color={i % 2 ? chloride : silver} />
      ))}
      <Arrow from={[98, 110]} to={[98, 78]} color="#7c3aed" width={4.4} head={12} />
      <Arrow from={[142, 78]} to={[142, 110]} color="#7c3aed" width={4.4} head={12} />
    </Beaker>
  );
}

/** Ice in a warm room. */
export function Melting() {
  return (
    <g>
      <Thermometer x={196} y={16} foot={BENCH + 4} width={15} share={0.62} />
      <Shadow x={102} y={BENCH + 5} width={150} />
      <path
        d={`M24 ${BENCH + 2} q2 -12 34 -11 q50 -5 86 1 q34 2 34 9 q-2 9 -42 8 q-48 4 -84 0 q-28 0 -28 -7 Z`}
        fill={liquid('#bfe3f0')}
        stroke="#86bdd0"
        strokeWidth={1}
      />
      <Crystal x={70} y={100} size={46} color="#c4e7f4" />
      <Crystal x={122} y={103} size={40} color="#cdebf6" />
      <Crystal x={94} y={58} size={40} color="#d3eef8" />
    </g>
  );
}

/** Three rows of the periodic table as atoms to one scale: smaller to the right, larger down. */
const ATOM_ROWS: { y: number; radii: readonly number[] }[] = [
  { y: 28, radii: [133, 102, 75, 64] }, // Li, Be, C, F
  { y: 71, radii: [155, 139, 116, 99] }, // Na, Mg, Si, Cl
  { y: 124, radii: [196, 171, 121, 114] }, // K, Ca, Ge, Br
];

export function AtomSizes() {
  return (
    <g>
      {ATOM_ROWS.flatMap(({ y, radii }) =>
        radii.map((pm, column) => (
          <Ball
            key={`${y}-${column}`}
            x={42 + column * 54}
            y={y}
            r={pm * 0.145}
            color={column < 2 ? '#a78bfa' : '#2dd4bf'}
          />
        ))
      )}
    </g>
  );
}

/** Two metals in the arms of a U-shaped tube, a plug between their solutions, and a voltmeter. */
export function Cell() {
  const bend = 'A32 32 0 0 0';
  const tube = `M34 40 V84 ${bend} 98 84 V40`;
  const strips = [
    { x: 34, color: '#9aa7b0', lead: 'M34 26 C34 0 150 -2 150 42', wire: '#33302d' },
    { x: 98, color: '#d07a3c', lead: 'M98 26 C98 8 206 4 206 42', wire: '#c2410c' },
  ];
  return (
    <g>
      <Shadow x={66} y={BENCH + 5} width={84} />
      <rect x={30} y={BENCH - 14} width={72} height={18} rx={4} fill={matte('#5c6b75')} />
      <path d={tube} fill="none" stroke={GLASS_LINE} strokeWidth={31} />
      <path d={tube} fill="none" stroke="#f1f6f8" strokeWidth={27} />
      <path d={`M34 60 V84 ${bend} 66 116`} fill="none" stroke="#cfe3ea" strokeWidth={27} />
      <path d="M66 116 A32 32 0 0 0 98 84 V60" fill="none" stroke="#5aa6e2" strokeWidth={27} />
      {strips.map(({ x, color }) => (
        <g key={x}>
          <ellipse cx={x} cy={60} rx={13.5} ry={3} fill="#ffffff" opacity={0.55} />
          <rect x={x - 5} y={24} width={10} height={62} rx={1.5} fill={metal(color)} />
          <ellipse cx={x} cy={40} rx={15.5} ry={3.6} fill="none" stroke={GLASS_LINE} />
        </g>
      ))}
      <rect x={59} y={102} width={14} height={28} rx={3} fill={matte('#fbf7ee')} stroke="#c9bfa8" />
      <path
        d={`M24 46 V84 A42 42 0 0 0 40 117`}
        fill="none"
        stroke="#ffffff"
        strokeWidth={3}
        strokeLinecap="round"
        opacity={0.7}
      />
      {strips.map(({ x, lead, wire }) => (
        <path key={x} d={lead} fill="none" stroke={wire} strokeWidth={3} />
      ))}
      <Shadow x={178} y={BENCH + 5} width={92} />
      <rect x={138} y={40} width={80} height={98} rx={10} fill={matte('#f0b429')} />
      <rect x={146} y={52} width={64} height={34} rx={3} fill="#e4f3c6" stroke="#2b3033" />
      <text
        x={178}
        y={74.5}
        textAnchor="middle"
        fontSize={16}
        fontWeight={700}
        fontFamily="ui-monospace, monospace"
        fill="#1c1917"
      >
        1,10 V
      </text>
      <circle cx={178} cy={112} r={17} fill={matte('#4b5156')} />
      <path d="M178 112 L188 101" stroke="#ffffff" strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

/** A battery drives silver from a bar to a spoon, which is plated as far up as it is wet. */
export function Plating() {
  const glass = { x: 46, y: 62, width: 148, height: 76 };
  const level = 82;
  const spoon = { x: 158, bowl: 112 };
  const wire = { fill: 'none', strokeWidth: 3.2, strokeLinejoin: 'round' as const };
  return (
    <g>
      <path d="M82 46 V24 H92" stroke="#c2410c" {...wire} />
      <path d={`M148 24 H${spoon.x} V46`} stroke="#33302d" {...wire} />
      <rect x={92} y={10} width={34} height={28} rx={4} fill={matte('#d35a15')} />
      <rect x={122} y={10} width={24} height={28} rx={3} fill={matte('#43525d')} />
      <rect x={146} y={18} width={4} height={12} rx={1} fill={metal('#94a3ad')} />
      <Text x={104} y={30} size={18} fill="#ffffff">
        +
      </Text>
      <Text x={134} y={30} size={18} fill="#ffffff">
        −
      </Text>
      <Beaker {...glass} level={level} color="#cfe3ea">
        <rect x={72} y={42} width={20} height={82} rx={2} fill={metal('#c3ccd2')} />
        <rect x={spoon.x - 4} y={42} width={8} height={level - 40} rx={3} fill={metal('#c08a3e')} />
        <rect x={spoon.x - 4.5} y={level} width={9} height={18} fill={metal('#d3dbe0')} />
        <ellipse cx={spoon.x} cy={spoon.bowl} rx={12} ry={18} fill={metal('#d3dbe0')} />
        <ellipse
          cx={spoon.x}
          cy={spoon.bowl}
          rx={8}
          ry={13.5}
          fill="none"
          stroke="#5b6770"
          strokeOpacity={0.45}
        />
        <Arrow from={[104, 104]} to={[136, 104]} />
      </Beaker>
    </g>
  );
}

/** A heavy nucleus sends out two protons and two neutrons in one particle. */
export function AlphaDecay() {
  const proton = '#dc2626';
  const neutron = '#a8a29e';
  // Balls evenly over a disc, the middle ones drawn last so that they lie on top.
  const heap = Array.from({ length: 46 }, (_, i) => {
    const far = 8.8 * Math.sqrt(i + 0.35);
    const turn = i * 2.399963;
    return { x: 84 + far * Math.cos(turn), y: 84 + far * Math.sin(turn), red: (i * 7) % 17 < 7 };
  }).reverse();
  const out = [
    { x: 196, y: 44, red: false },
    { x: 206, y: 60, red: true },
    { x: 188, y: 60, red: true },
    { x: 197, y: 54, red: false },
  ];
  return (
    <g>
      <Shadow x={84} y={152} width={112} />
      {heap.map(({ x, y, red }, i) => (
        <Ball key={i} x={x} y={y} r={9} color={red ? proton : neutron} />
      ))}
      <Arrow from={[150, 72]} to={[176, 62]} />
      {out.map(({ x, y, red }) => (
        <Ball key={`${x} ${y}`} x={x} y={y} r={10} color={red ? proton : neutron} />
      ))}
    </g>
  );
}

/** Sixteen nuclei, then half of them, and half again: the same time from one heap to the next. */
export function Halving() {
  const whole = '#d9822b';
  const floor = 142;
  return (
    <g>
      {[16, 8, 4, 2].map((count, column) => {
        const x = 36 + column * 56;
        return (
          <g key={count}>
            <Shadow x={x} y={floor} width={44} />
            {Array.from({ length: count }, (_, i) => (
              <Ball
                key={i}
                x={x + (i % 2 === 0 ? -7.7 : 7.7)}
                y={floor - 8 - Math.floor(i / 2) * 15.2}
                r={7.5}
                color={whole}
              />
            ))}
          </g>
        );
      })}
    </g>
  );
}

/** A heavy nucleus comes apart in two, one half larger than the other, and three neutrons fly out. */
export function Fission() {
  const proton = '#dc2626';
  const neutron = '#a8a29e';
  // Balls evenly over a disc, the middle ones drawn last so that they lie on top.
  const heap = (cx: number, cy: number, count: number) =>
    Array.from({ length: count }, (_, i) => {
      const far = 7.8 * Math.sqrt(i + 0.35);
      const turn = i * 2.399963;
      return {
        x: cx + far * Math.cos(turn),
        y: cy + far * Math.sin(turn),
        red: (i * 7) % 17 < 7,
      };
    }).reverse();
  const free = [
    { x: 122, y: 24, from: [118, 58], to: [120, 38] },
    { x: 110, y: 138, from: [116, 104], to: [113, 124] },
    { x: 152, y: 134, from: [134, 104], to: [145, 122] },
  ] as const;
  return (
    <g>
      {[...heap(62, 80, 30), ...heap(182, 80, 21)].map(({ x, y, red }, i) => (
        <Ball key={i} x={x} y={y} r={8.8} color={red ? proton : neutron} />
      ))}
      {free.map(({ x, y, from, to }) => (
        <g key={x}>
          <Arrow from={[...from]} to={[...to]} />
          <Ball x={x} y={y} r={9} color={neutron} />
        </g>
      ))}
    </g>
  );
}
