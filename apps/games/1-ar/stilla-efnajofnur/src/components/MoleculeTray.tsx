import { ELEMENT_VISUALS, tokenCss } from '@shared/components';

import type { Molecule } from '../data/reactions';

/** Dark fills take white letters; the light ones (H, Al, Ag) take dark. */
const LIGHT_FILL = new Set(['H', 'Al', 'Ag', 'Be', 'F', 'S', 'Au']);

/**
 * The atoms of one unit, left to right. A frame shows a count and no bonds, but neighbours in a
 * row are read as bonded, so the atom that holds the others stands between them: H O H, O C O,
 * H O O H, H N H H. A salt, an element and a unit of three elements stand as the formula is
 * written.
 */
export function atomsInFrame({ elements }: Pick<Molecule, 'elements'>): string[] {
  const row = (element: string, count = elements[element]) =>
    Array.from({ length: count }, () => element);
  const symbols = Object.keys(elements);
  const centre = 'C' in elements ? 'C' : 'H' in elements ? symbols.find((s) => s !== 'H') : null;
  const outer = symbols.find((s) => s !== centre);
  if (!centre || !outer || symbols.length !== 2 || elements[outer] === 1) {
    return symbols.flatMap((element) => row(element));
  }
  const before = Math.floor(elements[outer] / 2);
  return [...row(outer, before), ...row(centre), ...row(outer, elements[outer] - before)];
}

/**
 * One unit of a substance: its atoms as labelled dots inside one frame. The corners are half a
 * row high, so that a frame whose atoms take two rows keeps every atom inside it.
 */
export function MoleculeUnit({ molecule, small = false }: { molecule: Molecule; small?: boolean }) {
  const dot = small ? 'w-4 h-4 text-[9px]' : 'w-[18px] h-[18px] text-[10px]';
  return (
    <span
      data-unit={molecule.formula}
      className="inline-flex flex-wrap items-center gap-px rounded-xl border border-warm-400 bg-warm-50 p-0.5 max-w-full"
    >
      {atomsInFrame(molecule).map((element, i) => {
        const visual = ELEMENT_VISUALS[element];
        return (
          <span
            key={i}
            className={`${dot} inline-flex items-center justify-center rounded-full font-bold leading-none ${
              LIGHT_FILL.has(element) ? 'text-warm-900' : 'text-white'
            }`}
            style={{
              background: tokenCss(visual?.color ?? '#9CA3AF'),
              boxShadow: visual?.strokeColor ? `inset 0 0 0 1px ${visual.strokeColor}` : undefined,
            }}
          >
            {element}
          </span>
        );
      })}
    </span>
  );
}

function Side({
  heading,
  molecules,
  coefficients,
}: {
  heading: string;
  molecules: Molecule[];
  coefficients: number[];
}) {
  const atoms = molecules.reduce(
    (sum, m, i) => sum + atomsInFrame(m).length * (coefficients[i] ?? 1),
    0
  );
  // Many atoms: draw them smaller, so nine of anything still fits a phone.
  const small = atoms > 24;
  return (
    <div className="min-w-0 flex-1">
      <div className="text-xs font-semibold text-warm-600 mb-1 phone:sr-only">{heading}</div>
      <div className="flex flex-wrap items-center gap-1">
        {molecules.map((molecule, i) =>
          Array.from({ length: coefficients[i] ?? 1 }, (_, n) => (
            <MoleculeUnit key={`${i}-${n}`} molecule={molecule} small={small} />
          ))
        )}
      </div>
    </div>
  );
}

function sideText(molecules: Molecule[], coefficients: number[]): string {
  return molecules.map((m, i) => `${coefficients[i] ?? 1} ${m.formula}`).join(' og ');
}

interface MoleculeTrayProps {
  reactants: Molecule[];
  products: Molecule[];
  reactantCoeffs: number[];
  productCoeffs: number[];
}

/**
 * The equation as things: every coefficient is that many whole units of the
 * substance, each drawn as its atoms inside one frame. A student who raises a
 * coefficient sees a whole new unit arrive, never a single atom, which is the
 * difference between a coefficient and a subscript.
 *
 * It is a count, not a shape: the atoms of a unit sit side by side, with no
 * claim about how they are bonded.
 */
export function MoleculeTray({
  reactants,
  products,
  reactantCoeffs,
  productCoeffs,
}: MoleculeTrayProps) {
  return (
    <div
      role="img"
      aria-label={`Líkan af efnajöfnunni. Vinstra megin: ${sideText(reactants, reactantCoeffs)}. Hægra megin: ${sideText(products, productCoeffs)}.`}
      className="bg-white rounded-xl shadow-lg p-3 phone:p-2"
      data-molecule-tray
    >
      <div className="flex items-center gap-2 phone:gap-1">
        <Side heading="Hvarfefni" molecules={reactants} coefficients={reactantCoeffs} />
        <span className="text-xl text-warm-400 font-bold select-none" aria-hidden="true">
          →
        </span>
        <Side heading="Myndefni" molecules={products} coefficients={productCoeffs} />
      </div>
      <p className="mt-2 text-xs text-warm-600 phone:sr-only">
        Hver rammi er ein eining af efninu. Stuðullinn segir hve margar einingarnar eru.
      </p>
    </div>
  );
}
