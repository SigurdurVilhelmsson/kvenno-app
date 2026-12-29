import { ARM_BONDS, ARM_WORDS, type ArmBond } from '../data/thriglyserid';
import type { Point } from '../engine/chain';
import { BondLine, Letters } from './ChainView';

const STEP = 42;
const ROW = 72;
const LEFT = 16;
const TOP = 30;
const REACH = 32;
const WIDTH = 246;
const HEIGHT = TOP + 2 * ROW + 56;

const place = (row: number, bonds: number, up: boolean): Point => ({
  x: LEFT + bonds * STEP * 0.87,
  y: TOP + row * ROW - (up ? STEP * 0.5 : 0),
});
const armOf = (row: number) => ({
  stem: place(row, 0, false),
  oxygen: place(row, 1, true),
  carbonyl: place(row, 2, false),
  oxo: { x: place(row, 2, false).x, y: TOP + row * ROW + STEP * 0.95 },
  chain: place(row, 3, true),
});

/** The head of a fat drawn large, its chains written as formulas, so each bond can be pressed. */
export function EsterMarks({
  marked,
  settled,
  onTap,
}: {
  marked: readonly string[];
  /** The bonds that are the answer, once it may be shown. */
  settled: readonly string[];
  onTap?: (bond: string) => void;
}) {
  const ends: Record<ArmBond, (arm: ReturnType<typeof armOf>) => [Point, Point]> = {
    stofn: ({ stem, oxygen }) => [stem, oxygen],
    ester: ({ oxygen, carbonyl }) => [oxygen, carbonyl],
    oxo: ({ carbonyl, oxo }) => [carbonyl, oxo],
    kedja: ({ carbonyl, chain }) => [carbonyl, chain],
  };
  return (
    <div
      role="group"
      aria-label="Glýseról með þremur fitusýrum"
      className="relative mx-auto"
      style={{ width: WIDTH, height: HEIGHT }}
      data-marking
    >
      <svg aria-hidden="true" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="absolute inset-0">
        <BondLine from={armOf(0).stem} to={armOf(2).stem} />
        {[0, 1, 2].map((row) => {
          const { stem, oxygen, carbonyl, oxo, chain } = armOf(row);
          return (
            <g key={row}>
              <BondLine from={stem} to={oxygen} cutTo={10} />
              <BondLine from={oxygen} to={carbonyl} cutFrom={10} />
              <BondLine from={carbonyl} to={oxo} double cutTo={9} />
              <BondLine from={carbonyl} to={chain} cutTo={9} />
              <Letters at={oxygen} size={16}>
                O
              </Letters>
              <Letters at={oxo} size={16}>
                O
              </Letters>
              <Letters at={chain} size={16} anchor="start">
                C₁₇H₃₅
              </Letters>
            </g>
          );
        })}
      </svg>
      {[0, 1, 2].flatMap((row) =>
        ARM_BONDS.map((bond) => {
          const id = `${row}-${bond}`;
          const [from, to] = ends[bond](armOf(row));
          const on = marked.includes(id);
          const right = settled.includes(id);
          return (
            <button
              key={id}
              type="button"
              data-bond={id}
              aria-pressed={on || right}
              aria-label={`Keðja ${row + 1}, tengi ${ARM_WORDS[bond]}`}
              disabled={!onTap}
              onClick={() => onTap?.(id)}
              className={`absolute rounded-full border-2 ${
                right
                  ? 'border-teal-700 bg-teal-700/20'
                  : on
                    ? 'border-kvenno-orange bg-kvenno-orange/25'
                    : 'border-dashed border-transparent hover:border-teal-700 enabled:border-warm-300'
              }`}
              style={{
                width: REACH,
                height: REACH,
                left: (from.x + to.x) / 2 - REACH / 2,
                top: (from.y + to.y) / 2 - REACH / 2,
              }}
            />
          );
        })
      )}
    </div>
  );
}
