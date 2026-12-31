import {
  Ball,
  Beaker,
  LightBulb,
  Shadow,
  SmallMolecule,
  Stick,
  ball,
  haze,
  matte,
  metal,
  paper,
  pool,
} from '@kvenno/shared/components';

import { Arrow, Cards, INK, Model, Text, type Atom } from './bench';

/** The pictures on the second year's tiles. */

const CARBON = '#4b5563';
const HYDROGEN = '#f3f4f6';
const OXYGEN = '#ef4444';
const PALE_EDGE = '#9ca3af';

/** From the highest ledge to the lowest: at one go, or by way of a third. */
export function Routes() {
  const ledge = (x: number, y: number, width: number) => (
    <rect x={x} y={y} width={width} height={9} rx={2.5} fill={matte('#6d8a92')} />
  );
  const drop = '#d35a15';
  return (
    <g>
      {ledge(18, 46, 204)}
      {ledge(116, 96, 106)}
      {ledge(18, 144, 204)}
      <Ball x={52} y={33} r={12.5} color={CARBON} />
      <SmallMolecule name="O2" x={90} y={34} scale={2.3} />
      <SmallMolecule name="CO" x={194} y={84} scale={2.1} />
      <SmallMolecule name="CO2" x={120} y={132} scale={2.3} />
      <Arrow from={[58, 62]} to={[58, 138]} color={drop} width={5} head={14} />
      <Arrow from={[150, 62]} to={[150, 91]} color={drop} width={5} head={13} />
      <Arrow from={[172, 111]} to={[172, 139]} color={drop} width={5} head={13} />
    </g>
  );
}

/** A branched carbon chain with its longest chain numbered. */
export function CarbonChain() {
  const step = 40;
  const main: Atom[] = Array.from({ length: 5 }, (_, i) => ({
    x: 40 + i * step,
    y: i % 2 ? 78 : 106,
    r: 16,
    color: CARBON,
    text: String(i + 1),
    textColor: '#ffffff',
  }));
  const h = (x: number, y: number): Atom => ({
    x,
    y,
    r: 8.5,
    color: HYDROGEN,
    // An outline, or the white balls are lost on the pale ground.
    ...{ stroke: PALE_EDGE },
  });
  const atoms: Atom[] = [
    ...main,
    { x: 80, y: 40, r: 16, color: '#f0883e' },
    h(17, 92),
    h(26, 130),
    h(54, 130),
    h(106, 132),
    h(134, 132),
    h(146, 52),
    h(174, 52),
    h(186, 131),
    h(214, 131),
    h(223, 92),
    h(56, 30),
    h(104, 30),
  ];
  return (
    <Model
      atoms={atoms}
      bonds={[
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4],
        [1, 5],
        [0, 6],
        [0, 7],
        [0, 8],
        [2, 9],
        [2, 10],
        [3, 11],
        [3, 12],
        [4, 13],
        [4, 14],
        [4, 15],
        [5, 16],
        [5, 17],
      ]}
      stick={6}
    />
  );
}

/** The cross under a glass that clouds over, seen from above, and the watch that times it. */
export function Watch() {
  const glass = { x: 80, y: 84, r: 58 };
  const watch = { x: 187, y: 90, r: 36 };
  return (
    <g>
      <rect
        x={14}
        y={18}
        width={132}
        height={132}
        rx={3}
        fill={paper('#ffffff')}
        stroke="#cbd5d9"
      />
      <path
        d="M50 54 L110 114 M110 54 L50 114"
        stroke={INK}
        strokeWidth={9}
        strokeLinecap="round"
      />
      <circle cx={glass.x} cy={glass.y} r={glass.r} fill={pool('#efe3a2')} opacity={0.72} />
      <circle cx={glass.x} cy={glass.y} r={glass.r} fill="none" stroke="#7d95a3" strokeWidth={3} />
      <circle
        cx={glass.x}
        cy={glass.y}
        r={glass.r - 5}
        fill="none"
        stroke="#ffffff"
        strokeWidth={2}
        opacity={0.8}
        strokeDasharray="70 400"
        strokeDashoffset={-175}
      />
      <Shadow x={watch.x + 2} y={watch.y + watch.r + 5} width={66} />
      <rect
        x={watch.x - 5}
        y={watch.y - 53}
        width={10}
        height={16}
        rx={2}
        fill={metal('#8b99a3')}
      />
      <circle cx={watch.x} cy={watch.y} r={watch.r + 5} fill={matte('#5c6b75')} />
      <circle cx={watch.x} cy={watch.y} r={watch.r} fill={paper('#ffffff')} stroke="#46535c" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI) / 6;
        const inner = i % 3 === 0 ? 25 : 29;
        return (
          <path
            key={i}
            d={`M${watch.x + inner * Math.sin(a)} ${watch.y - inner * Math.cos(a)} L${watch.x + 32 * Math.sin(a)} ${watch.y - 32 * Math.cos(a)}`}
            stroke={INK}
            strokeWidth={i % 3 === 0 ? 2.6 : 1.4}
          />
        );
      })}
      <path
        d={`M${watch.x} ${watch.y} L${watch.x + 17} ${watch.y - 21}`}
        stroke="#d35a15"
        strokeWidth={3.6}
        strokeLinecap="round"
      />
      <circle cx={watch.x} cy={watch.y} r={4} fill="#d35a15" />
    </g>
  );
}

/** A p orbital's two lobes through an s orbital's ball. */
export function Orbitals() {
  const c = { x: 120, y: 80 };
  const lobe = (dx: number, dy: number, length: number, half: number) => {
    const [px, py] = [-dy, dx];
    const at = (along: number, side: number) =>
      `${c.x + dx * along + px * side} ${c.y + dy * along + py * side}`;
    return `M${c.x} ${c.y} C${at(length * 0.3, half * 1.25)} ${at(length * 0.98, half * 1.25)} ${at(length, 0)} C${at(length * 0.98, -half * 1.25)} ${at(length * 0.3, -half * 1.25)} ${c.x} ${c.y} Z`;
  };
  const tilt = 0.42;
  const lean: [number, number] = [Math.cos(tilt), -Math.sin(tilt)];
  return (
    <g>
      <path d="M16 80 H224 M120 8 V152" stroke="#8fa9a6" strokeWidth={1.3} strokeDasharray="4 5" />
      <circle cx={c.x} cy={c.y} r={62} fill={haze('#8fb8c9')} />
      <path d={lobe(-lean[0], -lean[1], 92, 27)} fill={ball('#7c6fd1')} />
      <path d={lobe(0, -1, 70, 24)} fill={ball('#ef8a3c')} />
      <path d={lobe(0, 1, 70, 24)} fill={ball('#ef8a3c')} />
      <path d={lobe(lean[0], lean[1], 92, 27)} fill={ball('#7c6fd1')} />
      <Ball x={c.x} y={c.y} r={7} color="#b91c1c" />
    </g>
  );
}

/** Zinc and copper in their own solutions, joined by a bridge and a wire, and the bulb they light. */
export function Cell() {
  const y = 74;
  const height = 64;
  return (
    <g>
      <path
        d={`M60 ${y - 24} V34 H102 M180 ${y - 24} V34 H138`}
        fill="none"
        stroke="#3f4a52"
        strokeWidth={3.4}
        strokeLinejoin="round"
      />
      <LightBulb x={120} y={26} r={15} light="bright" />
      <Beaker x={28} y={y} width={72} height={height} level={y + 17} color="#d5e4ea">
        <rect x={51} y={y - 24} width={18} height={height + 14} rx={2} fill={metal('#9aa3a9')} />
      </Beaker>
      <Beaker x={140} y={y} width={72} height={height} level={y + 17} color="#5bb4dc">
        <rect x={171} y={y - 24} width={18} height={height + 14} rx={2} fill={metal('#c2703d')} />
      </Beaker>
      <path
        d={`M86 ${y + 38} V${y - 1} q0 -9 9 -9 h50 q9 0 9 9 V${y + 38}`}
        fill="none"
        stroke="#7d95a3"
        strokeWidth={12}
      />
      <path
        d={`M86 ${y + 37} V${y - 1} q0 -9 9 -9 h50 q9 0 9 9 V${y + 37}`}
        fill="none"
        stroke="#f0e6cf"
        strokeWidth={8.6}
      />
    </g>
  );
}

/** Ammonia's Lewis formula, half drawn: three bonds and the pair that takes no part in them. */
export function LewisSheet() {
  const line = { stroke: INK, strokeWidth: 4.2, strokeLinecap: 'round' as const };
  return (
    <g>
      <rect x={30} y={17} width={164} height={132} rx={3} fill={INK} opacity={0.1} />
      <rect
        x={26}
        y={12}
        width={164}
        height={132}
        rx={3}
        fill={paper('#ffffff')}
        stroke="#cbd5d9"
      />
      {[34, 56, 78, 100, 122].map((y) => (
        <path key={y} d={`M26 ${y} H190`} stroke="#d5e6ec" strokeWidth={1} />
      ))}
      <Text x={108} y={83} size={36} weight={600}>
        N
      </Text>
      <Text x={48} y={83} size={36} weight={600}>
        H
      </Text>
      <Text x={168} y={83} size={36} weight={600}>
        H
      </Text>
      <Text x={108} y={140} size={36} weight={600}>
        H
      </Text>
      <path d="M66 71 H88" {...line} />
      <path d="M128 71 H150" {...line} />
      <path d="M108 92 V107" {...line} />
      <circle cx={100} cy={43} r={4.6} fill={INK} />
      <circle cx={116} cy={43} r={4.6} fill={INK} />
      <Pencil x={121} y={38} />
    </g>
  );
}

/** A pencil whose point is at (x, y). */
function Pencil({ x, y }: { x: number; y: number }) {
  // Drawn along a slanting axis from its own corners, so the light on it keeps its side.
  const u = [0.86, -0.51];
  const n = [0.51, 0.86];
  const at = (along: number, side: number) =>
    `${(x + u[0] * along + n[0] * side).toFixed(1)} ${(y + u[1] * along + n[1] * side).toFixed(1)}`;
  const face = (from: number, to: number, a: number, b: number) =>
    `M${at(from, a)} L${at(to, a)} L${at(to, b)} L${at(from, b)} Z`;
  return (
    <g strokeLinejoin="round">
      <path d={`M${at(0, 0)} L${at(22, -8)} L${at(22, 8)} Z`} fill="#f1d6ac" />
      <path d={`M${at(0, 0)} L${at(8, -3)} L${at(8, 3)} Z`} fill={INK} />
      <path d={face(22, 130, -8, -2.6)} fill="#ffb678" />
      <path d={face(22, 130, -2.8, 3)} fill="#f36b22" />
      <path d={face(22, 130, 2.8, 8)} fill="#c2520f" />
    </g>
  );
}

/** Methane as a model: four hydrogens as far apart as they get. */
export function Tetrahedron() {
  const atoms: Atom[] = [
    { x: 166, y: 86, r: 14, color: '#d7dbe0' },
    { x: 120, y: 78, r: 25, color: CARBON },
    { x: 120, y: 22, r: 16, color: HYDROGEN },
    { x: 66, y: 108, r: 17, color: HYDROGEN },
    { x: 146, y: 126, r: 20, color: HYDROGEN },
  ].map((a, i) => (i === 1 ? a : { ...a, stroke: PALE_EDGE }));
  return (
    <g>
      <path
        d="M120 22 L66 108 L146 126 Z M120 22 L166 86 L146 126 M66 108 L166 86"
        fill="#ffffff"
        fillOpacity={0.35}
        stroke="#5f8f8a"
        strokeWidth={1.4}
        strokeDasharray="4 4"
        strokeLinejoin="round"
      />
      <Model
        atoms={atoms}
        bonds={[
          [1, 0],
          [1, 2],
          [1, 3],
          [1, 4],
        ]}
        stick={9}
      />
    </g>
  );
}

/** Water molecules, and the pulls between them. */
export function WaterBonds() {
  // Each molecule by its oxygen and the way it faces, in degrees.
  const molecules = [
    { x: 120, y: 78, turn: 0 },
    { x: 48, y: 122, turn: -120 },
    { x: 192, y: 122, turn: 122 },
    { x: 92, y: 24, turn: 28 },
    { x: 186, y: 40, turn: 100 },
  ];
  const arm = 25;
  const hydrogens = (m: (typeof molecules)[number]) =>
    [-52, 52].map((half) => {
      const a = ((m.turn + 90 + half) * Math.PI) / 180;
      return { x: m.x + arm * Math.cos(a), y: m.y + arm * Math.sin(a) };
    });
  const pull = (x1: number, y1: number, x2: number, y2: number) => (
    <path
      key={`${x1}-${x2}`}
      d={`M${x1} ${y1} L${x2} ${y2}`}
      stroke="#0f766e"
      strokeWidth={3.4}
      strokeDasharray="1 7"
      strokeLinecap="round"
    />
  );
  const [a, b] = hydrogens(molecules[0]);
  const c = hydrogens(molecules[3]);
  return (
    <g>
      {[a, b].map((h) => {
        const target = h.x < 120 ? molecules[1] : molecules[2];
        return pull(h.x, h.y, target.x, target.y);
      })}
      {pull(c[0].x, c[0].y, molecules[0].x, molecules[0].y)}
      {pull(
        hydrogens(molecules[4])[1].x,
        hydrogens(molecules[4])[1].y,
        molecules[0].x,
        molecules[0].y
      )}
      {molecules.map((m) => (
        <g key={`${m.x}-${m.y}`}>
          {hydrogens(m).map((h, i) => (
            <Stick key={i} x1={m.x} y1={m.y} x2={h.x} y2={h.y} color="#a8a29e" width={7} />
          ))}
          <Ball x={m.x} y={m.y} r={17} color={OXYGEN} />
          {hydrogens(m).map((h, i) => (
            <Ball key={i} x={h.x} y={h.y} r={10.5} color={HYDROGEN} stroke={PALE_EDGE} />
          ))}
        </g>
      ))}
    </g>
  );
}

/** Cards of mixed problems. */
export function Review() {
  return <Cards faces={['ΔH', 'k', 'e⁻']} />;
}
