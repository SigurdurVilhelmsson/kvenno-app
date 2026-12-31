import {
  Ball,
  Beaker,
  Burner,
  Shadow,
  SmallMolecule,
  Tube,
  Vessel,
  darker,
  matte,
  metal,
  paper,
  scatter,
  token,
} from '@kvenno/shared/components';

import { BENCH, Balance, Cards, INK, Text } from './bench';

/** The pictures on the first year's tiles: each shows the thing the game is about. */

/** A strip measured against centimetres and inches at once. */
export function Ruler() {
  const left = 18;
  const cm = 20.4;
  const inch = cm * 2.54;
  const top = 74;
  return (
    <g>
      <rect x={left} y={44} width={inch * 3} height={20} rx={2} fill={metal('#8fa0ab', 'across')} />
      <Shadow x={120} y={135} width={196} />
      <rect
        x={8}
        y={top}
        width={224}
        height={58}
        rx={4}
        fill={paper('#f7d98f')}
        stroke={darker('#f7d98f', 0.4)}
      />
      {Array.from({ length: 101 }, (_, i) => (
        <path
          key={i}
          d={`M${left + (i * cm) / 10} ${top} v${i % 10 === 0 ? 13 : i % 5 === 0 ? 9 : 5}`}
          stroke={INK}
          strokeWidth={i % 10 === 0 ? 1.4 : 0.7}
        />
      ))}
      {[2, 4, 6, 8].map((n) => (
        <Text key={n} x={left + n * cm} y={top + 27} size={14}>
          {n}
        </Text>
      ))}
      <Text x={left + 10 * cm + 2} y={top + 27} size={13} anchor="end">
        cm
      </Text>
      {Array.from({ length: 32 }, (_, i) => (
        <path
          key={i}
          d={`M${left + (i * inch) / 8} ${top + 58} v${i % 8 === 0 ? -13 : i % 4 === 0 ? -9 : -5}`}
          stroke={INK}
          strokeWidth={i % 8 === 0 ? 1.4 : 0.8}
        />
      ))}
      {[1, 2, 3].map((n) => (
        <Text key={n} x={left + n * inch} y={top + 42} size={14}>
          {n}
        </Text>
      ))}
      <Text x={left + 10 * cm + 6} y={top + 42} size={11.5} anchor="end">
        tommur
      </Text>
    </g>
  );
}

/** Which columns of each row of the table hold an element. */
const TABLE: [number, number][][] = [
  [
    [0, 0],
    [17, 17],
  ],
  [
    [0, 1],
    [12, 17],
  ],
  [
    [0, 1],
    [12, 17],
  ],
  [[0, 17]],
  [[0, 17]],
  [[0, 17]],
  [[0, 17]],
];

/** The periodic table by the blocks its columns fall in, and one cell lifted out of it. */
export function Table() {
  const cell = 11.7;
  const left = 15;
  const top = 20;
  const color = (column: number) =>
    column < 2 ? '#f2a65a' : column < 12 ? '#b7c3cc' : column < 17 ? '#7fb7d6' : '#b7a3dc';
  const card = { x: 74, y: 52, size: 74 };
  return (
    <g>
      {TABLE.flatMap((runs, row) =>
        runs.flatMap(([from, to]) =>
          Array.from({ length: to - from + 1 }, (_, n) => (
            <rect
              key={`${row}-${from + n}`}
              x={left + (from + n) * cell}
              y={top + row * (cell + 3.4)}
              width={cell - 1.2}
              height={cell + 2.2}
              rx={1.6}
              fill={paper(color(from + n))}
            />
          ))
        )
      )}
      <rect
        x={card.x + 3}
        y={card.y + 4}
        width={card.size}
        height={card.size + 10}
        rx={7}
        fill={INK}
        opacity={0.14}
      />
      <rect
        x={card.x}
        y={card.y}
        width={card.size}
        height={card.size + 10}
        rx={7}
        fill={paper('#d8edf8')}
        stroke={darker('#7fb7d6', 0.45)}
        strokeWidth={1.6}
      />
      <Text x={card.x + 9} y={card.y + 21} size={17} anchor="start">
        6
      </Text>
      <Text x={card.x + card.size / 2} y={card.y + 56} size={42}>
        C
      </Text>
      <Text x={card.x + card.size / 2} y={card.y + 76} size={14} weight={600}>
        12,01
      </Text>
    </g>
  );
}

const PLUS = '#fcc48c';
const MINUS = '#a5d8f3';

/** A cation with two pegs, and two anions with a hole each on their way to it. */
export function Ions() {
  const row = 44;
  const peg = 15;
  const top = 36;
  const wide = 76;
  const x = 28;
  const at = x + wide;
  const cation = `M${x} ${top} H${at} v13 h${peg} v18 h${-peg} V${top + row + 13} h${peg} v18 h${-peg} V${top + 2 * row} H${x} Z`;
  const anion = (ax: number, y: number) =>
    `M${ax} ${y} h${wide} v${row - 3} h${-wide} v-12 h${peg} v-18 h${-peg} Z`;
  const anions = [
    { x: at + 9, y: top + 1.5 },
    { x: at + 38, y: top + row + 1.5 },
  ];
  return (
    <g strokeLinejoin="round" strokeWidth={1.6}>
      <path d={cation} fill={paper(PLUS)} stroke={darker(PLUS, 0.5)} />
      <Text x={x + wide / 2} y={top + row + 9} size={25}>
        Mg²⁺
      </Text>
      {anions.map((a) => (
        <g key={a.y}>
          <path d={anion(a.x, a.y)} fill={paper(MINUS)} stroke={darker(MINUS, 0.5)} />
          <Text x={a.x + wide / 2 + 7} y={a.y + 29} size={23}>
            Cl⁻
          </Text>
        </g>
      ))}
    </g>
  );
}

/** A two-pan balance with the atoms of an equation on it: as many on the one side as the other. */
export function Scales() {
  const beam = 42;
  const pan = { y: 112, half: 45 };
  const sides = [64, 176];
  return (
    <g>
      <Shadow x={122} y={BENCH + 12} width={92} />
      <rect x={116} y={30} width={8} height={BENCH - 24} rx={3} fill={metal('#94a3ad')} />
      <path d={`M88 ${BENCH + 11} q4 -14 32 -14 q28 0 32 14 Z`} fill={metal('#7d8d98')} />
      <rect x={58} y={beam - 4} width={124} height={8} rx={4} fill={metal('#aab6bd', 'across')} />
      <circle cx={120} cy={beam} r={8} fill={token('#f3b13c')} />
      {sides.map((x) => (
        <g key={x}>
          <path
            d={`M${x} ${beam} L${x - pan.half + 3} ${pan.y} M${x} ${beam} L${x + pan.half - 3} ${pan.y}`}
            stroke="#7d8d98"
            strokeWidth={1.6}
          />
        </g>
      ))}
      <SmallMolecule name="H2" x={44} y={92} turn={-18} scale={2.1} />
      <SmallMolecule name="H2" x={84} y={92} turn={20} scale={2.1} />
      <SmallMolecule name="O2" x={64} y={104} scale={2} />
      <SmallMolecule name="H2O" x={156} y={94} scale={2.2} />
      <SmallMolecule name="H2O" x={196} y={94} scale={2.2} />
      {sides.map((x) => (
        <path
          key={x}
          d={`M${x - pan.half} ${pan.y - 2} h${2 * pan.half} q-7 17 -27 17 h${-2 * pan.half + 54} q-20 0 -27 -17 Z`}
          fill={metal('#c3ccd2', 'across')}
          stroke="#7d8d98"
          strokeWidth={1}
        />
      ))}
    </g>
  );
}

/** A mole of carbon on the laboratory balance. */
export function Mole() {
  const x = 120;
  const pan = BENCH - 53;
  return (
    <g>
      <Shadow x={x + 2} y={BENCH + 1} width={156} />
      <Balance x={x} shown="12,01 g">
        <path
          d={`M${x - 44} ${pan} Q${x - 32} ${pan - 30} ${x - 13} ${pan - 44} Q${x} ${pan - 54} ${x + 13} ${pan - 43} Q${x + 33} ${pan - 28} ${x + 44} ${pan} Z`}
          fill={matte('#4a4a4d')}
        />
        {scatter(
          26,
          {
            left: x - 36,
            right: x + 36,
            top: pan - 44,
            bottom: pan - 3,
            inside: (px, py) => Math.abs(px - x) < 40 - (pan - py) * 0.78,
          },
          7
        ).map((p, i) => (
          <Ball
            key={i}
            x={p.x}
            y={p.y}
            r={2.5 + (i % 3) * 0.9}
            color={i % 2 ? '#6b6b70' : '#37373a'}
          />
        ))}
      </Balance>
    </g>
  );
}

/** A lidded crucible on its tripod over a burner. */
export function Crucible() {
  const x = 120;
  const porcelain = '#ebe7e1';
  const edge = { stroke: '#8a8178', strokeWidth: 1.4, strokeLinejoin: 'round' as const };
  const ring = 78;
  return (
    <g>
      <Shadow x={x} y={BENCH + 8} width={150} />
      <Burner x={x} y={BENCH + 8} height={76} />
      <g fill={metal('#66757f')}>
        <path d={`M${x - 58} ${ring + 6} h6 l-7 ${BENCH + 2 - ring} h-6 Z`} />
        <path d={`M${x + 52} ${ring + 6} h6 l7 ${BENCH + 2 - ring} h-6 Z`} />
      </g>
      <rect x={x - 66} y={ring} width={132} height={7} rx={3} fill={metal('#8b99a3', 'across')} />
      <path
        d={`M${x - 36} ${ring - 38} l8 32 q2 7 11 7 h34 q9 0 11 -7 l8 -32 Z`}
        fill={metal(porcelain)}
        {...edge}
      />
      <rect
        x={x - 6}
        y={ring - 57}
        width={12}
        height={10}
        rx={3}
        fill={metal(porcelain)}
        {...edge}
      />
      <path
        d={`M${x - 41} ${ring - 38} q0 -10 9 -10 h64 q9 0 9 10 Z`}
        fill={metal(porcelain)}
        {...edge}
      />
    </g>
  );
}

const COPPER = '#c2703d';

/** Aluminium in a blue copper solution, and the copper that settles on it. */
export function Strip() {
  const glass = { x: 70, y: 30, width: 104, height: 108 };
  const level = 62;
  const foot = glass.y + glass.height;
  return (
    <Beaker {...glass} level={level} color="#5bb4dc" marks>
      <g>
        <path d={`M112 10 l22 0 l-3 ${foot - 18} l-22 0 Z`} fill={metal('#b9c1c7')} />
        <path
          d={`M107 ${level + 6} q-5 8 0 15 q-6 8 -1 16 q-4 7 1 14 q-2 8 1 12 h26 q5 -5 0 -13 q6 -8 1 -15 q5 -8 0 -15 q4 -8 -1 -14 Z`}
          fill={metal(COPPER)}
        />
        {scatter(16, { left: 98, right: 144, top: foot - 9, bottom: foot - 4 }, 3).map((p, i) => (
          <Ball key={i} x={p.x} y={p.y} r={2.6} color={COPPER} />
        ))}
      </g>
    </Beaker>
  );
}

/** Three mixed solutions in a rack: a yellow solid in one, a white one in another, none in the third. */
export function Precipitates() {
  const tubes = [
    { x: 58, color: '#f4e7a6', solid: '#f2c018' },
    { x: 105, color: '#cfe4ec', solid: null },
    { x: 152, color: '#dde9ee', solid: '#f4f4f1' },
  ];
  const tube = { y: 22, width: 30, height: 110 };
  const wood = '#d9a866';
  return (
    <g>
      <Shadow x={122} y={BENCH + 12} width={184} />
      <rect x={36} y={BENCH - 2} width={168} height={13} rx={3} fill={matte(wood)} />
      {tubes.map(({ x, color, solid }) => (
        <Tube key={x} x={x} {...tube} level={60} color={color}>
          {solid && (
            <Precipitate x={x} bottom={tube.y + tube.height} width={tube.width} color={solid} />
          )}
        </Tube>
      ))}
      <g fill={matte(wood)}>
        <rect x={36} y={74} width={168} height={12} rx={3} opacity={0.94} />
        <rect x={36} y={74} width={9} height={BENCH - 70} rx={2} />
        <rect x={195} y={74} width={9} height={BENCH - 70} rx={2} />
      </g>
    </g>
  );
}

/** A settled solid in a tube's round foot, with a few grains on their way down. */
function Precipitate({
  x,
  bottom,
  width,
  color,
}: {
  x: number;
  bottom: number;
  width: number;
  color: string;
}) {
  const r = width / 2 - 1.2;
  const left = x + 1.2;
  const top = bottom - 1.2 - r - 7;
  const edge = darker(color, 0.34);
  return (
    <g>
      <path
        d={`M${left} ${top} q${r * 0.5} ${-r * 0.36} ${r} 0 t${r} 0 v7 A${r} ${r} 0 0 1 ${left} ${top + 7} Z`}
        fill={matte(color)}
        stroke={edge}
        strokeWidth={0.8}
      />
      {[
        [0.3, 0.6],
        [0.66, 0.95],
        [0.44, 1.5],
        [0.72, 2],
      ].map(([across, up]) => (
        <Ball
          key={up}
          x={x + width * across}
          y={top - r * up}
          r={1.9}
          color={color}
          stroke={edge}
          strokeWidth={0.5}
        />
      ))}
    </g>
  );
}

/** One solution, diluted twice. */
export function Dilution() {
  const cx = 52;
  const neck = 8;
  const outline = `M${cx - neck} 18 v48 C${cx - neck} 80 20 90 20 112 C20 128 30 136 42 136 h20 C74 136 84 128 84 112 C84 90 ${cx + neck} 80 ${cx + neck} 66 v-48`;
  const glasses = [
    { x: 104, color: '#4fc0d9' },
    { x: 150, color: '#94d8e6' },
    { x: 196, color: '#cdebf2' },
  ];
  return (
    <g>
      <Shadow x={cx + 2} y={136.5} width={72} />
      <Vessel
        outline={outline}
        body={{ x: 20, width: 64 }}
        mouth={{ x: cx, y: 18, rx: neck + 1.5, ry: 1.8 }}
        level={{ y: 50, x: cx, rx: neck - 1, ry: 1.4 }}
        bottom={136}
        color="#1597bd"
        glareAt={{ x: 28, y: 101, height: 22, width: 4 }}
        line={1.7}
      />
      <path d={`M${cx - neck - 3} 50 h${2 * neck + 6}`} stroke={INK} strokeWidth={1.7} />
      {glasses.map(({ x, color }) => (
        <Beaker key={x} x={x} y={86} width={34} height={50} level={100} color={color} />
      ))}
    </g>
  );
}

/** Units linked into a chain, each link carrying the next. */
export function Chain() {
  const texts = ['g', 'mól', 'L'];
  const w = 84;
  const r = 28;
  const y = 52;
  const step = 67;
  const left = (n: number) => 11 + n * step;
  const steel = '#7b8c98';
  const round = (x: number) =>
    `M${x + r} ${y} h${w - 2 * r} a${r} ${r} 0 0 1 0 ${2 * r} h${2 * r - w} a${r} ${r} 0 0 1 0 ${-2 * r} Z`;
  /** The part of a link that lies over the next one: its upper right corner. */
  const over = (x: number) => `M${x + w - r - 2} ${y} h2 a${r} ${r} 0 0 1 ${r} ${r}`;
  const rod = (d: string, key: string) => (
    <g key={key}>
      <path d={d} stroke={darker(steel, 0.3)} strokeWidth={13} />
      <path d={d} stroke={steel} strokeWidth={10.4} />
      <path d={d} stroke="#cfd8dd" strokeWidth={3} />
    </g>
  );
  return (
    <g fill="none">
      {texts.map((text, n) => rod(round(left(n)), text))}
      {[0, 1].map((n) => rod(over(left(n)), `over-${n}`))}
      {texts.map((text, n) => (
        <Text key={text} x={left(n) + w / 2} y={y + r + 7} size={18.5}>
          {text}
        </Text>
      ))}
    </g>
  );
}

/** Cards of mixed problems. */
export function Review() {
  return <Cards faces={['mól', '→', 'M']} />;
}
