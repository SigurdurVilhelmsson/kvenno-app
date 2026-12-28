import { type Ref } from 'react';

import { LineView } from '@shared/components/LineDrawing';
import { nameMolecule } from '@shared/engine/iupac';
import {
  BOND,
  layoutMolecule,
  MARGIN,
  SMALL_BOND,
  SMALL_MARGIN,
} from '@shared/engine/moleculeLayout';

import { ELEMENT_WORDS } from '../engine/sceneWords';
import { moleculeOf, type Reactant, type Swap } from '../engine/substitute';

export type MarkMode = 'bond' | 'atom';

interface Props {
  reactants: readonly [Reactant, Reactant];
  marks: Partial<Swap>;
  /** What a press marks now. Left out, nothing can be pressed. */
  mode?: MarkMode;
  onBond?: (side: number, bond: number) => void;
  onAtom?: (side: number, atom: number) => void;
  /** Smaller drawings, for a picture nobody presses. */
  compact?: boolean;
  rootRef?: Ref<HTMLDivElement>;
}

/** The name a reactant goes by: `1-brómbútan`, `OH⁻`. */
export const reactantName = (reactant: Reactant): string =>
  'formula' in reactant ? reactant.formula : nameMolecule(moleculeOf(reactant)).name;

/**
 * The two that react, side by side as line drawings, with the bond that breaks and the atom that
 * takes the place marked by the student. One kind of thing can be pressed at a time, since a
 * bond and the atoms at its ends are closer together than a finger is wide.
 */
export function ReactionView({ reactants, marks, mode, onBond, onAtom, compact, rootRef }: Props) {
  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      data-retry-focus
      role="group"
      aria-label="Efnin sem hvarfast"
      className="flex flex-wrap items-center justify-center gap-x-1 gap-y-2 outline-none"
    >
      {reactants.map((reactant, side) => (
        <div key={side} className="flex items-center gap-1">
          {side === 1 && (
            <span className="text-lg font-bold text-warm-700" aria-hidden="true">
              +
            </span>
          )}
          <figure>
            {'formula' in reactant ? (
              <Small
                formula={reactant.formula}
                marked={marks.attacks?.side === side}
                onPress={mode === 'atom' ? () => onAtom?.(side, 0) : undefined}
              />
            ) : (
              <Drawn
                reactant={reactant}
                bond={marks.breaks?.side === side ? marks.breaks.bond : null}
                atom={marks.attacks?.side === side ? marks.attacks.atom : null}
                mode={mode}
                compact={compact}
                onBond={(bond) => onBond?.(side, bond)}
                onAtom={(atom) => onAtom?.(side, atom)}
              />
            )}
            <figcaption className="text-center text-xs text-warm-600">
              {'formula' in reactant ? '' : reactantName(reactant)}
            </figcaption>
          </figure>
        </div>
      ))}
    </div>
  );
}

const PRESS = 'absolute flex items-center justify-center rounded-full border-2 transition-colors';

function Small({
  formula,
  marked,
  onPress,
}: {
  formula: string;
  marked: boolean;
  onPress?: () => void;
}) {
  const look = `inline-flex min-h-11 min-w-14 items-center justify-center rounded-full border-2 px-2 text-lg font-bold text-warm-900 ${
    marked
      ? 'border-kvenno-orange bg-orange-50'
      : onPress
        ? 'border-dashed border-teal-700 bg-white'
        : 'border-transparent'
  }`;
  return onPress ? (
    <button
      type="button"
      aria-pressed={marked}
      onClick={onPress}
      className={look}
      data-press-atom="0"
    >
      {formula}
    </button>
  ) : (
    <span className={look}>{formula}</span>
  );
}

function Drawn({
  reactant,
  bond,
  atom,
  mode,
  compact = false,
  onBond,
  onAtom,
}: {
  reactant: Reactant;
  bond: number | null;
  atom: number | null;
  mode?: MarkMode;
  compact?: boolean;
  onBond: (bond: number) => void;
  onAtom: (atom: number) => void;
}) {
  const mol = moleculeOf(reactant);
  const layout = compact
    ? layoutMolecule(mol, SMALL_BOND, SMALL_MARGIN)
    : layoutMolecule(mol, BOND, MARGIN);
  const name = reactantName(reactant);
  const middles = mol.bonds.map(({ a, b }) => ({
    x: (layout.points[a].x + layout.points[b].x) / 2,
    y: (layout.points[a].y + layout.points[b].y) / 2,
  }));
  const at = ({ x, y }: { x: number; y: number }, size: number) => ({
    left: x - size / 2,
    top: y - size / 2,
    width: size,
    height: size,
  });
  const word = (id: number) => {
    const { element } = mol.atoms[id];
    return element === 'NO₂' ? 'NO₂-hópur' : ELEMENT_WORDS[element].bare;
  };
  return (
    <div className="relative" style={{ width: layout.width, height: layout.height }}>
      <LineView mol={mol} label={name} dots={false} compact={compact} />
      {bond !== null && mode !== 'bond' && (
        <span
          aria-hidden="true"
          data-marked-bond={bond}
          className={`${PRESS} border-kvenno-orange bg-kvenno-orange/15`}
          style={at(middles[bond], compact ? 20 : 24)}
        />
      )}
      {atom !== null && mode !== 'atom' && (
        <span
          aria-hidden="true"
          data-marked-atom={atom}
          className={`${PRESS} border-kvenno-orange bg-kvenno-orange/15`}
          style={at(layout.points[atom], compact ? 24 : 28)}
        />
      )}
      {mode === 'bond' &&
        mol.bonds.map(({ a, b, order }, index) => (
          <button
            key={index}
            type="button"
            data-press-bond={index}
            aria-pressed={bond === index}
            aria-label={`${order === 2 ? 'Tvítengi' : 'Tengi'} ${index + 1} í ${name}: ${word(a)} og ${word(b)}`}
            onClick={() => onBond(index)}
            className={`${PRESS} ${
              bond === index
                ? 'border-kvenno-orange bg-kvenno-orange/15'
                : 'border-dashed border-teal-700 hover:bg-teal-50/60'
            }`}
            style={at(middles[index], 28)}
          />
        ))}
      {mode === 'atom' &&
        mol.atoms.map(({ id }) => (
          <button
            key={id}
            type="button"
            data-press-atom={id}
            aria-pressed={atom === id}
            aria-label={`Atóm ${id + 1} í ${name}: ${word(id)}`}
            onClick={() => onAtom(id)}
            className={`${PRESS} ${
              atom === id
                ? 'border-kvenno-orange bg-kvenno-orange/15'
                : 'border-dashed border-teal-700 hover:bg-teal-50/60'
            }`}
            style={at(layout.points[id], 32)}
          />
        ))}
    </div>
  );
}
