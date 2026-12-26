/**
 * Two molecules drawn atom by atom on a grid: solid lines are the covalent bonds within each,
 * and a dashed line, where one is given, is a hydrogen bond between them. With `onTap` every
 * atom is a button the student marks; without it the drawing is a picture with a description.
 * The atoms are balls in the colours every game gives the elements; a marked one has an orange ring
 * and one that the hydrogen bond joins a teal one.
 */

import { ELEMENT_VISUALS, Stick, tokenCss } from '@shared/components';

import {
  type Atom,
  type Molecule,
  type Pair,
  atomOf,
  neighbours,
  sideOf,
} from '../engine/vetnistengi';

interface Props {
  pair: Pair;
  /** What the drawing is, read by a screen reader. */
  label: string;
  /** Atoms the student has marked. */
  marked?: readonly string[];
  /** A hydrogen bond to draw, as the two atoms it joins. */
  bond?: readonly [string, string] | null;
  disabled?: boolean;
  /** Smaller cells, for a drawing that stands beside another. */
  small?: boolean;
  onTap?: (id: string) => void;
}

/** Two elements a little deeper than the games' own colour, so white letters read on them. */
const GROUND: Record<string, string> = { O: '#d92d2d', N: '#2563eb', F: '#4d7c0f' };

const SUBSCRIPT = ['', '', '₂', '₃', '₄'];

/** `O`, `H`, `CH₃`: an atom as its cell prints it. */
export const cellText = (atom: Atom): string =>
  atom.hydrogens > 0 ? `${atom.element}H${SUBSCRIPT[atom.hydrogens]}` : atom.element;

/** `Sameind 1 (H₂O): H bundið við O`: an atom as a screen reader says it. */
export function atomName(pair: Pair, id: string): string {
  const side = sideOf(pair, id);
  if (side === null) throw new Error(`no atom ${id}`);
  const molecule: Molecule = pair.molecules[side];
  const atom = atomOf(pair, id);
  const bound =
    atom.element === 'H'
      ? ` bundið við ${neighbours(molecule, id).map(cellText).join(' og ')}`
      : '';
  return `Sameind ${side + 1} (${molecule.formula}): ${cellText(atom)}${bound}`;
}

export function PairView({
  pair,
  label,
  marked = [],
  bond = null,
  disabled = false,
  small = false,
  onTap,
}: Props) {
  const cell = small ? 36 : 44;
  const step = small ? 46 : 58;
  const atoms = pair.molecules.flatMap((m) => m.atoms);
  const minX = Math.min(...atoms.map((a) => a.x));
  const minY = Math.min(...atoms.map((a) => a.y));
  const left = (a: Atom) => Math.round((a.x - minX) * step);
  const top = (a: Atom) => Math.round((a.y - minY) * step);
  const width = Math.max(...atoms.map(left)) + cell;
  const height = Math.max(...atoms.map(top)) + cell;
  const centre = (id: string) => {
    const atom = atomOf(pair, id);
    return { x: left(atom) + cell / 2, y: top(atom) + cell / 2 };
  };

  const tone = (id: string) =>
    bond?.includes(id)
      ? 'ring-4 ring-teal-600'
      : marked.includes(id)
        ? 'ring-4 ring-kvenno-orange'
        : '';

  return (
    <div
      role={onTap ? 'group' : 'img'}
      aria-label={label}
      data-pair-view
      className="relative mx-auto"
      style={{ width, height }}
    >
      <svg
        aria-hidden="true"
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="absolute inset-0"
      >
        {pair.molecules.flatMap((molecule) =>
          molecule.bonds.map(([a, b]) => {
            const from = centre(a);
            const to = centre(b);
            return (
              <Stick
                key={`${a}-${b}`}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                color="#a8a29e"
                width={7}
              />
            );
          })
        )}
        {bond && (
          <line
            data-hydrogen-bond
            x1={centre(bond[0]).x}
            y1={centre(bond[0]).y}
            x2={centre(bond[1]).x}
            y2={centre(bond[1]).y}
            strokeWidth={5}
            strokeDasharray="0.1 9"
            strokeLinecap="round"
            className="stroke-teal-700"
          />
        )}
      </svg>
      {atoms.map((atom) => {
        const className = `absolute flex items-center justify-center rounded-full font-bold ${
          atom.hydrogens > 0 ? 'text-sm' : 'text-base'
        } ${atom.element === 'H' ? 'border border-warm-400 text-warm-900' : 'text-white'} ${tone(atom.id)}`;
        const style = {
          left: left(atom),
          top: top(atom),
          width: cell,
          height: cell,
          background: tokenCss(GROUND[atom.element] ?? ELEMENT_VISUALS[atom.element].color),
        };
        return onTap ? (
          <button
            key={atom.id}
            type="button"
            data-atom={atom.id}
            aria-pressed={marked.includes(atom.id)}
            aria-label={atomName(pair, atom.id)}
            disabled={disabled}
            onClick={() => onTap(atom.id)}
            className={`${className} transition-shadow ${marked.includes(atom.id) ? '' : 'enabled:hover:ring-2 enabled:hover:ring-warm-400'}`}
            style={style}
          >
            {cellText(atom)}
          </button>
        ) : (
          <div key={atom.id} aria-hidden="true" className={className} style={style}>
            {cellText(atom)}
          </div>
        );
      })}
    </div>
  );
}
